const API_BASE_URL = 'https://fedskillstest.coalitiontechnologies.workers.dev';
const API_USERNAME = 'coalition';
const API_PASSWORD = 'skills-test';

let bloodPressureChart = null;
let patientData = null;

document.addEventListener('DOMContentLoaded', function() {
    fetchPatientData();
});

async function fetchPatientData() {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'GET',
            headers: {
                'Authorization': 'Basic ' + btoa(API_USERNAME + ':' + API_PASSWORD)
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch patient data');
        }

        const patients = await response.json();
        const jessicaTaylor = patients.find(patient => 
            patient.name === 'Jessica Taylor'
        );

        if (jessicaTaylor) {
            patientData = jessicaTaylor;
            populateDashboard(jessicaTaylor);
        } else {
            console.error('Jessica Taylor not found in patient data');
            showError('Patient data not available');
        }

    } catch (error) {
        console.error('Error fetching patient data:', error);
        showError('Failed to load patient data. Please try again later.');
    }
}

function populateDashboard(patient) {
    updatePatientProfile(patient);
    updateBloodPressureChart(patient.diagnosis_history);
    updateVitalSigns(patient.diagnosis_history);
    updateDiagnosticList(patient.diagnostic_list);
    updateLabResults(patient.lab_results);
}

function updatePatientProfile(patient) {
    document.getElementById('patientName').textContent = patient.name;
    document.getElementById('patientDOB').textContent = patient.date_of_birth;
    document.getElementById('patientGender').textContent = patient.gender;
    document.getElementById('patientPhone').textContent = patient.phone_number;
    document.getElementById('patientEmergency').textContent = patient.emergency_contact;
    document.getElementById('patientInsurance').textContent = patient.insurance_type;
    document.getElementById('patientPhoto').src = patient.profile_picture;
}

function updateBloodPressureChart(diagnosisHistory) {
    const last6Months = diagnosisHistory.slice(0, 6).reverse();
    
    const labels = last6Months.map(record => {
        const date = new Date(record.month + ' ' + record.year);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    });
    
    const systolicData = last6Months.map(record => 
        record.blood_pressure.systolic.value
    );
    
    const diastolicData = last6Months.map(record => 
        record.blood_pressure.diastolic.value
    );

    const ctx = document.getElementById('bloodPressureChart').getContext('2d');
    
    if (bloodPressureChart) {
        bloodPressureChart.destroy();
    }

    bloodPressureChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Systolic',
                data: systolicData,
                borderColor: '#C26EB4',
                backgroundColor: 'rgba(194, 110, 180, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#C26EB4',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 8
            }, {
                label: 'Diastolic',
                data: diastolicData,
                borderColor: '#7E6CAB',
                backgroundColor: 'rgba(126, 108, 171, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                pointRadius: 6,
                pointBackgroundColor: '#7E6CAB',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#072635',
                    padding: 12,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 },
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + context.parsed.y + ' mmHg';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    min: 60,
                    max: 180,
                    ticks: { stepSize: 20, font: { size: 12 }, color: '#072635' },
                    grid: { color: '#E8E8E8', drawBorder: false }
                },
                x: { ticks: { font: { size: 12 }, color: '#072635' }, grid: { display: false } }
            }
        }
    });

    const latestRecord = diagnosisHistory[0];
    document.getElementById('systolicValue').textContent = 
        latestRecord.blood_pressure.systolic.value;
    document.getElementById('diastolicValue').textContent = 
        latestRecord.blood_pressure.diastolic.value;
    
    updateBPStatus('systolic', latestRecord.blood_pressure.systolic.levels);
    updateBPStatus('diastolic', latestRecord.blood_pressure.diastolic.levels);
}

function updateBPStatus(type, level) {
    const statusElement = document.getElementById(type + 'Status');
    const statusText = statusElement.querySelector('span');
    const statusIcon = statusElement.querySelector('svg path');
    
    if (level.toLowerCase().includes('higher')) {
        statusText.textContent = 'Higher than Average';
        statusIcon.setAttribute('d', 'M0 5L5 0L10 5');
    } else if (level.toLowerCase().includes('lower')) {
        statusText.textContent = 'Lower than Average';
        statusIcon.setAttribute('d', 'M0 0L5 5L10 0');
    } else {
        statusText.textContent = 'Normal';
        statusIcon.style.display = 'none';
    }
}

function updateVitalSigns(diagnosisHistory) {
    const latestRecord = diagnosisHistory[0];
    document.getElementById('respiratoryRate').textContent = 
        latestRecord.respiratory_rate.value + ' bpm';
    document.getElementById('respiratoryStatus').textContent = 
        latestRecord.respiratory_rate.levels;
    document.getElementById('temperature').textContent = 
        latestRecord.temperature.value + '\u00b0F';
    document.getElementById('temperatureStatus').textContent = 
        latestRecord.temperature.levels;
    document.getElementById('heartRate').textContent = 
        latestRecord.heart_rate.value + ' bpm';
    const heartRateStatus = document.getElementById('heartRateStatus');
    const heartStatusSpan = heartRateStatus.querySelector('span');
    if (heartStatusSpan) {
        heartStatusSpan.textContent = latestRecord.heart_rate.levels;
    }
}

function updateDiagnosticList(diagnosticList) {
    const tableBody = document.getElementById('diagnosticTableBody');
    tableBody.innerHTML = '';
    
    if (!diagnosticList || diagnosticList.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="3" class="loading">No diagnostic data available</td></tr>';
        return;
    }
    
    diagnosticList.forEach(diagnostic => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${diagnostic.name}</td>
            <td>${diagnostic.description}</td>
            <td>${diagnostic.status}</td>
        `;
        tableBody.appendChild(row);
    });
}

function updateLabResults(labResults) {
    const labList = document.getElementById('labResults');
    labList.innerHTML = '';
    
    if (!labResults || labResults.length === 0) {
        labList.innerHTML = '<div class="loading">No lab results available</div>';
        return;
    }
    
    labResults.forEach(result => {
        const labItem = document.createElement('div');
        labItem.className = 'lab-item';
        labItem.innerHTML = `
            <span class="lab-name">${result}</span>
            <svg class="lab-download" viewBox="0 0 20 20" fill="none">
                <path d="M10 14L6 10H9V4H11V10H14L10 14Z" fill="#072635"/>
                <path d="M16 16H4V14H16V16Z" fill="#072635"/>
            </svg>
        `;
        
        labItem.addEventListener('click', function() {
            downloadLabResult(result);
        });
        
        labList.appendChild(labItem);
    });
}

function downloadLabResult(resultName) {
    console.log('Downloading:', resultName);
    alert('Download functionality for: ' + resultName);
}

function showError(message) {
    const mainContent = document.querySelector('.main-content');
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = "background: #FFE6E6; color: #D32F2F; padding: 16px; border-radius: 8px; margin-bottom: 20px; text-align: center; font-weight: 600;";
    errorDiv.textContent = message;
    mainContent.insertBefore(errorDiv, mainContent.firstChild);
}

document.querySelector('.time-period')?.addEventListener('change', function(e) {
    const period = e.target.value;
    console.log('Time period changed to:', period);
    
    if (patientData && patientData.diagnosis_history) {
        let dataToShow;
        
        switch(period) {
            case 'Last 3 months':
                dataToShow = patientData.diagnosis_history.slice(0, 3);
                break;
            case 'Last year':
                dataToShow = patientData.diagnosis_history.slice(0, 12);
                break;
            default:
                dataToShow = patientData.diagnosis_history.slice(0, 6);
        }
        
        updateBloodPressureChart(patientData.diagnosis_history);
    }
});

document.querySelector('.show-all-btn')?.addEventListener('click', function() {
    alert('This would show all patient information in a modal or expanded view.');
});

document.querySelector('.search-box input')?.addEventListener('input', function(e) {
    const searchTerm = e.target.value.toLowerCase();
    console.log('Searching for:', searchTerm);
});