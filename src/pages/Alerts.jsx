import { useState, useEffect } from 'react';
import api from '../api';
import { HiCheck, HiTrash, HiChevronLeft, HiChevronRight, HiPlus, HiX } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [unresolved, setUnresolved] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterResolved, setFilterResolved] = useState('false');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ alert_type: '', message: '', severity: 'medium', source_ip: '' });
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const params = { page, severity: filterSeverity, resolved: filterResolved };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const res = await api.get('/alerts', { params });
      setAlerts(res.data.alerts);
      setUnresolved(res.data.unresolved);
      setTotalPages(res.data.totalPages);
    } catch { toast.error('Failed to load alerts'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAlerts(); }, [page, filterSeverity, filterResolved]);

  const resolve = async (id) => {
    try { await api.put(`/alerts/${id}/resolve`); toast.success('Alert resolved'); fetchAlerts(); }
    catch { toast.error('Failed to resolve'); }
  };
  const remove = async (id) => {
    if (!confirm('Delete this alert?')) return;
    try { await api.delete(`/alerts/${id}`); toast.success('Alert deleted'); fetchAlerts(); }
    catch { toast.error('Delete failed'); }
  };
  const handleCreate = async (e) => {
    e.preventDefault();
    try { await api.post('/alerts', form); toast.success('Alert created'); setShowModal(false); setForm({ alert_type: '', message: '', severity: 'medium', source_ip: '' }); fetchAlerts(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const severityIcon = (s) => s === 'critical' ? '🔴' : s === 'high' ? '🟠' : s === 'medium' ? '🔵' : '⚪';

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1>Alert Management</h1>
          <p>{unresolved} unresolved alerts</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-glow" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', fontSize: '0.85rem', borderRadius: 10 }}>
          <HiPlus /> New Alert
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <select value={filterSeverity} onChange={e => { setFilterSeverity(e.target.value); setPage(1); }} style={{ minWidth: 160 }}>
            <option value="">All Severities</option>
            <option value="low">Low</option><option value="medium">Medium</option>
            <option value="high">High</option><option value="critical">Critical</option>
          </select>
          <select value={filterResolved} onChange={e => { setFilterResolved(e.target.value); setPage(1); }} style={{ minWidth: 160 }}>
            <option value="">All</option>
            <option value="false">Unresolved</option>
            <option value="true">Resolved</option>
          </select>
        </div>
      </div>

      {/* Alert Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div style={{ width: 32, height: 32, border: '4px solid rgba(59,130,246,0.3)', borderTop: '4px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : alerts.length === 0 ? (
          <div className="glass-card empty-state"><p>No alerts found</p><p>Create a new alert to get started</p></div>
        ) : alerts.map(a => (
          <div key={a.id} className="glass-card animate-fade-in" style={{ padding: 18, display: 'flex', alignItems: 'flex-start', gap: 14, opacity: a.resolved ? 0.55 : 1 }}>
            <div className={`stat-icon-box severity-${a.severity}`} style={{ width: 44, height: 44, fontSize: '1.2rem', flexShrink: 0 }}>
              {severityIcon(a.severity)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f1f5f9' }}>{a.alert_type}</span>
                <span className={`badge severity-${a.severity}`}>{a.severity}</span>
                {a.resolved && <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.3)' }}>Resolved</span>}
              </div>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: 6 }}>{a.message}</p>
              <div style={{ display: 'flex', gap: 16, fontSize: '0.75rem', color: '#64748b' }}>
                {a.source_ip && <span>IP: <code style={{ color: '#22d3ee' }}>{a.source_ip}</code></span>}
                {a.threat_title && <span>Threat: {a.threat_title}</span>}
                <span>{new Date(a.created_at).toLocaleString()}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              {!a.resolved && <button onClick={() => resolve(a.id)} style={{ padding: 8, borderRadius: 8, background: 'transparent', border: 'none', color: '#34d399', cursor: 'pointer' }} title="Resolve"><HiCheck size={18} /></button>}
              <button onClick={() => remove(a.id)} style={{ padding: 8, borderRadius: 8, background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer' }} title="Delete"><HiTrash size={18} /></button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 }}>
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: 8, borderRadius: 8, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', opacity: page <= 1 ? 0.3 : 1 }}><HiChevronLeft /></button>
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ padding: 8, borderRadius: 8, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', opacity: page >= totalPages ? 0.3 : 1 }}><HiChevronRight /></button>
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f1f5f9' }}>New Alert</h2>
              <button onClick={() => setShowModal(false)} style={{ padding: 4, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><HiX size={20} /></button>
            </div>
            <form onSubmit={handleCreate}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Alert Type *</label>
                <input value={form.alert_type} onChange={e => setForm({...form, alert_type: e.target.value})} placeholder="e.g. Port Scan Detection" required />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Message *</label>
                <textarea value={form.message} onChange={e => setForm({...form, message: e.target.value})} rows={3} style={{ resize: 'none' }} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Severity</label>
                  <select value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>
                    <option value="low">Low</option><option value="medium">Medium</option>
                    <option value="high">High</option><option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Source IP</label>
                  <input value={form.source_ip} onChange={e => setForm({...form, source_ip: e.target.value})} placeholder="Optional" style={{ fontFamily: 'monospace' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: 12, fontSize: '0.85rem', borderRadius: 10, border: '1px solid var(--color-border-light)', background: 'transparent', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" className="btn-glow" style={{ flex: 1, padding: 12, fontSize: '0.85rem', borderRadius: 10 }}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
