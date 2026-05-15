import { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function SimulationPanel({ projectId, tasks }) {
  const [hours, setHours] = useState(8);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const res = await api.post(`/projects/${projectId}/simulate`, {
        availableHours: hours,
      });
      setResult(res.data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <h4 style={{ margin: 0 }}>🧪 Daily Simulation</h4>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input type="number" value={hours} min={1} step={0.5}
            onChange={e => setHours(+e.target.value)}
            style={styles.hoursInput} placeholder="Hours" />
          <button style={styles.btn} onClick={run} disabled={loading}>
            {loading ? 'Running...' : 'Simulate'}
          </button>
        </div>
      </div>

      {result && (
        <div style={{ marginTop: '1rem', fontSize: '14px' }}>
          <p style={styles.score}>
            Total Priority Score: <b>{result.totalPriorityScore}</b> · Hours used: <b>{result.hoursUsed}h</b>
          </p>

          <p style={styles.sectionLabel}>✅ Selected ({result.selectedTasks?.length})</p>
          {result.selectedTasks?.map(t => (
            <div key={t.id} style={styles.item}>
              <span>{t.title}</span>
              <span style={styles.meta}>P{t.priority} · {t.estimatedHours}h</span>
            </div>
          ))}

          {result.skippedTasks?.length > 0 && (
            <>
              <p style={{ ...styles.sectionLabel, color: '#f59e0b', marginTop: '0.75rem' }}>
                ⏭ Skipped ({result.skippedTasks.length})
              </p>
              {result.skippedTasks.map(t => (
                <div key={t.id} style={{ ...styles.item, opacity: 0.6 }}>
                  <span>{t.title}</span>
                  <span style={styles.meta}>{t.estimatedHours}h</span>
                </div>
              ))}
            </>
          )}

          {result.blockedTasks?.length > 0 && (
            <>
              <p style={{ ...styles.sectionLabel, color: '#ef4444', marginTop: '0.75rem' }}>
                🚫 Blocked ({result.blockedTasks.length})
              </p>
              {result.blockedTasks.map(t => (
                <div key={t.id} style={{ ...styles.item, opacity: 0.5 }}>
                  <span>{t.title}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  panel: { background: '#fff', padding: '1rem', borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' },
  hoursInput: { width: '70px', padding: '0.4rem', borderRadius: '6px', border: '1px solid #ddd', fontSize: '14px' },
  btn: { padding: '0.4rem 1rem', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' },
  score: { background: '#f0fdf4', padding: '0.5rem', borderRadius: '6px', marginBottom: '0.75rem' },
  sectionLabel: { fontWeight: 600, marginBottom: '0.4rem', color: '#333', fontSize: '13px' },
  item: { display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid #f0f0f0' },
  meta: { fontSize: '12px', color: '#999' },
};