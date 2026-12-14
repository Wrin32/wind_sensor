import "dotenv/config"; // Using the library to find the .env file and load the variables
import twilio from 'twilio'; // Import the library 

// Using these variables to access the Twilio API
const client = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

// Use await because it exists outside of JS meaning latency effects it. If it doesn't wait for the response, it will throw an error.
async function sendSMS() {
    const [results] = await client.messages.create({
        body: "sms_internal_alerts",
        from: process.env.TWILIO_PHONE_NUMBER,
        to: process.env.MY_PHONE_NUMBER
    });
    return results;
}

export { sendSMS };