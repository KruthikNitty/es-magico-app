import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import useProjectStore from '../store/projectStore';
import useWebSocket from '../hooks/useWebSocket';
import Navbar from '../components/Navbar';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import ExecutionPanel from '../components/ExecutionPanel';
import SimulationPanel from '../components/SimulationPanel';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function ProjectPage() {
  const { id } = useParams();
  const { currentProject, tasks, fetchProject, fetchTasks, loading } = useProjectStore();
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [inviteLink, setInviteLink] = useState('');

  useWebSocket(id);

  useEffect(() => {
    fetchProject(id);
    fetchTasks(id);
  }, [id]);

  const handleDelete = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/projects/${id}/tasks/${taskId}`);
      toast.success('Deleted');
      fetchTasks(id);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const generateInvite = async () => {
    try {
      const res = await api.post(`/projects/${id}/invite`);
      setInviteLink(res.data.inviteLink);
      toast.success('Invite link generated (valid 30 min)');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed');
    }
  };

  const copyInvite = () => {
    navigator.clipboard.writeText(inviteLink);
    toast.success('Copied!');
  };

  if (loading && !currentProject) return <div style={styles.loading}>Loading...</div>;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Navbar />
      <div style={styles.container}>

        {/* Project Header */}
        <div style={styles.projectHeader}>
          <div>
            <h2 style={{ margin: 0 }}>{currentProject?.name}</h2>
            <p style={styles.sub}>{currentProject?.description}</p>
          </div>
          <div style={styles.headerActions}>
            <button style={styles.inviteBtn} onClick={generateInvite}>
              🔗 Invite
            </button>
            <button style={styles.addBtn} onClick={() => { setEditTask(null); setShowModal(true); }}>
              + Add Task
            </button>
          </div>
        </div>

        {inviteLink && (
          <div style={styles.inviteBar}>
            <span style={{ fontSize: '13px', flex: 1, wordBreak: 'break-all' }}>{inviteLink}</span>
            <button style={styles.copyBtn} onClick={copyInvite}>Copy</button>
          </div>
        )}

        <div style={styles.layout}>
          {/* Tasks Column */}
          <div style={styles.tasksCol}>
            <h4 style={{ marginBottom: '1rem' }}>Tasks ({tasks.length})</h4>
            {tasks.length === 0 && <p style={{ color: '#999' }}>No tasks yet.</p>}
            {tasks.map(task => (
              <TaskCard key={task._id} task={task}
                onEdit={(t) => { setEditTask(t); setShowModal(true); }}
                onDelete={handleDelete}
              />
            ))}
          </div>

          {/* Panels Column */}
          <div style={styles.panelsCol}>
            <ExecutionPanel projectId={id} />
            <div style={{ marginTop: '1rem' }}>
              <SimulationPanel projectId={id} tasks={tasks} />
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <TaskModal
          projectId={id}
          task={editTask}
          tasks={tasks}
          onClose={() => setShowModal(false)}
          onSaved={() => fetchTasks(id)}
        />
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: '1100px', margin: '0 auto', padding: '2rem' },
  loading: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' },
  projectHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' },
  sub: { color: '#666', fontSize: '14px', margin: '4px 0 0' },
  headerActions: { display: 'flex', gap: '0.75rem' },
  inviteBtn: { padding: '0.5rem 1rem', background: '#fff', border: '1px solid #4f46e5', color: '#4f46e5', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  addBtn: { padding: '0.5rem 1rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  inviteBar: { display: 'flex', alignItems: 'center', gap: '1rem', background: '#eef2ff', padding: '0.75rem 1rem', borderRadius: '6px', marginBottom: '1.5rem' },
  copyBtn: { padding: '0.3rem 0.8rem', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' },
  layout: { display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem' },
  tasksCol: { minWidth: 0 },
  panelsCol: { minWidth: 0 },
};