import { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function ExecutionPanel({ projectId }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const res = await api.post(`/projects/${projectId}/compute-execution`);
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
        <h4 style={{ margin: 0 }}>⚙️ Execution Plan</h4>
        <button style={styles.btn} onClick={run} disabled={loading}>
          {loading ? 'Computing...' : 'Compute'}
        </button>
      </div>
      {result && (
        <div style={{ marginTop: '1rem' }}>
          <p style={styles.label}>Execution Order ({result.executionOrder?.length} tasks)</p>
          {result.executionOrder?.map((t, i) => (
            <div key={t.id} style={styles.item}>
              <span style={styles.num}>{i + 1}</span>
              <span>{t.title}</span>
              <span style={styles.meta}>P{t.priority} · {t.estimatedHours}h</span>
            </div>
          ))}
          {result.blockedTasks?.length > 0 && (
            <>
              <p style={{ ...styles.label, color: '#ef4444', marginTop: '1rem' }}>
                Blocked ({result.blockedTasks.length})
              </p>
              {result.blockedTasks.map(t => (
                <div key={t.id} style={{ ...styles.item, opacity: 0.6 }}>
                  <span>🚫 {t.title}</span>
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
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  btn: { padding: '0.4rem 1rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' },
  label: { fontWeight: 600, marginBottom: '0.5rem', color: '#333', fontSize: '13px' },
  item: { display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.4rem 0', borderBottom: '1px solid #f0f0f0', fontSize: '14px' },
  num: { background: '#4f46e5', color: '#fff', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', flexShrink: 0 },
  meta: { marginLeft: 'auto', fontSize: '12px', color: '#999' },
};