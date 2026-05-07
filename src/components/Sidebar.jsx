import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiShieldCheck, HiViewGrid, HiExclamation, HiBan, HiUsers, HiClipboardList, HiLogout, HiCollection } from 'react-icons/hi';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const links = [
    { label: 'MAIN', type: 'section' },
    { to: '/', icon: HiViewGrid, label: 'Dashboard' },
    { to: '/threats', icon: HiCollection, label: 'Threats' },
    { to: '/alerts', icon: HiExclamation, label: 'Alerts' },
    { label: 'SECURITY', type: 'section' },
    { to: '/blocked', icon: HiBan, label: 'Blocked IPs' },
  ];

  if (user?.role === 'admin') {
    links.push(
      { label: 'ADMIN', type: 'section' },
      { to: '/admin/users', icon: HiUsers, label: 'Users' },
      { to: '/admin/audit-logs', icon: HiClipboardList, label: 'Audit Logs' }
    );
  }

  const sidebarStyle = {
    position: 'fixed', left: 0, top: 0, bottom: 0, width: 260,
    background: '#070c19', borderRight: '1px solid rgba(148,163,184,0.12)',
    display: 'flex', flexDirection: 'column', zIndex: 1000
  };

  return (
    <nav style={sidebarStyle}>
      {/* Logo */}
      <div style={{ padding: '20px 20px', borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <HiShieldCheck style={{ fontSize: '1.8rem', color: '#3b82f6' }} />
          <span style={{ fontSize: '1.25rem', fontWeight: 800, background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>NetGuard</span>
        </div>
        <p style={{ fontSize: '0.68rem', color: '#4b5563', marginTop: 4, letterSpacing: '0.04em' }}>Threat Intelligence Dashboard</p>
      </div>

      {/* Nav Links */}
      <ul style={{ flex: 1, overflowY: 'auto', padding: '12px 10px', listStyle: 'none' }}>
        {links.map((item, i) => {
          if (item.type === 'section') {
            return <li key={i} style={{ padding: '16px 12px 6px', fontSize: '0.63rem', fontWeight: 700, color: '#4b5563', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{item.label}</li>;
          }
          const Icon = item.icon;
          return (
            <li key={i} style={{ marginBottom: 2 }}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                style={({ isActive }) => ({
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
                  borderRadius: 10, fontSize: '0.85rem', fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#fff' : '#94a3b8', textDecoration: 'none',
                  transition: 'all 0.15s ease',
                  background: isActive ? 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(6,182,212,0.08))' : 'transparent',
                  borderLeft: isActive ? '3px solid #3b82f6' : '3px solid transparent'
                })}
              >
                <Icon style={{ fontSize: '1.1rem', flexShrink: 0 }} />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>

      {/* User Footer */}
      <div style={{ padding: '16px', borderTop: '1px solid rgba(148,163,184,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, #3b82f6, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.85rem' }}>
            {user?.username?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e2e8f0' }}>{user?.username}</div>
            <div style={{ fontSize: '0.6rem', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', color: user?.role === 'admin' ? '#60a5fa' : '#64748b' }}>{user?.role}</div>
          </div>
        </div>
        <button onClick={handleLogout} style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          padding: '9px', fontSize: '0.82rem', color: '#f87171', background: 'transparent',
          border: '1px solid rgba(248,113,113,0.25)', borderRadius: 10, cursor: 'pointer',
          transition: 'all 0.2s'
        }}>
          <HiLogout /> Logout
        </button>
      </div>
    </nav>
  );
}
