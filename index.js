import express from 'express';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { addReading, getAllData, getDashboardSummary } from './model.js';
import { sendSMS } from './twilio.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Access the dashboard.
app.get('/', (request, response) => {
    response.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Retrieve sensor readings for the dashboard chart.
app.get('/api/readings', async (request, response) => {
    try {
        const { limit = 'all' } = request.query;
        if (limit !== 'all' && (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 1000)) {
            return response.status(400).json({ message: 'Limit must be "all" or a number from 1 to 1000.' });
        }

        const data = await getAllData(limit);
        response.json({ data });
    } catch (error) {
        console.error('Unable to retrieve data:', error);
        response.status(500).json({ message: 'Unable to retrieve sensor readings.' });
    }
});

// Retrieve summary sensor information for the dashboard.
app.get('/api/readings/summary', async (request, response) => {
    try {
        const data = await getDashboardSummary();
        response.json({ data });
    } catch (error) {
        console.error('Unable to retrieve dashboard summary:', error);
        response.status(500).json({ message: 'Unable to retrieve dashboard summary.' });
    }
});

// Save a sensor reading to the database.
app.post('/api/readings', async (request, response) => {
    const { vent, wind_speed: windSpeed } = request.body ?? {};
    const ventIsValid =
        (typeof vent === 'string' && vent.trim() !== '') ||
        (typeof vent === 'number' && Number.isFinite(vent));
    const windSpeedValue = Number(windSpeed);
    const windSpeedIsValid =
        (typeof windSpeed === 'number' && Number.isFinite(windSpeed)) ||
        (typeof windSpeed === 'string' &&
            windSpeed.trim() !== '' &&
            Number.isFinite(windSpeedValue));

    if (
        !ventIsValid ||
        !windSpeedIsValid
    ) {
        return response.status(400).json({ message: 'Vent is required and wind_speed must be a valid number.' });
    }

    try {
        const ventValue = typeof vent === 'string' ? vent.trim() : vent;
        const result = await addReading(ventValue, windSpeedValue);
        let notification = 'failed';
        try {
            const sms = await sendSMS(
                `New wind sensor reading #${result.insertId}: vent ${ventValue}, wind speed ${windSpeedValue}.`
            );
            if (sms) {
                notification = 'sent';
                console.log('Sensor notification sent:', sms.sid);
            } else {
                notification = 'throttled';
                console.log('Sensor notification skipped: hourly limit reached.');
            }
        } catch (error) {
            console.error('Sensor reading saved, but notification failed:', error);
        }

        response.status(201).json({
            message: 'Sensor reading saved.',
            id: result.insertId,
            notification
        });
    } catch (error) {
        console.error('Unable to save sensor reading:', error);
        response.status(500).json({ message: 'Unable to save sensor reading.' });
    }
});

const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on port ${port}`);
});
