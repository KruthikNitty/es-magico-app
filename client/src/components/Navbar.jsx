import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <nav style={styles.nav}>
      <span style={styles.logo} onClick={() => navigate('/')}>⚡ ES Magico</span>
      <div style={styles.right}>
        <span style={styles.name}>{user?.name || 'User'}</span>
        <button style={styles.btn} onClick={() => { logout(); navigate('/login'); }}>
          Logout
        </button>
      </div>
    </nav>
  );
}

const styles = {
  nav: { background: '#1a1a2e', padding: '0.9rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  logo: { color: '#fff', fontWeight: 700, fontSize: '18px', cursor: 'pointer' },
  right: { display: 'flex', alignItems: 'center', gap: '1rem' },
  name: { color: '#aaa', fontSize: '14px' },
  btn: { padding: '0.4rem 1rem', background: 'transparent', color: '#fff', border: '1px solid #555', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' },
};