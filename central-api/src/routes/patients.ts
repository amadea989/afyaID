import { Router, Request, Response } from 'express';
import { z } from 'zod';
import pool from '../db/connection';

const router = Router();

// NIDA format: YYYYMMDD-NNNNN-NNNNN-NN
const NIDA_PATTERN = /^\d{8}-\d{5}-\d{5}-\d{2}$/;

// GET /patients/search?q=... — find patients by name or part of a NIDA number.
// Returns only the few fields needed to pick the right person from a list.
// Must stay above the '/:nida' routes so "search" is not read as a NIDA number.
router.get('/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 3 || q.length > 50) {
        return res.status(400).json({ error: 'Search text must be 3 to 50 characters' });
    }

    // Escape LIKE wildcards so user input is matched literally.
    const escaped = q.replace(/[\\%_]/g, '\\$&');
    // Digits-only version (dashes ignored) for matching NIDA numbers.
    const digits = q.replace(/\D/g, '');

    try {
        const result = await pool.query(
            `SELECT nida_number, full_name,
                    to_char(date_of_birth, 'YYYY-MM-DD')       AS date_of_birth,
                    date_part('year', age(date_of_birth))::int AS age,
                    sex
            FROM patients
            WHERE full_name ILIKE '%' || $1 || '%'
            OR ($2 <> '' AND length($2) >= 3
                AND replace(nida_number, '-', '') LIKE '%' || $2 || '%')
            ORDER BY full_name, date_of_birth
            LIMIT 20`,
            [escaped, digits]
        );
        return res.json(result.rows);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Server error' });
    }
});

// GET /patients/:nida/summary — everything the patient's main page needs, in one call.
// Class S (sensitive) conditions, medications and visits are NOT returned;
// only a count of how many are hidden. Revealing them needs consent + roles (task 4).
router.get('/:nida/summary', async (req: Request, res: Response) => {
    const nida = String(req.params.nida);
    if (!NIDA_PATTERN.test(nida)) {
        return res.status(400).json({ error: 'Invalid NIDA number format' });
    }

    try {
        const patientResult = await pool.query(
            `SELECT nida_number, full_name,
                    to_char(date_of_birth, 'YYYY-MM-DD')        AS date_of_birth,
                    date_part('year', age(date_of_birth))::int  AS age,
                    sex, phone, address,
                    blood_type, blood_type_verified,
                    pregnancy_status,
                    to_char(pregnancy_due_date, 'YYYY-MM-DD')   AS pregnancy_due_date,
                    to_char(pregnancy_updated_at, 'YYYY-MM-DD') AS pregnancy_updated_at,
                    emergency_contact_name, emergency_contact_relation, emergency_contact_phone
            FROM patients
            WHERE nida_number = $1`,
            [nida]
        );
        const p = patientResult.rows[0];
        if (!p) {
            return res.status(404).json({ error: 'Patient not found' });
        }

        const [allergies, conditions, medications, insurance, visits, counts] = await Promise.all([
            pool.query(
                `SELECT id, substance, category, reaction, severity
                FROM patient_allergies
                WHERE nida_number = $1 AND status = 'active'
                ORDER BY CASE severity
                    WHEN 'life_threatening' THEN 1 WHEN 'severe' THEN 2
                    WHEN 'moderate' THEN 3 ELSE 4 END, substance`,
                [nida]
            ),
            pool.query(
                `SELECT id, icd10_code, label, status,
                        to_char(onset_date, 'YYYY-MM-DD') AS onset_date
                FROM patient_conditions
                WHERE nida_number = $1 AND sensitivity_class <> 'S'
                ORDER BY CASE status WHEN 'active' THEN 1 WHEN 'in_remission' THEN 2 ELSE 3 END,
                        onset_date DESC NULLS LAST`,
                [nida]
            ),
            pool.query(
                `SELECT id, drug_name, dose, frequency, route,
                        to_char(start_date, 'YYYY-MM-DD') AS start_date
                FROM patient_medications
                WHERE nida_number = $1 AND status = 'active' AND sensitivity_class <> 'S'
                ORDER BY drug_name`,
                [nida]
            ),
            pool.query(
                `SELECT scheme, member_number,
                        to_char(valid_until, 'YYYY-MM-DD') AS valid_until,
                        (valid_until IS NULL OR valid_until >= CURRENT_DATE) AS is_valid
                FROM patient_insurance
                WHERE nida_number = $1
                ORDER BY is_primary DESC, patient_insurance.valid_until DESC NULLS LAST`,
                [nida]
            ),
            pool.query(
                `SELECT v.id, to_char(v.visit_date, 'YYYY-MM-DD') AS visit_date,
                        v.chief_complaint, v.diagnosis_code, v.diagnosis_label, v.treatment,
                        f.name AS facility_name
                FROM visits v
                JOIN facilities f ON f.id = v.facility_id
                WHERE v.nida_number = $1 AND COALESCE(v.sensitivity_class, 'standard') <> 'S'
                ORDER BY v.visit_date DESC
                LIMIT 5`,
                [nida]
            ),
            pool.query(
                `SELECT
                    (SELECT COUNT(*) FROM patient_conditions
                        WHERE nida_number = $1 AND sensitivity_class = 'S')::int AS conditions,
                    (SELECT COUNT(*) FROM patient_medications
                        WHERE nida_number = $1 AND status = 'active' AND sensitivity_class = 'S')::int AS medications,
                    (SELECT COUNT(*) FROM visits
                        WHERE nida_number = $1 AND sensitivity_class = 'S')::int AS visits,
                    (SELECT COUNT(*) FROM visits
                        WHERE nida_number = $1 AND COALESCE(sensitivity_class, 'standard') <> 'S')::int AS total_visits`,
                [nida]
            ),
        ]);

        const c = counts.rows[0];

        return res.json({
            patient: {
                nida_number: p.nida_number,
                full_name: p.full_name,
                date_of_birth: p.date_of_birth,
                age: p.age,
                sex: p.sex,
                phone: p.phone,
                address: p.address,
                blood_type: p.blood_type,
                blood_type_verified: p.blood_type_verified,
            },
            alerts: {
                allergies: allergies.rows,
                pregnancy: p.pregnancy_status
                    ? {
                        status: p.pregnancy_status,
                        due_date: p.pregnancy_due_date,
                        updated_at: p.pregnancy_updated_at,
                    }
                    : null,
            },
            conditions: conditions.rows,
            medications: medications.rows,
            recent_visits: visits.rows,
            total_visits: c.total_visits,
            insurance: insurance.rows,
            emergency_contact: p.emergency_contact_name
                ? {
                    name: p.emergency_contact_name,
                    relation: p.emergency_contact_relation,
                    phone: p.emergency_contact_phone,
                }
                : null,
            restricted: {
                conditions: c.conditions,
                medications: c.medications,
                visits: c.visits,
            },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'Server error' });
    }
});

// GET /patients/:nida — retrieve a patient by NIDA number
router.get('/:nida', async (req: Request, res: Response) => {
    try {
    const { nida } = req.params;
    const result = await pool.query(
        'SELECT * FROM patients WHERE nida_number = $1',
        [nida]
    );
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Patient not found' });
    }
    return res.json(result.rows[0]);
} catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
}
});

// POST /patients — register a new patient
router.post('/', async (req: Request, res: Response) => {
    try {
    const { nida_number, full_name, date_of_birth, address } = req.body;
    const result = await pool.query(
        `INSERT INTO patients (nida_number, full_name, date_of_birth, address)
        VALUES ($1, $2, $3, $4)
        RETURNING *`,
        [nida_number, full_name, date_of_birth, address]
    );
    return res.status(201).json(result.rows[0]);
} catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
}
});

// ---------------------------------------------------------------------------
// Add allergies, conditions and medications to a patient.
// All input is validated with Zod; SQL is parameterised.
// recorded_by is sent by the client for now; once login exists (task 4)
// it must come from the logged-in user's token instead.
// ---------------------------------------------------------------------------

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional()
    .transform(v => (v ? v : null));
const optionalDate = z.union([z.iso.date(), z.literal('')]).optional()
    .transform(v => (v ? v : null));

const allergySchema = z.object({
    substance:   text(100),
    category:    z.enum(['drug', 'food', 'environment', 'other']),
    reaction:    optionalText(200),
    severity:    z.enum(['mild', 'moderate', 'severe', 'life_threatening']),
    recorded_by: optionalText(50),
});

const conditionSchema = z.object({
    icd10_code:        z.union([z.string().trim().regex(/^[A-Za-z]\d{2}(\.\d{1,4})?$/), z.literal('')])
                        .optional().transform(v => (v ? v.toUpperCase() : null)),
    label:             text(200),
    status:            z.enum(['active', 'in_remission', 'resolved']).default('active'),
    onset_date:        optionalDate,
    sensitivity_class: z.enum(['standard', 'S']).default('standard'),
    recorded_by:       optionalText(50),
});

const medicationSchema = z.object({
    drug_name:         text(150),
    dose:              optionalText(50),
    frequency:         optionalText(50),
    route:             optionalText(30),
    start_date:        optionalDate,
    sensitivity_class: z.enum(['standard', 'S']).default('standard'),
    prescribed_by:     optionalText(50),
});

// Shared handler: checks the NIDA, validates the body, inserts, maps errors.
function addHandler<T extends z.ZodType>(
    schema: T,
    insert: (nida: string, data: z.output<T>) => Promise<unknown>
) {
    return async (req: Request, res: Response) => {
        const nida = String(req.params.nida);
        if (!NIDA_PATTERN.test(nida)) {
            return res.status(400).json({ error: 'Invalid NIDA number format' });
        }
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({
                error: 'Invalid input',
                fields: parsed.error.issues.map(i => i.path.join('.')),
            });
        }
        try {
            const row = await insert(nida, parsed.data);
            return res.status(201).json(row);
        } catch (err) {
            // 23503 = foreign key violation: the patient does not exist
            if ((err as { code?: string }).code === '23503') {
                return res.status(404).json({ error: 'Patient not found' });
            }
            console.error(err);
            return res.status(500).json({ error: 'Server error' });
        }
    };
}

// POST /patients/:nida/allergies
router.post('/:nida/allergies', addHandler(allergySchema, async (nida, d) => {
    const r = await pool.query(
        `INSERT INTO patient_allergies (nida_number, substance, category, reaction, severity, recorded_by)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, substance, category, reaction, severity`,
        [nida, d.substance, d.category, d.reaction, d.severity, d.recorded_by]
    );
    return r.rows[0];
}));

// POST /patients/:nida/conditions
router.post('/:nida/conditions', addHandler(conditionSchema, async (nida, d) => {
    const r = await pool.query(
        `INSERT INTO patient_conditions
            (nida_number, icd10_code, label, status, onset_date, sensitivity_class, recorded_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, icd10_code, label, status, to_char(onset_date, 'YYYY-MM-DD') AS onset_date, sensitivity_class`,
        [nida, d.icd10_code, d.label, d.status, d.onset_date, d.sensitivity_class, d.recorded_by]
    );
    return r.rows[0];
}));

// POST /patients/:nida/medications
router.post('/:nida/medications', addHandler(medicationSchema, async (nida, d) => {
    const r = await pool.query(
        `INSERT INTO patient_medications
            (nida_number, drug_name, dose, frequency, route, start_date, sensitivity_class, prescribed_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, drug_name, dose, frequency, route, to_char(start_date, 'YYYY-MM-DD') AS start_date, sensitivity_class`,
        [nida, d.drug_name, d.dose, d.frequency, d.route, d.start_date, d.sensitivity_class, d.prescribed_by]
    );
    return r.rows[0];
}));

export default router;
