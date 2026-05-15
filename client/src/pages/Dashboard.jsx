import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useProjectStore from '../store/projectStore';
import useAuthStore from '../store/authStore';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { projects, fetchProjects, loading } = useProjectStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  useEffect(() => { fetchProjects(); }, []);

  const createProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', form);
      toast.success('Project created!');
      setShowForm(false);
      setForm({ name: '', description: '' });
      fetchProjects();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Navbar />
      <div style={styles.container}>
        <div style={styles.header}>
          <h2>My Projects</h2>
          <button style={styles.btn} onClick={() => setShowForm(!showForm)}>
            + New Project
          </button>
        </div>

        {showForm && (
          <form onSubmit={createProject} style={styles.form}>
            <input style={styles.input} placeholder="Project name"
              value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            <input style={styles.input} placeholder="Description (optional)"
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <button style={styles.btn} type="submit">Create</button>
          </form>
        )}

        {loading ? <p>Loading...</p> : (
          <div style={styles.grid}>
            {projects.map(p => (
              <div key={p._id} style={styles.card} onClick={() => navigate(`/projects/${p._id}`)}>
                <h3 style={{ marginBottom: '0.5rem' }}>{p.name}</h3>
                <p style={{ color: '#666', fontSize: '14px' }}>{p.description || 'No description'}</p>
                <p style={{ fontSize: '12px', color: '#999', marginTop: '0.5rem' }}>
                  {p.members?.length} member(s) · Owner: {p.owner?.name}
                </p>
              </div>
            ))}
            {projects.length === 0 && (
              <p style={{ color: '#999' }}>No projects yet. Create one or join via invite link.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: '960px', margin: '0 auto', padding: '2rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' },
  card: { background: '#fff', padding: '1.5rem', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', transition: 'box-shadow 0.2s' },
  form: { background: '#fff', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  input: { padding: '0.6rem', borderRadius: '6px', border: '1px solid #ddd', fontSize: '14px', flex: 1 },
  btn: { padding: '0.6rem 1.2rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
};