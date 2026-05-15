import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';

export default function JoinProject() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('Joining project...');

  useEffect(() => {
    const token = params.get('token');
    if (!token) { setStatus('Invalid invite link.'); return; }

    api.post('/projects/join', { token })
      .then(res => {
        toast.success('Joined project!');
        navigate(`/projects/${res.data.projectId}`);
      })
      .catch(err => {
        setStatus(err.response?.data?.error || 'Failed to join');
        toast.error(status);
      });
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontSize: '18px', color: '#333' }}>{status}</p>
    </div>
  );
}