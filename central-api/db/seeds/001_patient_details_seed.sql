-- AfyaID seed 001: MOCK clinical details for the 31 patients already in the database.
-- All data here is invented for demo purposes. Phone and member numbers are fake.
--
-- Re-runnable: it clears the four detail tables first, so anything added to
-- them by hand will be removed when you run this again.
--
-- Run from the repo root (Windows cmd), AFTER the 001 migration:
--   psql -U postgres -d afyaid_dev -f central-api\db\seeds\001_patient_details_seed.sql

\set ON_ERROR_STOP on

BEGIN;

TRUNCATE patient_allergies, patient_conditions, patient_medications, patient_insurance;

-- 1. Identity and critical details -------------------------------------------
UPDATE patients p SET
    sex                        = v.sex,
    phone                      = v.phone,
    blood_type                 = v.blood_type,
    blood_type_verified        = v.bt_verified,
    pregnancy_status           = v.preg,
    pregnancy_due_date         = v.due::date,
    pregnancy_updated_at       = v.preg_updated::date,
    emergency_contact_name     = v.ec_name,
    emergency_contact_relation = v.ec_rel,
    emergency_contact_phone    = v.ec_phone
FROM (VALUES
 -- nida                      sex       phone               blood bt_ver preg            due           preg_updated  ec_name            ec_rel     ec_phone
 ('19900615-12345-00001-07','female','+255 700 000 101','O+', true, 'pregnant',     '2027-03-10','2026-12-01','Hassan Juma',     'brother', '+255 700 000 199'),
 ('19700123-28837-00001-14','male',  '+255 700 000 102','A+', true, NULL,           NULL,        NULL,        'Rehema Mushi',    'wife',    '+255 700 000 103'),
 ('19720605-50621-00002-15','female','+255 700 000 103','O+', true, NULL,           NULL,        NULL,        'Erick Mushi',     'husband', '+255 700 000 102'),
 ('20020607-67061-00003-14','female','+255 700 000 104','A+', false,'not_pregnant', NULL,        '2026-09-14','Rehema Mushi',    'mother',  '+255 700 000 103'),
 ('20040620-64008-00004-15','female','+255 700 000 105','O+', true, 'pregnant',     '2027-05-20','2026-11-20','Rehema Mushi',    'mother',  '+255 700 000 103'),
 ('20000411-37113-00005-16','female','+255 700 000 106','A+', false,'not_pregnant', NULL,        '2026-07-02','Erick Mushi',     'father',  '+255 700 000 102'),
 ('19800104-61174-00006-16','male',  '+255 700 000 107','B+', false,NULL,           NULL,        NULL,        'Neema Lema',      'wife',    '+255 700 000 108'),
 ('19811226-47282-00007-18','female','+255 700 000 108','O+', false,'not_pregnant', NULL,        '2026-10-05','Kelvin Lema',     'husband', '+255 700 000 107'),
 ('20020106-94296-00008-12','female','+255 700 000 109','B+', false,'not_pregnant', NULL,        '2026-08-19','Neema Lema',      'mother',  '+255 700 000 108'),
 ('20001109-14065-00009-17','female','+255 700 000 110','O+', false,'not_pregnant', NULL,        '2026-06-30','Kelvin Lema',     'father',  '+255 700 000 107'),
 ('19720101-76701-00010-12','male',  '+255 700 000 111','O+', true, NULL,           NULL,        NULL,        'Janeth Kimaro',   'wife',    '+255 700 000 112'),
 ('19701106-74817-00011-16','female','+255 700 000 112','A+', true, NULL,           NULL,        NULL,        'Emmanuel Kimaro', 'husband', '+255 700 000 111'),
 ('20001108-80417-00012-17','male',  '+255 700 000 113','A+', false,NULL,           NULL,        NULL,        'Janeth Kimaro',   'mother',  '+255 700 000 112'),
 ('20050707-94236-00013-10','male',  '+255 700 000 114','O+', true, NULL,           NULL,        NULL,        'Janeth Kimaro',   'mother',  '+255 700 000 112'),
 ('19990909-20966-00014-13','female','+255 700 000 115','O+', false,'not_pregnant', NULL,        '2026-11-11','Emmanuel Kimaro', 'father',  '+255 700 000 111'),
 ('19841222-50697-00015-14','male',  '+255 700 000 116','AB+',false,NULL,           NULL,        NULL,        'Neema Mrema',     'wife',    '+255 700 000 117'),
 ('19860412-98159-00016-13','female','+255 700 000 117','A-', true, 'not_pregnant', NULL,        '2026-10-22','Kelvin Mrema',    'husband', '+255 700 000 116'),
 ('19990805-67533-00017-19','male',  '+255 700 000 118','A+', false,NULL,           NULL,        NULL,        'Neema Mrema',     'mother',  '+255 700 000 117'),
 ('19730506-49969-00018-12','male',  '+255 700 000 119','B+', true, NULL,           NULL,        NULL,        'Neema Moshi',     'wife',    '+255 700 000 120'),
 ('19751126-98548-00019-19','female','+255 700 000 120','O-', true, NULL,           NULL,        NULL,        'John Moshi',      'husband', '+255 700 000 119'),
 ('20020328-81551-00020-19','male',  '+255 700 000 121','B+', false,NULL,           NULL,        NULL,        'Neema Moshi',     'mother',  '+255 700 000 120'),
 ('20040913-15646-00021-18','male',  '+255 700 000 122',NULL, false,NULL,           NULL,        NULL,        'John Moshi',      'father',  '+255 700 000 119'),
 ('19800807-82954-00022-17','male',  '+255 700 000 123','O+', false,NULL,           NULL,        NULL,        'Diana Msuya',     'wife',    '+255 700 000 124'),
 ('19800925-78615-00023-13','female','+255 700 000 124','B-', true, 'not_pregnant', NULL,        '2026-09-03','David Msuya',     'husband', '+255 700 000 123'),
 ('20051202-82386-00024-10','female','+255 700 000 125','B+', false,'not_pregnant', NULL,        '2026-08-08','Diana Msuya',     'mother',  '+255 700 000 124'),
 ('19700226-99866-00025-10','male',  '+255 700 000 126','A+', true, NULL,           NULL,        NULL,        'Zawadi Mariki',   'wife',    '+255 700 000 127'),
 ('19690613-13852-00026-16','female','+255 700 000 127','O+', false,NULL,           NULL,        NULL,        'David Mariki',    'husband', '+255 700 000 126'),
 ('19990417-34624-00027-16','male',  '+255 700 000 128',NULL, false,NULL,           NULL,        NULL,        'Zawadi Mariki',   'mother',  '+255 700 000 127'),
 ('19721103-65467-00028-18','male',  '+255 700 000 129','O+', false,NULL,           NULL,        NULL,        'Rose Massawe',    'wife',    '+255 700 000 130'),
 ('19710817-26538-00029-15','female','+255 700 000 130','B+', false,NULL,           NULL,        NULL,        'Emmanuel Massawe','husband', '+255 700 000 129'),
 ('19990522-65658-00030-17','male',  '+255 700 000 131','B+', false,NULL,           NULL,        NULL,        'Rose Massawe',    'mother',  '+255 700 000 130')
) AS v(nida, sex, phone, blood_type, bt_verified, preg, due, preg_updated, ec_name, ec_rel, ec_phone)
WHERE p.nida_number = v.nida;

-- 2. Allergies -----------------------------------------------------------------
INSERT INTO patient_allergies (nida_number, substance, category, reaction, severity, recorded_by) VALUES
 ('19900615-12345-00001-07','Penicillin',            'drug',        'Rash and hives',               'moderate',        'SEED'),
 ('19700123-28837-00001-14','Sulfonamides (sulfa)',  'drug',        'Stevens-Johnson syndrome',     'life_threatening','SEED'),
 ('20020607-67061-00003-14','Peanuts',               'food',        'Throat swelling',              'life_threatening','SEED'),
 ('19811226-47282-00007-18','Aspirin / NSAIDs',      'drug',        'Wheezing',                     'severe',          'SEED'),
 ('20001108-80417-00012-17','Shellfish',             'food',        'Hives',                        'moderate',        'SEED'),
 ('19841222-50697-00015-14','Penicillin',            'drug',        'Anaphylaxis',                  'life_threatening','SEED'),
 ('19751126-98548-00019-19','Latex',                 'environment', 'Contact dermatitis',           'mild',            'SEED'),
 ('19800807-82954-00022-17','Chloroquine',           'drug',        'Severe itching',               'moderate',        'SEED'),
 ('20051202-82386-00024-10','House dust mites',      'environment', 'Sneezing, wheeze',             'mild',            'SEED'),
 ('19690613-13852-00026-16','Ciprofloxacin',         'drug',        'Tendon pain',                  'moderate',        'SEED'),
 ('19710817-26538-00029-15','Codeine',               'drug',        'Vomiting',                     'mild',            'SEED');

-- 3. Conditions (S = Class S, hidden by default) ------------------------------
INSERT INTO patient_conditions (nida_number, icd10_code, label, status, onset_date, sensitivity_class, recorded_by) VALUES
 ('19900615-12345-00001-07','O99.0', 'Anaemia in pregnancy',                 'active',   '2026-10-01','standard','SEED'),
 ('19700123-28837-00001-14','I10',   'Essential hypertension',               'active',   '2015-03-01','standard','SEED'),
 ('19700123-28837-00001-14','E11',   'Type 2 diabetes mellitus',             'active',   '2018-07-01','standard','SEED'),
 ('19720605-50621-00002-15','I10',   'Essential hypertension',               'active',   '2019-02-01','standard','SEED'),
 ('20000411-37113-00005-16','J45',   'Asthma',                               'active',   '2008-05-01','standard','SEED'),
 ('19800104-61174-00006-16','K27',   'Peptic ulcer',                         'resolved', '2020-01-10','standard','SEED'),
 ('19800104-61174-00006-16','E78.5', 'Hyperlipidaemia',                      'active',   '2023-04-01','standard','SEED'),
 ('19811226-47282-00007-18','E03.9', 'Hypothyroidism',                       'active',   '2017-09-01','standard','SEED'),
 ('19720101-76701-00010-12','D57.3', 'Sickle cell trait',                    'active',   '1972-01-01','standard','SEED'),
 ('19701106-74817-00011-16','D57.3', 'Sickle cell trait',                    'active',   '1970-11-06','standard','SEED'),
 ('20050707-94236-00013-10','D57.1', 'Sickle cell disease',                  'active',   '2006-01-15','standard','SEED'),
 ('19841222-50697-00015-14','I10',   'Essential hypertension',               'active',   '2020-06-01','standard','SEED'),
 ('19990805-67533-00017-19','F32.1', 'Moderate depressive episode',          'active',   '2025-03-01','S',       'SEED'),
 ('19730506-49969-00018-12','E11',   'Type 2 diabetes mellitus',             'active',   '2016-02-01','standard','SEED'),
 ('19730506-49969-00018-12','N18.3', 'Chronic kidney disease, stage 3',      'active',   '2023-08-01','standard','SEED'),
 ('19751126-98548-00019-19','B20',   'HIV disease',                          'active',   '2012-06-01','S',       'SEED'),
 ('19800807-82954-00022-17','G40.9', 'Epilepsy',                             'active',   '1995-04-01','standard','SEED'),
 ('19800925-78615-00023-13','I10',   'Essential hypertension',               'active',   '2021-11-01','standard','SEED'),
 ('19700226-99866-00025-10','I10',   'Essential hypertension',               'active',   '2010-05-01','standard','SEED'),
 ('19700226-99866-00025-10','I50.9', 'Heart failure',                        'active',   '2024-02-01','standard','SEED'),
 ('19690613-13852-00026-16','E11',   'Type 2 diabetes mellitus',             'active',   '2014-10-01','standard','SEED'),
 ('19721103-65467-00028-18','M10.9', 'Gout',                                 'active',   '2019-03-01','standard','SEED'),
 ('19710817-26538-00029-15','J45',   'Asthma',                               'active',   '1985-01-01','standard','SEED'),
 ('19990522-65658-00030-17','J45',   'Asthma',                               'active',   '2003-07-01','standard','SEED');

-- 4. Medications (ARVs and cotrimoxazole prophylaxis reveal HIV, so they are S too)
INSERT INTO patient_medications (nida_number, drug_name, dose, frequency, route, start_date, end_date, status, sensitivity_class, prescribed_by) VALUES
 ('19900615-12345-00001-07','Ferrous sulfate + folic acid',      '200 mg / 0.4 mg','Once daily',      'oral',    '2026-10-01',NULL,        'active',   'standard','SEED'),
 ('19700123-28837-00001-14','Amlodipine',                        '10 mg',          'Once daily',      'oral',    '2015-03-01',NULL,        'active',   'standard','SEED'),
 ('19700123-28837-00001-14','Metformin',                         '1000 mg',        'Twice daily',     'oral',    '2018-07-01',NULL,        'active',   'standard','SEED'),
 ('19720605-50621-00002-15','Amlodipine',                        '5 mg',           'Once daily',      'oral',    '2019-02-01',NULL,        'active',   'standard','SEED'),
 ('20040620-64008-00004-15','Ferrous sulfate + folic acid',      '200 mg / 0.4 mg','Once daily',      'oral',    '2026-11-20',NULL,        'active',   'standard','SEED'),
 ('20000411-37113-00005-16','Salbutamol inhaler',                '100 mcg x 2 puffs','As needed',     'inhaled', '2008-05-01',NULL,        'active',   'standard','SEED'),
 ('20000411-37113-00005-16','Beclomethasone inhaler',            '100 mcg x 2 puffs','Twice daily',   'inhaled', '2015-01-01',NULL,        'active',   'standard','SEED'),
 ('19800104-61174-00006-16','Omeprazole',                        '20 mg',          'Once daily',      'oral',    '2020-01-10','2020-04-10','completed','standard','SEED'),
 ('19800104-61174-00006-16','Atorvastatin',                      '20 mg',          'Once daily at night','oral', '2023-04-01',NULL,        'active',   'standard','SEED'),
 ('19811226-47282-00007-18','Levothyroxine',                     '100 mcg',        'Once daily',      'oral',    '2017-09-01',NULL,        'active',   'standard','SEED'),
 ('20050707-94236-00013-10','Hydroxyurea',                       '500 mg',         'Once daily',      'oral',    '2015-06-01',NULL,        'active',   'standard','SEED'),
 ('20050707-94236-00013-10','Folic acid',                        '5 mg',           'Once daily',      'oral',    '2006-01-15',NULL,        'active',   'standard','SEED'),
 ('19841222-50697-00015-14','Losartan',                          '50 mg',          'Once daily',      'oral',    '2020-06-01',NULL,        'active',   'standard','SEED'),
 ('19990805-67533-00017-19','Fluoxetine',                        '20 mg',          'Once daily',      'oral',    '2025-03-01',NULL,        'active',   'S',       'SEED'),
 ('19730506-49969-00018-12','Insulin glargine',                  '20 units',       'Once daily at night','subcutaneous','2023-08-01',NULL,  'active',   'standard','SEED'),
 ('19751126-98548-00019-19','Tenofovir/Lamivudine/Dolutegravir (TLD)','300/300/50 mg','Once daily',   'oral',    '2019-01-01',NULL,        'active',   'S',       'SEED'),
 ('19751126-98548-00019-19','Cotrimoxazole',                     '960 mg',         'Once daily',      'oral',    '2012-06-01',NULL,        'active',   'S',       'SEED'),
 ('19800807-82954-00022-17','Sodium valproate',                  '500 mg',         'Twice daily',     'oral',    '1995-04-01',NULL,        'active',   'standard','SEED'),
 ('19800925-78615-00023-13','Nifedipine (retard)',               '20 mg',          'Twice daily',     'oral',    '2021-11-01',NULL,        'active',   'standard','SEED'),
 ('19700226-99866-00025-10','Amlodipine',                        '5 mg',           'Once daily',      'oral',    '2010-05-01','2024-02-01','stopped',  'standard','SEED'),
 ('19700226-99866-00025-10','Enalapril',                         '10 mg',          'Twice daily',     'oral',    '2024-02-01',NULL,        'active',   'standard','SEED'),
 ('19700226-99866-00025-10','Furosemide',                        '40 mg',          'Once daily',      'oral',    '2024-02-01',NULL,        'active',   'standard','SEED'),
 ('19690613-13852-00026-16','Metformin',                         '500 mg',         'Twice daily',     'oral',    '2014-10-01',NULL,        'active',   'standard','SEED'),
 ('19690613-13852-00026-16','Glibenclamide',                     '5 mg',           'Once daily',      'oral',    '2019-05-01',NULL,        'active',   'standard','SEED'),
 ('19721103-65467-00028-18','Allopurinol',                       '300 mg',         'Once daily',      'oral',    '2019-03-01',NULL,        'active',   'standard','SEED'),
 ('19710817-26538-00029-15','Salbutamol inhaler',                '100 mcg x 2 puffs','As needed',     'inhaled', '1985-01-01',NULL,        'active',   'standard','SEED'),
 ('19990522-65658-00030-17','Salbutamol inhaler',                '100 mcg x 2 puffs','As needed',     'inhaled', '2003-07-01',NULL,        'active',   'standard','SEED');

-- 5. Insurance (Mariki family uninsured; Lema family's iCHF has expired) --------
INSERT INTO patient_insurance (nida_number, scheme, member_number, valid_until) VALUES
 ('19900615-12345-00001-07','NHIF','NH00100001','2027-06-30'),
 ('19700123-28837-00001-14','NHIF','NH00100002','2027-06-30'),
 ('19720605-50621-00002-15','NHIF','NH00100003','2027-06-30'),
 ('20020607-67061-00003-14','NHIF','NH00100004','2027-06-30'),
 ('20040620-64008-00004-15','NHIF','NH00100005','2027-06-30'),
 ('20000411-37113-00005-16','NHIF','NH00100006','2027-06-30'),
 ('19800104-61174-00006-16','iCHF','ICHF-00200001','2026-06-30'),
 ('19811226-47282-00007-18','iCHF','ICHF-00200002','2026-06-30'),
 ('20020106-94296-00008-12','iCHF','ICHF-00200003','2026-06-30'),
 ('20001109-14065-00009-17','iCHF','ICHF-00200004','2026-06-30'),
 ('19720101-76701-00010-12','NHIF','NH00100011','2027-03-31'),
 ('19701106-74817-00011-16','NHIF','NH00100012','2027-03-31'),
 ('20001108-80417-00012-17','NHIF','NH00100013','2027-03-31'),
 ('20050707-94236-00013-10','NHIF','NH00100014','2027-03-31'),
 ('19990909-20966-00014-13','NHIF','NH00100015','2027-03-31'),
 ('19841222-50697-00015-14','NHIF','NH00100016','2027-09-30'),
 ('19860412-98159-00016-13','NHIF','NH00100017','2027-09-30'),
 ('19990805-67533-00017-19','NHIF','NH00100018','2027-09-30'),
 ('19730506-49969-00018-12','iCHF','ICHF-00200019','2027-01-31'),
 ('19751126-98548-00019-19','iCHF','ICHF-00200020','2027-01-31'),
 ('20020328-81551-00020-19','iCHF','ICHF-00200021','2027-01-31'),
 ('20040913-15646-00021-18','iCHF','ICHF-00200022','2027-01-31'),
 ('19800807-82954-00022-17','NHIF','NH00100023','2027-12-31'),
 ('19800925-78615-00023-13','NHIF','NH00100024','2027-12-31'),
 ('20051202-82386-00024-10','NHIF','NH00100025','2027-12-31'),
 ('19721103-65467-00028-18','iCHF','ICHF-00200029','2027-05-31'),
 ('19710817-26538-00029-15','iCHF','ICHF-00200030','2027-05-31'),
 ('19990522-65658-00030-17','iCHF','ICHF-00200031','2027-05-31');

COMMIT;

-- Quick check: one row per patient with counts
SELECT p.full_name, p.sex, p.blood_type, p.pregnancy_status,
       (SELECT COUNT(*) FROM patient_allergies   a WHERE a.nida_number = p.nida_number) AS allergies,
       (SELECT COUNT(*) FROM patient_conditions  c WHERE c.nida_number = p.nida_number) AS conditions,
       (SELECT COUNT(*) FROM patient_medications m WHERE m.nida_number = p.nida_number) AS meds,
       (SELECT COUNT(*) FROM patient_insurance   i WHERE i.nida_number = p.nida_number) AS insurance
FROM patients p
ORDER BY p.full_name;
