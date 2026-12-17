import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import patientsRouter from './routes/patients';
import visitsRouter from './routes/visits';
import facilitiesRouter from './routes/facilities';
import ussdRouter from './routes/ussd';


dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const PORT = process.env.PORT || 3000;

// Health check
app.get('/health', (req, res) => {
    res.json({
    status: 'ok',
    message: 'AfyaID API is running',
    timestamp: new Date().toISOString()
});
});

// Routes
app.use('/patients', patientsRouter);
app.use('/visits', visitsRouter);
app.use('/facilities', facilitiesRouter);
app.use('/ussd', ussdRouter);

app.listen(PORT, () => {
    console.log(`AfyaID API running on port ${PORT}`);
});