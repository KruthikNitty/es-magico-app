import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function TaskModal({ projectId, task, tasks, onClose, onSaved }) {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: '', description: '', priority: 3,
    estimatedHours: 1, resourceTag: '', maxRetries: 3,
    dependencies: [], status: 'Pending',
  });

  useEffect(() => {
    if (task) setForm({
      title: task.title, description: task.description || '',
      priority: task.priority, estimatedHours: task.estimatedHours,
      resourceTag: task.resourceTag || '', maxRetries: task.maxRetries,
      dependencies: task.dependencies?.map(d => d._id || d) || [],
      status: task.status,
    });
  }, [task]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await api.patch(`/projects/${projectId}/tasks/${task._id}`, {
          ...form,
          versionNumber: task.versionNumber,
        });
        toast.success('Task updated');
      } else {
        await api.post(`/projects/${projectId}/tasks`, form);
        toast.success('Task created');
      }
      onSaved();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.error || 'Error';
      // Conflict handling
      if (err.response?.status === 409) {
        toast.error(`Version conflict! Someone else updated this task. Please refresh.`);
      } else {
        toast.error(msg);
      }
    }
  };

  const toggleDep = (id) => {
    setForm(f => ({
      ...f,
      dependencies: f.dependencies.includes(id)
        ? f.dependencies.filter(d => d !== id)
        : [...f.dependencies, id]
    }));
  };

  const otherTasks = tasks.filter(t => !task || t._id !== task._id);

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <h3 style={{ marginBottom: '1rem' }}>{isEdit ? 'Edit Task' : 'New Task'}</h3>
        <form onSubmit={handleSubmit}>
          <input style={styles.input} placeholder="Title" value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })} required />
          <textarea style={{ ...styles.input, height: '70px' }} placeholder="Description"
            value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          <div style={styles.row}>
            <label style={styles.label}>Priority (1-5)
              <input style={{ ...styles.input, width: '60px' }} type="number" min={1} max={5}
                value={form.priority} onChange={e => setForm({ ...form, priority: +e.target.value })} />
            </label>
            <label style={styles.label}>Est. Hours
              <input style={{ ...styles.input, width: '70px' }} type="number" min={0.5} step={0.5}
                value={form.estimatedHours} onChange={e => setForm({ ...form, estimatedHours: +e.target.value })} />
            </label>
            <label style={styles.label}>Max Retries
              <input style={{ ...styles.input, width: '60px' }} type="number" min={0}
                value={form.maxRetries} onChange={e => setForm({ ...form, maxRetries: +e.target.value })} />
            </label>
          </div>
          <input style={styles.input} placeholder="Resource Tag (e.g. gpu, db)"
            value={form.resourceTag} onChange={e => setForm({ ...form, resourceTag: e.target.value })} />

          {isEdit && (
            <select style={styles.input} value={form.status}
              onChange={e => setForm({ ...form, status: e.target.value })}>
              {['Pending', 'Running', 'Completed', 'Failed', 'Blocked'].map(s =>
                <option key={s}>{s}</option>
              )}
            </select>
          )}

          {otherTasks.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontSize: '13px', marginBottom: '0.4rem', color: '#555' }}>Dependencies:</p>
              <div style={styles.depList}>
                {otherTasks.map(t => (
                  <label key={t._id} style={styles.depItem}>
                    <input type="checkbox" checked={form.dependencies.includes(t._id)}
                      onChange={() => toggleDep(t._id)} />
                    <span style={{ marginLeft: '6px', fontSize: '13px' }}>{t.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div style={styles.row}>
            <button style={styles.btn} type="submit">{isEdit ? 'Update' : 'Create'}</button>
            <button style={styles.cancelBtn} type="button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  modal: { background: '#fff', padding: '1.5rem', borderRadius: '10px', width: '480px', maxHeight: '90vh', overflowY: 'auto' },
  input: { width: '100%', padding: '0.6rem', marginBottom: '0.75rem', borderRadius: '6px', border: '1px solid #ddd', fontSize: '14px', boxSizing: 'border-box' },
  row: { display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '0.75rem' },
  label: { fontSize: '13px', color: '#555', display: 'flex', flexDirection: 'column', gap: '4px' },
  btn: { padding: '0.6rem 1.4rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  cancelBtn: { padding: '0.6rem 1.4rem', background: '#eee', color: '#333', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  depList: { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '120px', overflowY: 'auto', border: '1px solid #eee', borderRadius: '6px', padding: '8px' },
  depItem: { display: 'flex', alignItems: 'center', cursor: 'pointer' },
};