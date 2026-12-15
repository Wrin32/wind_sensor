import { query } from './connection.js';

async function getAllData(limit = 'all') {
    let sql = `
        SELECT id, vent, wind_speed, recorded_at
        FROM air_flow_readings
        ORDER BY recorded_at DESC
    `;

    const parameters = [];
    if (limit !== 'all') {
        sql += ' LIMIT ?';
        parameters.push(Number(limit));
    }

    return query(sql, parameters);
}

async function getDashboardSummary() {
    const sql = `
        SELECT AVG(wind_speed) AS avg_wind_speed,
               (
                   SELECT vent
                   FROM air_flow_readings
                   ORDER BY recorded_at DESC, id DESC
                   LIMIT 1
               ) AS latest_vent
        FROM air_flow_readings
    `;

    const [summary] = await query(sql);
    return summary;
}

async function addReading(vent, windSpeed) {
    const sql = `
        INSERT INTO air_flow_readings (vent, wind_speed, recorded_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
    `;

    return query(sql, [vent, windSpeed]);
}

export { addReading, getAllData, getDashboardSummary };
