import { query } from './connection.js';

async function getAllData() {

    try {
        const query = `
            SELECT *
            FROM air_flow_readings
            ORDER BY recorded_at DESC
        `;

        const [rows] = await db.execute(query);

        return rows;

    } catch (error) {
        console.error("Error retrieving air flow data:", error);
        throw error;
    }
    // let selectSql = `SELECT
    //         m.abbreviation AS major,
    //         c.number,
    //         CONCAT(f.first_name, ' ', f.last_name) AS professor
    //     FROM classes c
    //     INNER JOIN majors m ON c.major_id = m.id
    //     INNER JOIN faculty f ON c.faculty_id = f.id`;

    // const whereStatements = [];
    // const orderByStatements = [];
    // const queryParameters = [];

    // if (typeof parameters.gimm !== 'undefined' && parseInt(parameters.gimm, 10) === 0) {
    //     whereStatements.push("m.abbreviation != 'GIMM'");
    // }

    // if (typeof parameters.instructor === 'string' && parameters.instructor.length > 0) {
    //     whereStatements.push("CONCAT(f.first_name, ' ', f.last_name) LIKE ?");
    //     queryParameters.push('%' + parameters.instructor + '%');
    // }

    // if (typeof parameters.level !== 'undefined' && parseInt(parameters.level, 10) !== 0) {
    //     const classLevel = parseInt(parameters.level, 10);
    //     if (Number.isInteger(classLevel)) {
    //         whereStatements.push('c.number BETWEEN ? AND ?');
    //         queryParameters.push(classLevel, classLevel + 99);
    //     }
    // }

    // if (parameters.sort === 'ASC') {
    //     orderByStatements.push('c.number ASC');
    // } else if (parameters.sort === 'DESC') {
    //     orderByStatements.push('c.number DESC');
    // }

    // if (whereStatements.length > 0) {
    //     selectSql += ' WHERE ' + whereStatements.join(' AND ');
    // }

    // if (orderByStatements.length > 0) {
    //     selectSql += ' ORDER BY ' + orderByStatements.join(', ');
    // }

    // const limit = Number(parameters.limit);
    // if (Number.isInteger(limit) && limit >= 1 && limit <= 5) {
    //     selectSql += ' LIMIT ' + limit;
    // }

    // return await query(selectSql, queryParameters);
}

export { getAllData };