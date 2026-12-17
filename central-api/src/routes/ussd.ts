import { Router, Request, Response } from 'express';
import pool from '../db/connection';

const router = Router();

// Accepts "19900615-12345-00001-07" or just the 20 digits
function normaliseNida(input: string): string | null {
    const d = input.replace(/\D/g, '');
    if (d.length !== 20) return null;
    return `${d.slice(0, 8)}-${d.slice(8, 13)}-${d.slice(13, 18)}-${d.slice(18)}`;
}

// Finds a facility by its HFR code. Phones can only type digits, so we
// compare digits only (e.g. "105676-3" matches "1056763").
async function findFacilityByCode(input: string): Promise<{ id: string; name: string } | null> {
    const digits = input.replace(/\D/g, '');
    if (digits === '') return null;
    const r = await pool.query(
        `SELECT id, name FROM facilities
        WHERE regexp_replace(hfr_id, '\\D', '', 'g') = $1
        LIMIT 1`,
        [digits]
    );
    return r.rows[0] ?? null;
}

router.post('/', async (req: Request, res: Response) => {
    console.log('USSD HIT:', req.body);
    const text: string = (req.body?.text ?? '').toString();
    const phone: string = (req.body?.phoneNumber ?? 'unknown').toString();
    const parts = text === '' ? [] : text.split('*');

    res.set('Content-Type', 'text/plain');
    const send = (msg: string) => res.send(msg.slice(0, 160));

    try {
        // Main menu
        if (parts.length === 0) {
        return send('CON AfyaID\n1. Look up patient\n2. Record visit');
    }

    const choice = parts[0];

    // ── 1. LOOK UP PATIENT ─────────────────────────────
    if (choice === '1') {
        if (parts.length === 1) return send('CON Enter NIDA number:');

        const nida = normaliseNida(parts[1] ?? '');
        if (!nida) return send('END Invalid NIDA number. Must be 20 digits.');

        const p = await pool.query(
            'SELECT full_name, date_of_birth FROM patients WHERE nida_number = $1',
            [nida]
        );
        if (p.rows.length === 0) return send('END Patient not found.');

        const v = await pool.query(
            `SELECT v.visit_date, v.diagnosis_label, f.name AS facility
            FROM visits v JOIN facilities f ON v.facility_id = f.id
            WHERE v.nida_number = $1
            ORDER BY v.visit_date DESC LIMIT 1`,
            [nida]
        );

        const patient = p.rows[0];
        const dob = new Date(patient.date_of_birth).toLocaleDateString('en-CA');
        let msg = `END ${patient.full_name}\nDOB: ${dob}`;
        if (v.rows.length > 0) {
            const last = v.rows[0];
            const when = new Date(last.visit_date).toLocaleDateString('en-CA');
            msg += `\nLast: ${when}, ${last.facility}`;
            if (last.diagnosis_label) msg += `\nDx: ${last.diagnosis_label}`;
        } else {
            msg += '\nNo visits yet.';
        }
        return send(msg);
        }

        // ── 2. RECORD VISIT ────────────────────────────────
        // parts: [2, facilityCode, nida, complaint, icd10, treatment, confirm]
        if (choice === '2') {
        if (parts.length === 1) return send('CON Enter facility HFR code:');

        const facility = await findFacilityByCode(parts[1] ?? '');
        if (!facility) return send('END Facility code not found.');
        if (parts.length === 2) return send(`CON ${facility.name}\nEnter NIDA number:`);

        const nida = normaliseNida(parts[2] ?? '');
        if (!nida) return send('END Invalid NIDA number. Must be 20 digits.');

        if (parts.length === 3) {
            const p = await pool.query(
            'SELECT full_name FROM patients WHERE nida_number = $1',
            [nida]
        );
        if (p.rows.length === 0) return send('END Patient not found.');
        return send(`CON ${p.rows[0].full_name}\nChief complaint:`);
        }
        if (parts.length === 4) return send('CON ICD-10 code (e.g. B54):');
        if (parts.length === 5) return send('CON Treatment:');
        if (parts.length === 6) {
            return send(
            `CON Save visit at ${facility.name}?\n${parts[3]} | ${parts[4]} | ${parts[5]}\n1. Save\n2. Cancel`
            );
        }
        if (parts.length === 7) {
            if (parts[6] !== '1') return send('END Cancelled. Nothing saved.');
            await pool.query(
            `INSERT INTO visits
                (nida_number, facility_id, clinician_id,
                chief_complaint, diagnosis_code, treatment)
            VALUES ($1,$2,$3,$4,$5,$6)`,
            [nida, facility.id, `USSD-${phone}`,
            parts[3], (parts[4] ?? '').toUpperCase(), parts[5]]
            );
            return send(`END Visit saved at ${facility.name}. Thank you.`);
        }
        }

        return send('END Invalid option.');
    } catch (err) {
        console.error('USSD error:', err);
        return send('END Service error. Try again.');
    }
});

export default router;