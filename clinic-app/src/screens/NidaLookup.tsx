import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getPatient, searchPatients } from '../api';

interface Patient {
    nida_number: string;
    full_name: string;
    date_of_birth: string;
    address: string;
}

interface SearchResult {
    nida_number: string;
    full_name: string;
    date_of_birth: string | null;
    age: number | null;
    sex: 'female' | 'male' | null;
}

interface Props {
    onPatientFound: (patient: Patient) => void;
}

// A full NIDA number (YYYYMMDD-NNNNN-NNNNN-NN) opens the patient directly.
// Anything else (a name, or part of a NIDA number) shows a list to pick from.
const FULL_NIDA = /^\d{8}-\d{5}-\d{5}-\d{2}$/;

export default function NidaLookup({ onPatientFound }: Props) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const openPatient = async (nida: string) => {
        setLoading(true);
        setError('');
        try {
            const res = await getPatient(nida);
            onPatientFound(res.data);
        } catch {
            setError(t('app.not_found'));
        } finally {
            setLoading(false);
        }
    };

    const handleLookup = async () => {
        const q = query.trim();
        setResults([]);
        setError('');
        if (!q) return;

        if (FULL_NIDA.test(q)) {
            await openPatient(q);
            return;
        }
        if (q.length < 3) {
            setError(t('app.too_short'));
            return;
        }

        setLoading(true);
        try {
            const res = await searchPatients(q);
            const rows: SearchResult[] = res.data;
            if (rows.length === 0) {
                setError(t('app.not_found'));
            }
            setResults(rows);
        } catch {
            setError(t('app.search_error'));
        } finally {
            setLoading(false);
        }
    };

    const sexLabel = (sex: SearchResult['sex']) =>
        sex === 'female' ? t('app.sex_female') : sex === 'male' ? t('app.sex_male') : '';

    return (
        <div style={styles.container}>
        <h2 style={styles.label}>{t('app.search')}</h2>
        <input
            style={styles.input}
            value={query}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent) => e.key === 'Enter' && handleLookup()}
            placeholder={t('app.search_placeholder')}
            maxLength={50}
        />
        <button style={styles.button} onClick={handleLookup} disabled={loading}>
            {loading ? '...' : t('app.search_btn')}
        </button>
        {error && <p style={styles.error}>{error}</p>}

        {results.length > 0 && (
            <div style={styles.results}>
            <p style={styles.resultsTitle}>{t('app.pick_patient')} ({results.length})</p>
            {results.map(r => (
                <button
                    key={r.nida_number}
                    style={styles.resultRow}
                    onClick={() => openPatient(r.nida_number)}
                    disabled={loading}
                >
                    <span style={styles.resultName}>{r.full_name}</span>
                    <span style={styles.resultMeta}>
                        {[
                            sexLabel(r.sex),
                            r.age !== null ? `${t('app.age')} ${r.age}` : '',
                            r.date_of_birth ? `${t('app.dob')}: ${r.date_of_birth}` : '',
                        ].filter(Boolean).join(' · ')}
                    </span>
                    <span style={styles.resultNida}>NIDA {r.nida_number}</span>
                </button>
            ))}
            </div>
        )}
        </div>
    );
}

const styles = {
    container: { marginBottom: '1.5rem' },
    label:     { fontSize: '1rem', marginBottom: '0.5rem' },
    input:     { width: '100%', padding: '0.75rem', fontSize: '1rem',
                borderRadius: '8px', border: '1px solid #ccc',
                marginBottom: '0.5rem', boxSizing: 'border-box' as const },
    button:    { width: '100%', padding: '0.75rem', fontSize: '1rem',
                background: '#0F6E56', color: '#fff', border: 'none',
                borderRadius: '8px', cursor: 'pointer' },
    error:     { color: '#A32D2D', marginTop: '0.5rem' },
    results:      { marginTop: '1rem' },
    resultsTitle: { fontSize: '0.85rem', color: '#666', margin: '0 0 0.5rem' },
    resultRow:    { display: 'flex', flexDirection: 'column' as const, alignItems: 'flex-start',
                    width: '100%', textAlign: 'left' as const, padding: '0.75rem',
                    marginBottom: '0.5rem', background: '#fff', border: '1px solid #ddd',
                    borderRadius: '8px', cursor: 'pointer', gap: '0.15rem' },
    resultName:   { fontWeight: 600, color: '#0F6E56', fontSize: '1rem' },
    resultMeta:   { fontSize: '0.85rem', color: '#444' },
    resultNida:   { fontSize: '0.8rem', color: '#888', fontFamily: 'monospace' }
};
