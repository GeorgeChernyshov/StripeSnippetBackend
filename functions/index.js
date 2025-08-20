const functions = require("firebase-functions");
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const cors = require('cors')({ origin: true });

exports.createPaymentIntent = functions.https.onRequest((req, res) => {
    cors(req, res, async () => {
        console.log(`Received request with method: ${req.method}`);

        if (req.method === 'OPTIONS') {
            console.log('Responding to OPTIONS preflight request.');
            res.status(204).send('');

            return;
        }

        if (req.method !== 'POST') {
            console.warn('Method Not Allowed: Expected POST, got', req.method);

            return res.status(405).send('Method Not Allowed');
        }

        const { amount, currency } = req.body;

        if (!amount || !currency) {
            console.error('Missing amount or currency in request body. Body:', req.body);

            return res.status(400).json({ 
                error: 'Amount and currency are required.' 
            });
        }

        try {
            const paymentIntent = await stripe.paymentIntents.create({
                amount: amount,
                currency: currency,
                payment_method_types: ['card'],
            });

            console.log('PaymentIntent created successfully. Returning clientSecret.');
            return res.status(200).json({
                clientSecret: paymentIntent.client_secret,
            });
        } catch (error) {
            console.error('Error creating PaymentIntent:', error);

            return res.status(500).json({ 
                error: error.message || 'Internal Server Error' 
            });
        }
    });
});

exports.createSetupIntent = functions.https.onCall(async (data, context) => {
    try {
        const setupIntent = await stripe.setupIntents
            .create({ usage: "off_session" });

        return { clientSecret: setupIntent.client_secret };
    } catch (error) {
        console.error("Error creating SetupIntent:", error);

        throw new functions.https.HttpsError(
            "internal", 
            "Failed to create SetupIntent", 
            error.message 
        );
    }
});