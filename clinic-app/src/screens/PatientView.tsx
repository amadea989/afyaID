import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPatientSummary, getVisits } from '../api';
import NewVisitForm from './NewVisitForm';
import AddDetailsForm from './AddDetailsForm';

interface Patient {
    nida_number: string;
    full_name: string;
    date_of_birth: string;
    address: string;
}

type Severity = 'mild' | 'moderate' | 'severe' | 'life_threatening';

interface Allergy {
    id: string;
    substance: string;
    category: string;
    reaction: string | null;
    severity: Severity;
}

interface Condition {
    id: string;
    icd10_code: string | null;
    label: string;
    status: 'active' | 'in_remission' | 'resolved';
    onset_date: string | null;
}

interface Medication {
    id: string;
    drug_name: string;
    dose: string | null;
    frequency: string | null;
    route: string | null;
}

interface Visit {
    id: string;
    visit_date: string;
    facility_name: string;
    diagnosis_code: string | null;
    diagnosis_label: string | null;
    chief_complaint: string | null;
    treatment: string | null;
}

interface Insurance {
    scheme: string;
    member_number: string;
    valid_until: string | null;
    is_valid: boolean;
}

interface Summary {
    patient: {
        nida_number: string;
        full_name: string;
        date_of_birth: string | null;
        age: number | null;
        sex: 'female' | 'male' | null;
        phone: string | null;
        address: string | null;
        blood_type: string | null;
        blood_type_verified: boolean;
    };
    alerts: {
        allergies: Allergy[];
        pregnancy: { status: string; due_date: string | null; updated_at: string | null } | null;
    };
    conditions: Condition[];
    medications: Medication[];
    recent_visits: Visit[];
    total_visits: number;
    insurance: Insurance[];
    emergency_contact: { name: string; relation: string | null; phone: string | null } | null;
    restricted: { conditions: number; medications: number; visits: number };
}

interface Props {
    patient: Patient;
    facilityId: string;
    clinicianId: string;
    onBack: () => void;
}

export default function PatientView({ patient, facilityId, clinicianId, onBack }: Props) {
    const { t } = useTranslation();
    const [summary, setSummary] = useState<Summary | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [allVisits, setAllVisits] = useState<Visit[] | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [showAdd, setShowAdd] = useState(false);
    const [refresh, setRefresh] = useState(0);

    useEffect(() => {
        let cancelled = false;
        getPatientSummary(patient.nida_number)
            .then(res => { if (!cancelled) { setSummary(res.data); setLoadError(false); } })
            .catch(() => { if (!cancelled) setLoadError(true); });
        return () => { cancelled = true; };
    }, [patient.nida_number, refresh]);

    const toggleAllVisits = () => {
        if (allVisits) {
            setAllVisits(null);
            return;
        }
        getVisits(patient.nida_number)
            .then(res => setAllVisits(res.data))
            .catch(() => setAllVisits(null));
    };

    if (loadError) {
        return (
            <div>
                <p style={styles.errorText}>{t('app.load_error')}</p>
                <button style={styles.btnSecondary} onClick={onBack}>{t('app.back')}</button>
            </div>
        );
    }
    if (!summary) {
        return <p style={styles.empty}>{t('app.loading')}</p>;
    }

    const p = summary.patient;
    const { allergies, pregnancy } = summary.alerts;
    const isPregnant = pregnancy?.status === 'pregnant';
    const restrictedCount =
        summary.restricted.conditions + summary.restricted.medications + summary.restricted.visits;
    const visits = allVisits ?? summary.recent_visits;
    const sexLabel = p.sex === 'female' ? t('app.sex_female') : p.sex === 'male' ? t('app.sex_male') : '';

    return (
        <div>
            {/* 1. Critical alerts: allergies and pregnancy */}
            {(allergies.length > 0 || isPregnant) && (
                <div style={styles.alertBox}>
                    <p style={styles.alertTitle}>⚠ {t('app.alerts')}</p>
                    {allergies.map(a => (
                        <p key={a.id} style={styles.alertLine}>
                            <strong>{t('app.allergies')}: {a.substance}</strong>
                            {' '}({[a.reaction, t(`app.severity_${a.severity}`)].filter(Boolean).join(', ')})
                        </p>
                    ))}
                    {isPregnant && (
                        <p style={styles.alertLine}>
                            <strong>{t('app.pregnant')}</strong>
                            {pregnancy?.due_date && <> ({t('app.due_date')} {pregnancy.due_date})</>}
                        </p>
                    )}
                </div>
            )}

            {/* 2. Identity */}
            <div style={styles.card}>
                <div style={styles.cardHeader}>
                    <h2 style={styles.name}>{p.full_name}</h2>
                    <span style={styles.bloodBadge} title={p.blood_type_verified ? t('app.lab_confirmed') : t('app.unverified')}>
                        {p.blood_type ?? '?'}{p.blood_type && p.blood_type_verified ? ' ✓' : ''}
                    </span>
                </div>
                <p style={styles.meta}>
                    {[sexLabel, p.age !== null ? `${t('app.age')} ${p.age}` : ''].filter(Boolean).join(' · ')}
                </p>
                <p style={styles.meta}>NIDA: {p.nida_number}</p>
                <p style={styles.meta}>{t('app.dob')}: {p.date_of_birth ?? '-'}</p>
                <p style={styles.meta}>{t('app.phone')}: {p.phone ?? '-'}</p>
                <p style={styles.meta}>{t('app.address')}: {p.address ?? '-'}</p>
                <p style={styles.meta}>
                    {t('app.blood_type')}: {p.blood_type
                        ? `${p.blood_type} (${p.blood_type_verified ? t('app.lab_confirmed') : t('app.unverified')})`
                        : t('app.blood_unknown')}
                </p>
                {allergies.length === 0 && <p style={styles.metaMuted}>{t('app.no_allergies')}</p>}
            </div>

            {restrictedCount > 0 && (
                <p style={styles.restricted}>🔒 {t('app.restricted', { count: restrictedCount })}</p>
            )}

            {/* 3. Active conditions and treatments */}
            <h3 style={styles.sectionTitle}>{t('app.conditions')}</h3>
            {summary.conditions.length === 0 ? (
                <p style={styles.empty}>{t('app.no_conditions')}</p>
            ) : (
                <ul style={styles.list}>
                    {summary.conditions.map(c => (
                        <li key={c.id} style={c.status === 'resolved' ? styles.listItemMuted : styles.listItem}>
                            {c.label}
                            {c.icd10_code && <span style={styles.code}> {c.icd10_code}</span>}
                            {c.onset_date && <span style={styles.small}> · {t('app.since')} {c.onset_date.slice(0, 4)}</span>}
                            {c.status !== 'active' && <span style={styles.small}> ({t(`app.status_${c.status}`)})</span>}
                        </li>
                    ))}
                </ul>
            )}

            <h3 style={styles.sectionTitle}>{t('app.medications')}</h3>
            {summary.medications.length === 0 ? (
                <p style={styles.empty}>{t('app.no_medications')}</p>
            ) : (
                <ul style={styles.list}>
                    {summary.medications.map(m => (
                        <li key={m.id} style={styles.listItem}>
                            <strong>{m.drug_name}</strong>
                            <span style={styles.small}> {[m.dose, m.frequency, m.route].filter(Boolean).join(', ')}</span>
                        </li>
                    ))}
                </ul>
            )}

            {/* Actions */}
            <div style={styles.row}>
                <button style={styles.btnSecondary} onClick={onBack}>{t('app.back')}</button>
                <button style={styles.btnOutline} onClick={() => { setShowAdd(!showAdd); setShowForm(false); }}>
                    {showAdd ? t('app.cancel') : t('app.add_details')}
                </button>
                <button style={styles.btnPrimary} onClick={() => { setShowForm(!showForm); setShowAdd(false); }}>
                    {showForm ? t('app.cancel') : t('app.new_visit')}
                </button>
            </div>

            {showAdd && (
                <AddDetailsForm
                    nidaNumber={p.nida_number}
                    clinicianId={clinicianId}
                    onSaved={() => {
                        setShowAdd(false);
                        setRefresh(r => r + 1);
                    }}
                />
            )}

            {showForm && (
                <NewVisitForm
                    nidaNumber={p.nida_number}
                    facilityId={facilityId}
                    clinicianId={clinicianId}
                    onSaved={() => {
                        setShowForm(false);
                        setAllVisits(null);
                        setRefresh(r => r + 1);
                    }}
                />
            )}

            {/* 4. Visits */}
            <h3 style={styles.sectionTitle}>{t('app.recent_visits')}</h3>
            {visits.length === 0 ? (
                <p style={styles.empty}>{t('app.no_visits')}</p>
            ) : (
                visits.map(v => (
                    <div key={v.id} style={styles.visitCard}>
                        <div style={styles.visitHeader}>
                            <span style={styles.visitDate}>{v.visit_date.slice(0, 10)}</span>
                            <span style={styles.visitFacility}>{v.facility_name}</span>
                        </div>
                        <p style={styles.visitField}><strong>{t('app.complaint')}:</strong> {v.chief_complaint}</p>
                        <p style={styles.visitField}>
                            <strong>{t('app.diagnosis')}:</strong> {v.diagnosis_label}
                            {v.diagnosis_code && <span style={styles.code}> {v.diagnosis_code}</span>}
                        </p>
                        <p style={styles.visitField}><strong>{t('app.treatment')}:</strong> {v.treatment}</p>
                    </div>
                ))
            )}
            {summary.total_visits > summary.recent_visits.length && (
                <button style={styles.linkBtn} onClick={toggleAllVisits}>
                    {allVisits ? t('app.show_less') : t('app.show_all', { count: summary.total_visits })}
                </button>
            )}

            {/* 5. Admin details */}
            <h3 style={styles.sectionTitle}>{t('app.insurance')}</h3>
            {summary.insurance.length === 0 ? (
                <p style={styles.empty}>{t('app.no_insurance')}</p>
            ) : (
                summary.insurance.map(i => (
                    <p key={`${i.scheme}-${i.member_number}`} style={styles.adminLine}>
                        <strong>{i.scheme}</strong> · {t('app.member_no')} {i.member_number}
                        {i.valid_until && <> · {t('app.valid_until')} {i.valid_until}</>}
                        {!i.is_valid && <span style={styles.expired}> {t('app.expired')}</span>}
                    </p>
                ))
            )}

            <h3 style={styles.sectionTitle}>{t('app.emergency_contact')}</h3>
            {summary.emergency_contact ? (
                <p style={styles.adminLine}>
                    <strong>{summary.emergency_contact.name}</strong>
                    {summary.emergency_contact.relation && <> ({summary.emergency_contact.relation})</>}
                    {summary.emergency_contact.phone && <> · {summary.emergency_contact.phone}</>}
                </p>
            ) : (
                <p style={styles.empty}>{t('app.no_emergency_contact')}</p>
            )}
        </div>
    );
}

const styles = {
    alertBox:      { background:'#FCEBEB', border:'2px solid #A32D2D', borderRadius:'10px',
                     padding:'0.75rem 1rem', marginBottom:'1rem' },
    alertTitle:    { margin:'0 0 0.4rem', color:'#A32D2D', fontWeight:700 },
    alertLine:     { margin:'0.2rem 0', fontSize:'0.95rem', color:'#5A1414' },
    card:          { background:'#E1F5EE', borderRadius:'10px', padding:'1rem', marginBottom:'1rem' },
    cardHeader:    { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.4rem' },
    name:          { margin:0, color:'#0F6E56', fontSize:'1.2rem' },
    bloodBadge:    { background:'#A32D2D', color:'#fff', borderRadius:'999px', padding:'0.2rem 0.7rem',
                     fontWeight:700, fontSize:'0.9rem' },
    meta:          { margin:'0.2rem 0', fontSize:'0.9rem', color:'#444' },
    metaMuted:     { margin:'0.4rem 0 0', fontSize:'0.85rem', color:'#888', fontStyle:'italic' as const },
    restricted:    { background:'#F1EFE8', border:'1px dashed #999', borderRadius:'8px',
                     padding:'0.5rem 0.75rem', fontSize:'0.85rem', color:'#555', marginBottom:'1rem' },
    list:          { margin:'0 0 1rem', paddingLeft:'1.2rem' },
    listItem:      { margin:'0.25rem 0', fontSize:'0.95rem', color:'#333' },
    listItemMuted: { margin:'0.25rem 0', fontSize:'0.95rem', color:'#999' },
    code:          { fontFamily:'monospace', fontSize:'0.8rem', color:'#3C3489' },
    small:         { fontSize:'0.85rem', color:'#666' },
    row:           { display:'flex', gap:'0.5rem', margin:'1rem 0' },
    btnPrimary:    { flex:1, padding:'0.75rem', background:'#0F6E56', color:'#fff',
                     border:'none', borderRadius:'8px', cursor:'pointer', fontSize:'1rem' },
    btnOutline:    { padding:'0.75rem 1rem', background:'#fff', color:'#0F6E56',
                     border:'1px solid #0F6E56', borderRadius:'8px', cursor:'pointer', fontSize:'1rem' },
    btnSecondary:  { padding:'0.75rem 1rem', background:'#F1EFE8', color:'#444',
                     border:'1px solid #ccc', borderRadius:'8px', cursor:'pointer', fontSize:'1rem' },
    linkBtn:       { background:'none', border:'none', color:'#0F6E56', cursor:'pointer',
                     padding:0, marginBottom:'1rem', fontSize:'0.9rem', textDecoration:'underline' },
    sectionTitle:  { color:'#3C3489', margin:'1rem 0 0.5rem' },
    empty:         { color:'#888', fontStyle:'italic' as const },
    errorText:     { color:'#A32D2D' },
    visitCard:     { border:'1px solid #ddd', borderRadius:'8px', padding:'0.75rem',
                     marginBottom:'0.75rem', background:'#fff' },
    visitHeader:   { display:'flex', justifyContent:'space-between', marginBottom:'0.5rem' },
    visitDate:     { fontWeight:500, color:'#0F6E56', fontSize:'0.9rem' },
    visitFacility: { color:'#888', fontSize:'0.85rem' },
    visitField:    { margin:'0.2rem 0', fontSize:'0.9rem', color:'#333' },
    adminLine:     { margin:'0.25rem 0', fontSize:'0.9rem', color:'#333' },
    expired:       { color:'#fff', background:'#A32D2D', borderRadius:'4px', padding:'0 0.35rem',
                     fontSize:'0.75rem', fontWeight:700, marginLeft:'0.35rem' }
};
