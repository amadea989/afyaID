-- AfyaID migration 001: extra patient details for the patient summary page
-- Adds identity/clinical columns to patients, plus allergy, condition,
-- medication and insurance tables. Safe to run more than once.
--
-- Run from the repo root (Windows cmd):
--   psql -U postgres -d afyaid_dev -f central-api\db\migrations\001_patient_details.sql

\set ON_ERROR_STOP on

BEGIN;

-- 1. New columns on patients -------------------------------------------------
ALTER TABLE patients
    ADD COLUMN IF NOT EXISTS sex                        TEXT
        CHECK (sex IN ('female', 'male')),
    ADD COLUMN IF NOT EXISTS phone                      TEXT,
    ADD COLUMN IF NOT EXISTS blood_type                 TEXT
        CHECK (blood_type IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
    ADD COLUMN IF NOT EXISTS blood_type_verified        BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS pregnancy_status           TEXT
        CHECK (pregnancy_status IN ('pregnant', 'not_pregnant', 'unknown')),
    ADD COLUMN IF NOT EXISTS pregnancy_due_date         DATE,
    ADD COLUMN IF NOT EXISTS pregnancy_updated_at       DATE,
    ADD COLUMN IF NOT EXISTS emergency_contact_name     TEXT,
    ADD COLUMN IF NOT EXISTS emergency_contact_relation TEXT,
    ADD COLUMN IF NOT EXISTS emergency_contact_phone    TEXT;

-- 2. Allergies ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_allergies (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nida_number  TEXT NOT NULL REFERENCES patients(nida_number) ON DELETE CASCADE,
    substance    TEXT NOT NULL,
    category     TEXT NOT NULL DEFAULT 'drug'
                 CHECK (category IN ('drug', 'food', 'environment', 'other')),
    reaction     TEXT,
    severity     TEXT NOT NULL DEFAULT 'moderate'
                 CHECK (severity IN ('mild', 'moderate', 'severe', 'life_threatening')),
    status       TEXT NOT NULL DEFAULT 'active'
                 CHECK (status IN ('active', 'inactive')),
    recorded_by  TEXT,
    recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_allergies_nida ON patient_allergies(nida_number);

-- 3. Conditions (problem list) ----------------------------------------------
CREATE TABLE IF NOT EXISTS patient_conditions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nida_number       TEXT NOT NULL REFERENCES patients(nida_number) ON DELETE CASCADE,
    icd10_code        TEXT,
    label             TEXT NOT NULL,
    status            TEXT NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active', 'in_remission', 'resolved')),
    onset_date        DATE,
    sensitivity_class TEXT NOT NULL DEFAULT 'standard'
                      CHECK (sensitivity_class IN ('standard', 'S')),
    recorded_by       TEXT,
    recorded_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_conditions_nida ON patient_conditions(nida_number);

-- 4. Medications -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_medications (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nida_number       TEXT NOT NULL REFERENCES patients(nida_number) ON DELETE CASCADE,
    drug_name         TEXT NOT NULL,
    dose              TEXT,
    frequency         TEXT,
    route             TEXT,
    start_date        DATE,
    end_date          DATE,
    status            TEXT NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active', 'stopped', 'completed')),
    sensitivity_class TEXT NOT NULL DEFAULT 'standard'
                      CHECK (sensitivity_class IN ('standard', 'S')),
    prescribed_by     TEXT,
    recorded_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_medications_nida ON patient_medications(nida_number);

-- 5. Insurance ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patient_insurance (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nida_number    TEXT NOT NULL REFERENCES patients(nida_number) ON DELETE CASCADE,
    scheme         TEXT NOT NULL,          -- e.g. NHIF, iCHF
    member_number  TEXT NOT NULL,
    valid_until    DATE,
    is_primary     BOOLEAN NOT NULL DEFAULT true,
    recorded_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (scheme, member_number)
);
CREATE INDEX IF NOT EXISTS idx_insurance_nida ON patient_insurance(nida_number);

COMMIT;
