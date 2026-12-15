async function requestJSON(url, options) {
    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'The request failed.');
    }

    return result;
}

async function getSensorData(limit = 'all') {
    const result = await requestJSON(`/api/readings?limit=${encodeURIComponent(limit)}`);
    return result.data;
}

async function getDashboardSummary() {
    const result = await requestJSON('/api/readings/summary');
    return result.data;
}

let sensorChart;
let sensorAverageChart;
let currentLimit = 'all';

function updateSummary(summary) {
    document.getElementById('latestVent').textContent =
        summary.latest_vent ?? 'No readings yet';
    sensorAverageChart.data.datasets[0].data = [summary.avg_wind_speed];
    sensorAverageChart.update();
}

async function createChart() {
    const [readings, summary] = await Promise.all([
        getSensorData(),
        getDashboardSummary()
    ]);

    sensorChart = new Chart(document.getElementById('sensorChart'), {
        type: 'line',
        data: {
            labels: readings.map(row => new Date(row.recorded_at).toLocaleString()),
            datasets: [{
                label: 'Wind speed',
                data: readings.map(row => row.wind_speed),
                borderColor: 'blue'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    sensorAverageChart = new Chart(document.getElementById('sensorAverageChart'), {
        type: 'bar',
        data: {
            labels: ['Average wind speed'],
            datasets: [{
                label: 'Wind speed',
                data: [summary.avg_wind_speed],
                backgroundColor: ['blue']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    updateSummary(summary);
}

async function updateChart() {
    const readings = await getSensorData(currentLimit);

    sensorChart.data.labels = readings.map(
        row => new Date(row.recorded_at).toLocaleString()
    );
    sensorChart.data.datasets[0].data = readings.map(row => row.wind_speed);
    sensorChart.update();
}

document.getElementById('last10').addEventListener('click', () => {
    currentLimit = '10';
    updateChart().catch(console.error);
});

document.getElementById('last25').addEventListener('click', () => {
    currentLimit = '25';
    updateChart().catch(console.error);
});

document.getElementById('showAll').addEventListener('click', () => {
    currentLimit = 'all';
    updateChart().catch(console.error);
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

        if (saved.notification === 'sent') {
            status.textContent = 'Reading saved and notification sent.';
        } else if (saved.notification === 'throttled') {
            status.textContent = 'Reading saved. Notification skipped because one was sent within the last hour.';
        } else {
            status.textContent = 'Reading saved, but notification failed.';
        }
    } catch (error) {
        status.textContent = error.message;
        console.error('Unable to save the sensor reading:', error);
        return;
    }

    try {
        const [readings, summary] = await Promise.all([
            getSensorData(currentLimit),
            getDashboardSummary()
        ]);
        updateSummary(summary);
        sensorChart.data.labels = readings.map(
            row => new Date(row.recorded_at).toLocaleString()
        );
        sensorChart.data.datasets[0].data = readings.map(row => row.wind_speed);
        sensorChart.update();
    } catch (error) {
        status.textContent = `Reading saved, but dashboard refresh failed: ${error.message}`;
        console.error('Unable to refresh the dashboard:', error);
    }
});

createChart().catch(error => {
    console.error('Unable to load the dashboard:', error);
});
