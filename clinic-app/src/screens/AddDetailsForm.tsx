import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { addAllergy, addCondition, addMedication } from '../api';

type Kind = 'allergy' | 'condition' | 'medication';

interface Props {
    nidaNumber: string;
    clinicianId: string;
    onSaved: () => void;
}

const EMPTY = {
    allergy:    { substance: '', category: 'drug', reaction: '', severity: 'moderate' },
    condition:  { label: '', icd10_code: '', status: 'active', onset_date: '', sensitive: false },
    medication: { drug_name: '', dose: '', frequency: '', route: 'oral', start_date: '', sensitive: false },
};

export default function AddDetailsForm({ nidaNumber, clinicianId, onSaved }: Props) {
    const { t } = useTranslation();
    const [kind, setKind] = useState<Kind>('allergy');
    const [allergy, setAllergy] = useState(EMPTY.allergy);
    const [condition, setCondition] = useState(EMPTY.condition);
    const [medication, setMedication] = useState(EMPTY.medication);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleSave = async () => {
        setSaving(true);
        setError('');
        try {
            if (kind === 'allergy') {
                await addAllergy(nidaNumber, { ...allergy, recorded_by: clinicianId });
                setAllergy(EMPTY.allergy);
            } else if (kind === 'condition') {
                const { sensitive, ...rest } = condition;
                await addCondition(nidaNumber, {
                    ...rest,
                    sensitivity_class: sensitive ? 'S' : 'standard',
                    recorded_by: clinicianId,
                });
                setCondition(EMPTY.condition);
            } else {
                const { sensitive, ...rest } = medication;
                await addMedication(nidaNumber, {
                    ...rest,
                    sensitivity_class: sensitive ? 'S' : 'standard',
                    prescribed_by: clinicianId,
                });
                setMedication(EMPTY.medication);
            }
            onSaved();
        } catch (err: unknown) {
            const fields = (err as { response?: { data?: { fields?: string[] } } })
                .response?.data?.fields;
            setError(fields?.length
                ? `${t('app.check_fields')}: ${fields.map(f => t(`app.f_${f}`)).join(', ')}`
                : t('app.save_error'));
        } finally {
            setSaving(false);
        }
    };

    // Small helpers to keep the JSX short
    const field = (label: string, input: React.ReactNode) => (
        <div style={styles.field}>
            <label style={styles.label}>{label}</label>
            {input}
        </div>
    );
    const select = (value: string, options: string[], prefix: string, onChange: (v: string) => void) => (
        <select style={styles.input} value={value} onChange={e => onChange(e.target.value)}>
            {options.map(o => <option key={o} value={o}>{t(`app.${prefix}${o}`)}</option>)}
        </select>
    );
    const input = (value: string, onChange: (v: string) => void, extra: object = {}) => (
        <input style={styles.input} value={value} onChange={e => onChange(e.target.value)} {...extra} />
    );
    const sensitiveBox = (checked: boolean, onChange: (v: boolean) => void) => (
        <label style={styles.checkbox}>
            <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
            {' '}{t('app.mark_sensitive')}
        </label>
    );

    return (
        <div style={styles.container}>
            <div style={styles.tabs}>
                {(['allergy', 'condition', 'medication'] as const).map(k => (
                    <button
                        key={k}
                        style={k === kind ? styles.tabActive : styles.tab}
                        onClick={() => { setKind(k); setError(''); }}
                    >
                        {t(`app.add_${k}`)}
                    </button>
                ))}
            </div>

            {kind === 'allergy' && <>
                {field(t('app.f_substance') + ' *', input(allergy.substance,
                    v => setAllergy({ ...allergy, substance: v }), { maxLength: 100, placeholder: 'e.g. Penicillin' }))}
                {field(t('app.f_category'), select(allergy.category,
                    ['drug', 'food', 'environment', 'other'], 'cat_', v => setAllergy({ ...allergy, category: v })))}
                {field(t('app.f_reaction'), input(allergy.reaction,
                    v => setAllergy({ ...allergy, reaction: v }), { maxLength: 200, placeholder: 'e.g. Rash, swelling' }))}
                {field(t('app.f_severity'), select(allergy.severity,
                    ['mild', 'moderate', 'severe', 'life_threatening'], 'severity_', v => setAllergy({ ...allergy, severity: v })))}
            </>}

            {kind === 'condition' && <>
                {field(t('app.f_label') + ' *', input(condition.label,
                    v => setCondition({ ...condition, label: v }), { maxLength: 200, placeholder: 'e.g. Essential hypertension' }))}
                {field(t('app.f_icd10_code'), input(condition.icd10_code,
                    v => setCondition({ ...condition, icd10_code: v }), { maxLength: 8, placeholder: 'e.g. I10' }))}
                {field(t('app.f_status'), select(condition.status,
                    ['active', 'in_remission', 'resolved'], 'status_', v => setCondition({ ...condition, status: v })))}
                {field(t('app.f_onset_date'), input(condition.onset_date,
                    v => setCondition({ ...condition, onset_date: v }), { type: 'date' }))}
                {sensitiveBox(condition.sensitive, v => setCondition({ ...condition, sensitive: v }))}
            </>}

            {kind === 'medication' && <>
                {field(t('app.f_drug_name') + ' *', input(medication.drug_name,
                    v => setMedication({ ...medication, drug_name: v }), { maxLength: 150, placeholder: 'e.g. Amlodipine' }))}
                {field(t('app.f_dose'), input(medication.dose,
                    v => setMedication({ ...medication, dose: v }), { maxLength: 50, placeholder: 'e.g. 5 mg' }))}
                {field(t('app.f_frequency'), input(medication.frequency,
                    v => setMedication({ ...medication, frequency: v }), { maxLength: 50, placeholder: 'e.g. Once daily' }))}
                {field(t('app.f_route'), select(medication.route,
                    ['oral', 'inhaled', 'subcutaneous', 'intramuscular', 'intravenous', 'topical', 'other'], 'route_',
                    v => setMedication({ ...medication, route: v })))}
                {field(t('app.f_start_date'), input(medication.start_date,
                    v => setMedication({ ...medication, start_date: v }), { type: 'date' }))}
                {sensitiveBox(medication.sensitive, v => setMedication({ ...medication, sensitive: v }))}
            </>}

            {error && <p style={styles.error}>{error}</p>}
            <button style={styles.button} onClick={handleSave} disabled={saving}>
                {saving ? '...' : t('app.save_details')}
            </button>
        </div>
    );
}

const styles = {
    container: { background:'#f9f9f9', borderRadius:'8px', padding:'1rem',
                 marginBottom:'1rem', border:'1px solid #ddd' },
    tabs:      { display:'flex', gap:'0.4rem', marginBottom:'0.75rem' },
    tab:       { flex:1, padding:'0.5rem', background:'#fff', color:'#0F6E56',
                 border:'1px solid #0F6E56', borderRadius:'6px', cursor:'pointer', fontSize:'0.85rem' },
    tabActive: { flex:1, padding:'0.5rem', background:'#0F6E56', color:'#fff',
                 border:'1px solid #0F6E56', borderRadius:'6px', cursor:'pointer', fontSize:'0.85rem' },
    field:     { marginBottom:'0.6rem' },
    label:     { display:'block', fontSize:'0.85rem', color:'#555', marginBottom:'0.25rem' },
    input:     { width:'100%', padding:'0.5rem', fontSize:'0.95rem', borderRadius:'6px',
                 border:'1px solid #ccc', boxSizing:'border-box' as const, background:'#fff' },
    checkbox:  { display:'block', fontSize:'0.85rem', color:'#A32D2D', margin:'0.25rem 0 0.75rem' },
    error:     { color:'#A32D2D', fontSize:'0.9rem' },
    button:    { width:'100%', padding:'0.75rem', background:'#3C3489', color:'#fff',
                 border:'none', borderRadius:'8px', cursor:'pointer', fontSize:'1rem' }
};
