import express from 'express';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'node:url';
import { getAllData } from './model.js';
import { sendSMS } from './twilio.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.static(__dirname + '/public'));

//Webpage
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


app.get('/wind_sensor/index.js', async (request, response) => {
    try {
        const result = await getAllData(request.query);
        response.json({ data: result });
    } catch (error) {
        console.error('Unable to retrieve data:', error);

        response.status(500)
            .json({ message: 'Something went wrong with the server.' });
    }
    // try {
    //     const message = await sendSMS();
    //     response.json({data: message});
    //     console.log('SMS submitted:', message.sid);
    // } catch (error) {
    //     console.error('SMS error:', error.message);
    // }
});

// curl -X POST http://localhost:3000/wind_sensor/index.js
app.post('/wind_sensor/index.js', async (request, response) => {
    const data = request.body;
    // try {
    //         await sendSMS();
    //     } catch (error) {
    //         console.error("SMS error:", error.message);
    //     }
    }
);

// app.listen(port, () => {
//     console.log(`Application listening at http://localhost:${port}`);
// });

// app.listen(port, "0.0.0.0", () => {
//     console.log(`Application listening on port ${port}`);
// });

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});