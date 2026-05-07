import { useState, useEffect } from 'react';
import api from '../api';
import { HiPlus, HiX, HiLockOpen } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function BlockedIPs() {
  const [blocked, setBlocked] = useState([]);
  const [activeCount, setActiveCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ip_address: '', reason: '' });
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetch_ = async () => {
    try { const res = await api.get('/blocked'); setBlocked(res.data.blocked); setActiveCount(res.data.activeCount); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetch_(); }, []);

  const handleBlock = async (e) => {
    e.preventDefault();
    try { await api.post('/blocked', form); toast.success('IP blocked'); setShowModal(false); setForm({ ip_address: '', reason: '' }); fetch_(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };
  const handleUnblock = async (id) => {
    if (!confirm('Unblock this IP?')) return;
    try { await api.put(`/blocked/${id}/unblock`); toast.success('IP unblocked'); fetch_(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1>IP Block Management</h1>
          <p>{activeCount} actively blocked IPs</p>
        </div>
        {user?.role === 'admin' && (
          <button onClick={() => setShowModal(true)} className="btn-glow" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', fontSize: '0.85rem', borderRadius: 10 }}>
            <HiPlus /> Block IP
          </button>
        )}
      </div>

      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div style={{ width: 32, height: 32, border: '4px solid rgba(59,130,246,0.3)', borderTop: '4px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : blocked.length === 0 ? (
          <div className="empty-state"><p>No blocked IPs</p><p>Block suspicious IPs to protect your network</p></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr>
                <th>IP Address</th><th>Reason</th><th>Status</th><th>Blocked By</th><th>Date</th>
                {user?.role === 'admin' && <th style={{ textAlign: 'center' }}>Actions</th>}
              </tr></thead>
              <tbody>
                {blocked.map(b => (
                  <tr key={b.id} style={{ opacity: !b.is_active ? 0.5 : 1 }}>
                    <td style={{ fontFamily: 'monospace', color: '#22d3ee', fontWeight: 600 }}>{b.ip_address}</td>
                    <td style={{ color: '#94a3b8' }}>{b.reason}</td>
                    <td>
                      <span className="badge" style={b.is_active ? { background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.3)' } : { background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.3)' }}>
                        {b.is_active ? 'Blocked' : 'Unblocked'}
                      </span>
                    </td>
                    <td style={{ color: '#94a3b8' }}>{b.blocked_by_name || 'System'}</td>
                    <td style={{ color: '#64748b', fontSize: '0.78rem' }}>{new Date(b.blocked_at).toLocaleString()}</td>
                    {user?.role === 'admin' && (
                      <td style={{ textAlign: 'center' }}>
                        {b.is_active && <button onClick={() => handleUnblock(b.id)} style={{ padding: 6, borderRadius: 8, background: 'transparent', border: 'none', color: '#34d399', cursor: 'pointer' }} title="Unblock"><HiLockOpen size={16} /></button>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f1f5f9' }}>Block IP Address</h2>
              <button onClick={() => setShowModal(false)} style={{ padding: 4, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><HiX size={20} /></button>
            </div>
            <form onSubmit={handleBlock}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>IP Address *</label>
                <input value={form.ip_address} onChange={e => setForm({...form, ip_address: e.target.value})} placeholder="e.g. 203.0.113.50" style={{ fontFamily: 'monospace' }} required />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Reason</label>
                <textarea value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} rows={3} style={{ resize: 'none' }} placeholder="Why is this IP being blocked?" />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: 12, fontSize: '0.85rem', borderRadius: 10, border: '1px solid var(--color-border-light)', background: 'transparent', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: 12, fontSize: '0.85rem', borderRadius: 10, background: '#ef4444', color: '#fff', fontWeight: 600, border: 'none', cursor: 'pointer' }}>Block IP</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
