import { query } from './connection.js';

async function getAllData() {
    const sql = `
        SELECT id, vent, wind_speed, recorded_at
        FROM air_flow_readings
        ORDER BY recorded_at ASC, id ASC
    `;

    return query(sql);
}

async function getAverageByVent() {
    const sql = `
        SELECT vent, AVG(wind_speed) AS avg_wind_speed
        FROM air_flow_readings
        GROUP BY vent
        ORDER BY vent
    `;

    return query(sql);
}

async function addReading(vent, windSpeed) {
    const sql = `
        INSERT INTO air_flow_readings (vent, wind_speed, recorded_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
    `;

    return query(sql, [vent, windSpeed]);
}

export { addReading, getAllData, getAverageByVent };
