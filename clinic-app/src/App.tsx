import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import NidaLookup from './screens/NidaLookup';
import PatientView from './screens/PatientView';
import i18n from './i18n';
import API from './api';

interface Patient {
  nida_number: string;
  full_name: string;
  date_of_birth: string;
  address: string;
}

interface Facility {
  id: string;
  name: string;
  district: string;
  region: string;
}

export default function App() {
  const { t } = useTranslation();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [lang, setLang] = useState('en');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilityIdx, setFacilityIdx] = useState(0);
  const [loadingFacilities, setLoadingFacilities] = useState(true);

  useEffect(() => {
    API.get('/facilities')
      .then(res => {
        setFacilities(res.data);
        setLoadingFacilities(false);
      })
      .catch(() => setLoadingFacilities(false));
  }, []);

  const currentFacility = facilities[facilityIdx];

  const toggleLang = () => {
    const next = lang === 'en' ? 'sw' : 'en';
    setLang(next);
    i18n.changeLanguage(next);
  };

  return (
    <div style={styles.app}>
      <div style={styles.header}>
        <span style={styles.logo}>AfyaID</span>
        <div style={styles.headerRight}>
          <button style={styles.langBtn} onClick={toggleLang}>
            {lang === 'en' ? '🇹🇿 Swahili' : '🇬🇧 English'}
          </button>
        </div>
      </div>

      {/* Facility selector bar */}
      <div style={styles.facilityBar}>
        <span style={styles.facilityLabel}>📍 Current facility:</span>
        {loadingFacilities ? (
          <span style={styles.facilityLabel}>Loading...</span>
        ) : (
          <select
            style={styles.facilitySelect}
            value={facilityIdx}
            onChange={e => {
              setFacilityIdx(Number(e.target.value));
              setPatient(null);
            }}
          >
            {facilities.map((f, i) => (
              <option key={f.id} value={i}>
                {f.name} — {f.district}
              </option>
            ))}
          </select>
        )}
      </div>

      <div style={styles.content}>
        <h1 style={styles.title}>{t('app.title')}</h1>
        {!currentFacility ? (
          <p style={{ color: '#888' }}>Loading facilities...</p>
        ) : !patient ? (
          <NidaLookup onPatientFound={setPatient} />
        ) : (
          <PatientView
            patient={patient}
            facilityId={currentFacility.id}
            clinicianId="DR-001"
            onBack={() => setPatient(null)}
          />
        )}
      </div>
    </div>
  );
}

const styles = {
  app:            { minHeight:'100vh', background:'#F8F7F4',
                    fontFamily:'system-ui, sans-serif' },
  header:         { background:'#0F6E56', padding:'0.75rem 1rem',
                    display:'flex', justifyContent:'space-between',
                    alignItems:'center' },
  logo:           { color:'#fff', fontWeight:700, fontSize:'1.2rem' },
  headerRight:    { display:'flex', alignItems:'center', gap:'0.75rem' },
  facilityBar:    { background:'#E1F5EE', padding:'0.5rem 1rem',
                    display:'flex', alignItems:'center', gap:'0.75rem',
                    borderBottom:'1px solid #B2DFDB' },
  facilityLabel:  { fontSize:'0.85rem', color:'#0F6E56', fontWeight:500 },
  facilitySelect: { padding:'0.3rem 0.5rem', borderRadius:'6px',
                    border:'1px solid #0F6E56', fontSize:'0.85rem',
                    color:'#0F6E56', background:'#fff', cursor:'pointer',
                    maxWidth: '300px' },
  langBtn:        { background:'transparent', color:'#fff',
                    border:'1px solid rgba(255,255,255,0.4)',
                    borderRadius:'6px', padding:'0.25rem 0.75rem',
                    cursor:'pointer', fontSize:'0.85rem' },
  content:        { maxWidth:'600px', margin:'0 auto', padding:'1.5rem 1rem' },
  title:          { color:'#3C3489', marginBottom:'1.5rem', fontSize:'1.3rem' }
};