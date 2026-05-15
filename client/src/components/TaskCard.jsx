const statusColors = {
  Pending: '#f59e0b', Running: '#3b82f6',
  Completed: '#10b981', Failed: '#ef4444', Blocked: '#6b7280'
};

export default function TaskCard({ task, onEdit, onDelete }) {
  return (
    <div style={styles.card}>
      <div style={styles.top}>
        <span style={styles.title}>{task.title}</span>
        <span style={{ ...styles.badge, background: statusColors[task.status] }}>
          {task.status}
        </span>
      </div>
      <p style={styles.desc}>{task.description || '—'}</p>
      <div style={styles.meta}>
        <span>Priority: <b>{task.priority}</b></span>
        <span>⏱ {task.estimatedHours}h</span>
        {task.resourceTag && <span>🏷 {task.resourceTag}</span>}
        <span>v{task.versionNumber}</span>
      </div>
      {task.dependencies?.length > 0 && (
        <p style={styles.deps}>
          Deps: {task.dependencies.map(d => d.title || d).join(', ')}
        </p>
      )}
      <div style={styles.actions}>
        <button style={styles.editBtn} onClick={() => onEdit(task)}>Edit</button>
        <button style={styles.delBtn} onClick={() => onDelete(task._id)}>Delete</button>
      </div>
    </div>
  );
}

const styles = {
  card: { background: '#fff', padding: '1rem', borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', marginBottom: '0.75rem' },
  top: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' },
  title: { fontWeight: 600, fontSize: '15px' },
  badge: { padding: '2px 10px', borderRadius: '12px', color: '#fff', fontSize: '12px' },
  desc: { color: '#666', fontSize: '13px', marginBottom: '0.5rem' },
  meta: { display: 'flex', gap: '1rem', fontSize: '13px', color: '#555', flexWrap: 'wrap' },
  deps: { fontSize: '12px', color: '#888', marginTop: '0.4rem' },
  actions: { display: 'flex', gap: '0.5rem', marginTop: '0.75rem' },
  editBtn: { padding: '4px 12px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' },
  delBtn: { padding: '4px 12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' },
};