import "dotenv/config"; // Using the library to find the .env file and load the variables
import twilio from 'twilio'; // Import the library 

const notificationInterval = 60 * 60 * 1000;
let lastNotificationAt = 0;

async function sendSMS(message) {
    const {
        TWILIO_ACCOUNT_SID,
        TWILIO_AUTH_TOKEN,
        TWILIO_PHONE_NUMBER,
        MY_PHONE_NUMBER
    } = process.env;

    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER || !MY_PHONE_NUMBER) {
        throw new Error('Twilio credentials and sender/recipient phone numbers must be configured.');
    }

    const now = Date.now();
    if (now - lastNotificationAt < notificationInterval) {
        return null;
    }

    lastNotificationAt = now;
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    return client.messages.create({
        body: message,
        from: TWILIO_PHONE_NUMBER,
        to: MY_PHONE_NUMBER
    });
}

export { sendSMS };