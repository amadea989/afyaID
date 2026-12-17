import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:3000',
    timeout: 10000
});

export const getPatient = (nida: string) =>
    API.get(`/patients/${nida}`);

export const searchPatients = (q: string) =>
    API.get('/patients/search', { params: { q } });

export const getPatientSummary = (nida: string) =>
    API.get(`/patients/${nida}/summary`);

export const addAllergy = (nida: string, data: object) =>
    API.post(`/patients/${nida}/allergies`, data);

export const addCondition = (nida: string, data: object) =>
    API.post(`/patients/${nida}/conditions`, data);

export const addMedication = (nida: string, data: object) =>
    API.post(`/patients/${nida}/medications`, data);

export const getVisits = (nida: string) =>
    API.get(`/visits/${nida}`);

export const createVisit = (data: object) =>
    API.post('/visits', data);

export default API;