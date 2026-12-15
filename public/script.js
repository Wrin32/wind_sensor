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

const intervalMinutes = 30;
let averageByVentChart;
let airflowHistoryChart;
let airflowChangeChart;
let currentIntervals = [];
let currentBucketAverages = new Map();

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

function groupReadingsByInterval(data) {
    const entries = data.map(row => ({
        vent: getVentName(row.vent),
        timestamp: new Date(row.recorded_at).getTime(),
        speed: Number(row.wind_speed)
    }));
    const timestamps = entries
        .map(entry => entry.timestamp)
        .filter(Number.isFinite);

    if (timestamps.length === 0) {
        return { intervals: [], byVent: new Map() };
    }

    const startTime = timestamps.reduce((earliest, timestamp) =>
        Math.min(earliest, timestamp)
    );
    const endTime = timestamps.reduce((latest, timestamp) =>
        Math.max(latest, timestamp)
    );
    const lastInterval = Math.floor(
        (endTime - startTime) / 60000 / intervalMinutes
    );
    const intervals = Array.from(
        { length: lastInterval + 1 },
        (_, index) => index * intervalMinutes
    );
    const totalsByVent = new Map();

    for (const entry of entries) {
        if (!Number.isFinite(entry.timestamp) || !Number.isFinite(entry.speed)) {
            continue;
        }

        const elapsedMinutes = (entry.timestamp - startTime) / 60000;
        const interval = Math.floor(elapsedMinutes / intervalMinutes) * intervalMinutes;
        let ventTotals = totalsByVent.get(entry.vent);

        if (!ventTotals) {
            ventTotals = new Map();
            totalsByVent.set(entry.vent, ventTotals);
        }

        const total = ventTotals.get(interval) || { sum: 0, count: 0 };
        total.sum += entry.speed;
        total.count += 1;
        ventTotals.set(interval, total);
    }

    const byVent = new Map();
    for (const [vent, totals] of totalsByVent) {
        const averages = new Map();
        for (const [interval, total] of totals) {
            averages.set(interval, total.sum / total.count);
        }
        byVent.set(vent, averages);
    }

    return { intervals, byVent };
}

function createElapsedTimeScale(intervals) {
    const scale = {
        type: 'linear',
        min: 0,
        ticks: {
            stepSize: intervalMinutes,
            callback: value => `${value} min`
        },
        title: {
            display: true,
            text: 'Minutes since first reading'
        }
    };

    if (intervals.length > 1) {
        scale.max = intervals[intervals.length - 1];
    }

    return scale;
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

function getRateOfChange(vent, intervals, byVent) {
    const averages = byVent.get(vent);
    if (!averages) {
        return [];
    }

    const points = [];
    let previous;

    for (const interval of intervals) {
        const currentAverage = averages.get(interval);
        if (currentAverage === undefined) {
            continue;
        }

        if (previous) {
            const elapsedMinutes = interval - previous.interval;
            points.push({
                x: interval,
                y: (currentAverage - previous.average) / elapsedMinutes
            });
        }

        previous = { interval, average: currentAverage };
    }

    return points;
}

function updateAirflowChangeChart(intervals, byVent) {
    const vent = document.getElementById('ventSelector').value;
    const status = document.getElementById('rateChartStatus');
    const points = getRateOfChange(vent, intervals, byVent);

    airflowChangeChart.data.datasets[0].data = points;
    airflowChangeChart.data.datasets[0].label = `${vent} airflow rate of change`;
    airflowChangeChart.options.scales.x = createElapsedTimeScale(intervals);
    airflowChangeChart.update();

    status.textContent = points.length > 0
        ? 'Rate uses the change in each 30-minute average per elapsed minute.'
        : 'At least two 30-minute intervals with readings are needed for this vent.';
}

function renderDashboard(readings, averages) {
    const vents = getVentNames(readings);
    const { intervals, byVent } = groupReadingsByInterval(readings);
    currentIntervals = intervals;
    currentBucketAverages = byVent;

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
        datasets: vents.map((vent, index) => {
            const ventAverages = byVent.get(vent) || new Map();
            return {
                label: vent,
                data: intervals.map(interval => ({
                    x: interval,
                    y: ventAverages.has(interval) ? ventAverages.get(interval) : null
                })),
                borderColor: ventColors[index % ventColors.length],
                pointRadius: 0,
                pointHoverRadius: 0,
                spanGaps: false
            };
        })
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
                    x: createElapsedTimeScale(intervals),
                    y: {
                        title: { display: true, text: '30-minute average airflow speed' }
                    }
                }
            }
        });
    } else {
        airflowHistoryChart.data = historyData;
        airflowHistoryChart.options.scales.x = createElapsedTimeScale(intervals);
        airflowHistoryChart.update();
    }

    if (!airflowChangeChart) {
        airflowChangeChart = new Chart(document.getElementById('airflowChangeChart'), {
            type: 'line',
            data: {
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
                    x: createElapsedTimeScale(intervals),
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
    updateAirflowChangeChart(intervals, byVent);
}

async function loadDashboard() {
    const [allReadings, averages] = await Promise.all([
        getReadings(),
        getAverageByVent()
    ]);

    renderDashboard(allReadings, averages);
}

document.getElementById('ventSelector').addEventListener('change', () => {
    updateAirflowChangeChart(currentIntervals, currentBucketAverages);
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
