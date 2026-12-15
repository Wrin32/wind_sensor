import 'dotenv/config';
import mysql from 'mysql2/promise';

const databasePort = process.env.DB_PORT === undefined
    ? 3306
    : Number(process.env.DB_PORT);

// Create a connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: databasePort,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function query(sql, params = []) {
    const requiredVariables = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
    const missingVariables = requiredVariables.filter(name => !process.env[name]);
    if (missingVariables.length > 0) {
        throw new Error(`Missing database environment variables: ${missingVariables.join(', ')}`);
    }

    if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
        throw new Error('DB_PORT must be an integer between 1 and 65535.');
    }

    const [results] = await pool.execute(sql, params);
    return results;
}

export { query };