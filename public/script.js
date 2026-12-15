async function requestJSON(url, options) {
    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'The request failed.');
    }

    return result;
}

async function getReadings() {
    const result = await requestJSON('/api/readings');
    return result.data;
}

async function getAverageByVent() {
    const result = await requestJSON('/api/readings/averages-by-vent');
    return result.data;
}

let averageByVentChart;
let airflowHistoryChart;
let airflowChangeChart;
let readings = [];

const ventColors = [
    '#2563eb',
    '#dc2626',
    '#16a34a',
    '#9333ea',
    '#ea580c',
    '#0891b2',
    '#be123c',
    '#4d7c0f'
];

function getVentName(vent) {
    return vent === null || vent === undefined ? 'Unknown vent' : String(vent);
}

function getVentNames(data) {
    return [...new Set(data.map(row => getVentName(row.vent)))]
        .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
}

function updateVentSelector(vents) {
    const selector = document.getElementById('ventSelector');
    const previousSelection = selector.value;
    selector.replaceChildren();

    if (vents.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = 'No vent readings available';
        selector.append(option);
        selector.disabled = true;
        return;
    }

    for (const vent of vents) {
        const option = document.createElement('option');
        option.value = vent;
        option.textContent = vent;
        selector.append(option);
    }

    selector.disabled = false;
    selector.value = vents.includes(previousSelection) ? previousSelection : vents[0];
}

function getRateOfChange(vent) {
    const ventReadings = readings.filter(row => getVentName(row.vent) === vent);
    const labels = [];
    const rates = [];

    for (let index = 1; index < ventReadings.length; index += 1) {
        const previous = ventReadings[index - 1];
        const current = ventReadings[index];
        const elapsedMinutes =
            (new Date(current.recorded_at) - new Date(previous.recorded_at)) / 60000;

        if (!Number.isFinite(elapsedMinutes) || elapsedMinutes <= 0) {
            continue;
        }

        const previousSpeed = Number(previous.wind_speed);
        const currentSpeed = Number(current.wind_speed);
        if (!Number.isFinite(previousSpeed) || !Number.isFinite(currentSpeed)) {
            continue;
        }

        const change = currentSpeed - previousSpeed;
        labels.push(new Date(current.recorded_at).toLocaleString());
        rates.push(change / elapsedMinutes);
    }

    return { labels, rates };
}

function updateAirflowChangeChart() {
    const vent = document.getElementById('ventSelector').value;
    const status = document.getElementById('rateChartStatus');
    const { labels, rates } = getRateOfChange(vent);

    airflowChangeChart.data.labels = labels;
    airflowChangeChart.data.datasets[0].data = rates;
    airflowChangeChart.data.datasets[0].label = `${vent} airflow rate of change`;
    airflowChangeChart.update();

    status.textContent = rates.length > 0
        ? 'Rate is calculated as the change in wind speed per minute between readings.'
        : 'At least two readings at different times are needed for this vent.';
}

function renderDashboard(nextReadings, averages) {
    readings = nextReadings;
    const vents = getVentNames(readings);
    const historyLabels = readings.map(
        row => new Date(row.recorded_at).toLocaleString()
    );

    const averageData = {
        labels: averages.map(row => getVentName(row.vent)),
        datasets: [{
            label: 'Average airflow speed',
            data: averages.map(row =>
                row.avg_wind_speed === null ? null : Number(row.avg_wind_speed)
            ),
            backgroundColor: averages.map((row, index) => ventColors[index % ventColors.length])
        }]
    };

    const historyData = {
        labels: historyLabels,
        datasets: vents.map((vent, index) => ({
            label: vent,
            data: readings.map(row =>
                getVentName(row.vent) === vent && row.wind_speed !== null
                    ? Number(row.wind_speed)
                    : null
            ),
            borderColor: ventColors[index % ventColors.length],
            pointRadius: 0,
            pointHoverRadius: 0,
            spanGaps: false
        }))
    };

    if (!averageByVentChart) {
        averageByVentChart = new Chart(document.getElementById('averageByVentChart'), {
            type: 'bar',
            data: averageData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Average airflow speed' }
                    }
                }
            }
        });
    } else {
        averageByVentChart.data = averageData;
        averageByVentChart.update();
    }

    if (!airflowHistoryChart) {
        airflowHistoryChart = new Chart(document.getElementById('airflowHistoryChart'), {
            type: 'line',
            data: historyData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'nearest', intersect: false },
                scales: {
                    y: {
                        title: { display: true, text: 'Airflow speed' }
                    }
                }
            }
        });
    } else {
        airflowHistoryChart.data = historyData;
        airflowHistoryChart.update();
    }

    if (!airflowChangeChart) {
        airflowChangeChart = new Chart(document.getElementById('airflowChangeChart'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Airflow rate of change',
                    data: [],
                    borderColor: '#7c3aed',
                    pointRadius: 0,
                    pointHoverRadius: 0,
                    spanGaps: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'nearest', intersect: false },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Change in airflow speed per minute'
                        }
                    }
                }
            }
        });
    }

    updateVentSelector(vents);
    updateAirflowChangeChart();
}

async function loadDashboard() {
    const [allReadings, averages] = await Promise.all([
        getReadings(),
        getAverageByVent()
    ]);

    renderDashboard(allReadings, averages);
}

document.getElementById('ventSelector').addEventListener('change', () => {
    updateAirflowChangeChart();
});

document.getElementById('readingForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const status = document.getElementById('formStatus');
    const formData = new FormData(form);

    try {
        const saved = await requestJSON('/api/readings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                vent: formData.get('vent'),
                wind_speed: formData.get('wind_speed')
            })
        });

        form.reset();
        status.textContent = saved.notification === 'sent'
            ? 'Reading saved and notification sent.'
            : saved.notification === 'throttled'
                ? 'Reading saved. Notification skipped because one was sent within the last hour.'
                : 'Reading saved, but notification failed.';

        const [allReadings, averages] = await Promise.all([
            getReadings(),
            getAverageByVent()
        ]);
        renderDashboard(allReadings, averages);
    } catch (error) {
        status.textContent = error.message;
        console.error('Unable to save the reading or refresh the dashboard:', error);
    }
});

loadDashboard().catch(error => {
    document.getElementById('dashboardStatus').textContent =
        `Unable to load dashboard data: ${error.message}`;
    console.error('Unable to load the dashboard:', error);
});
