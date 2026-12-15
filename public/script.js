// Going to /wind_sensor/index.js and getting the data from the server
async function getSensorData(limit = "all") {
    const response = await fetch(
        `/wind_sensor/index.js?limit=${limit}`
    );

    if (!response.ok) {
        throw new Error("Unable to load sensor data");
    }

    return await response.json();
}


let sensorChart;
let currentLimit = "all";

async function createChart() {
    const readings = await getSensorData(); // Get the data

    // .map is a for loop, creates an array/iteration
    // Its reading all the recorded_at datetimes
    const labels = readings.map(
        row => new Date(row.recorded_at).toLocaleString()
    );

    const temperatures = readings.map(
        row => row.temperature
    );

    const humidity = readings.map(
        row => row.humidity
    );

    const avg_temperature = readings.avg_temperature;

    const avg_humidity = readings.avg_humidity;

    // Creating a line chart
    sensorChart = new Chart(
        document.getElementById("sensorChart"), // Looks in the HTML for the canvas element
        {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: "Temperature",
                    data: temperatures,
                    borderColor: "blue"
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
    sensorAverageChart = new Chart(
        document.getElementById("sensorAverageChart"), // Looks in the HTML for the canvas element
        {
            type: "bar",
            data: {
                labels: ["Average Temperature", "Average Humidity"],
                datasets: [{
                    label: "Temperature Average",
                    data: [avg_temperature],
                    borderColor: "blue"
                },
                {
                    label: "Humidity Average",
                    data: [avg_humidity],
                    borderColor: "blue"
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        }
    );
}

createChart().catch(console.error);

async function updateChart() {
    const dataType =
        document.getElementById("dataType").value;

    const readings = await getSensorData(currentLimit);

    sensorChart.data.labels = readings.map(
        row => new Date(row.recorded_at).toLocaleString()
    );

    sensorChart.data.datasets[0].data = readings.map(
        row => row[dataType]
    );

    sensorChart.data.datasets[0].label = dataType;

    sensorChart.update();
}

document.getElementById("dataType")
    .addEventListener("change", () => {
        updateChart().catch(console.error);
    });

document.getElementById("last10")
    .addEventListener("click", () => {
        currentLimit = "10";
        updateChart().catch(console.error);
    });

document.getElementById("last25")
    .addEventListener("click", () => {
        currentLimit = "25";
        updateChart().catch(console.error);
    });

document.getElementById("showAll")
    .addEventListener("click", () => {
        currentLimit = "all";
        updateChart().catch(console.error);
    });

    