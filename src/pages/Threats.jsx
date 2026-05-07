import { useState, useEffect } from 'react';
import api from '../api';
import { HiPlus, HiSearch, HiDownload, HiPencil, HiTrash, HiChevronLeft, HiChevronRight, HiX } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function Threats() {
  const [threats, setThreats] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ severity: '', status: '', category_id: '', search: '' });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', category_id: '', severity: 'medium', status: 'open', source_ip: '', target_ip: '' });
  const [loading, setLoading] = useState(true);

  const fetchThreats = async () => {
    try {
      const params = { page, ...filters };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const res = await api.get('/threats', { params });
      setThreats(res.data.threats);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch { toast.error('Failed to fetch threats'); }
    finally { setLoading(false); }
  };

  const fetchCategories = async () => {
    try { const res = await api.get('/admin/categories'); setCategories(res.data); } catch {}
  };

  useEffect(() => { fetchCategories(); }, []);
  useEffect(() => { fetchThreats(); }, [page, filters]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', description: '', category_id: categories[0]?.id || '', severity: 'medium', status: 'open', source_ip: '', target_ip: '' });
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({ title: t.title, description: t.description || '', category_id: t.category_id, severity: t.severity, status: t.status, source_ip: t.source_ip || '', target_ip: t.target_ip || '' });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/threats/${editing.id}`, form); toast.success('Threat updated'); }
      else { await api.post('/threats', form); toast.success('Threat created'); }
      setShowModal(false);
      fetchThreats();
    } catch (err) { toast.error(err.response?.data?.error || 'Error'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this threat?')) return;
    try { await api.delete(`/threats/${id}`); toast.success('Threat deleted'); fetchThreats(); }
    catch { toast.error('Delete failed'); }
  };

  const exportCSV = () => {
    const token = localStorage.getItem('token');
    const url = `${import.meta.env.VITE_API_URL || ''}/api/threats/export/csv`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob()).then(blob => {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'threats_export.csv'; a.click();
      });
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1>Threat Management</h1>
          <p>{total} total threats</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', fontSize: '0.85rem', background: 'var(--color-bg-surface)', border: '1px solid var(--color-border-light)', borderRadius: 10, color: '#cbd5e1', cursor: 'pointer', transition: 'all 0.2s' }}>
            <HiDownload /> Export CSV
          </button>
          <button onClick={openCreate} className="btn-glow" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', fontSize: '0.85rem', borderRadius: 10 }}>
            <HiPlus /> New Threat
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <HiSearch style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748b', zIndex: 1 }} />
            <input value={filters.search} onChange={e => { setFilters({...filters, search: e.target.value}); setPage(1); }}
              placeholder="Search threats..." style={{ paddingLeft: 40 }} />
          </div>
          <select value={filters.severity} onChange={e => { setFilters({...filters, severity: e.target.value}); setPage(1); }}>
            <option value="">All Severities</option>
            <option value="low">Low</option><option value="medium">Medium</option>
            <option value="high">High</option><option value="critical">Critical</option>
          </select>
          <select value={filters.status} onChange={e => { setFilters({...filters, status: e.target.value}); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="open">Open</option><option value="investigating">Investigating</option>
            <option value="mitigated">Mitigated</option><option value="closed">Closed</option>
          </select>
          <select value={filters.category_id} onChange={e => { setFilters({...filters, category_id: e.target.value}); setPage(1); }}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div style={{ width: 32, height: 32, border: '4px solid rgba(59,130,246,0.3)', borderTop: '4px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
          </div>
        ) : threats.length === 0 ? (
          <div className="empty-state"><p>No threats found</p><p>Create your first security threat report</p></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr>
                <th>Title</th><th>Category</th><th>Severity</th><th>Status</th><th>Source IP</th><th>Reported By</th><th>Date</th><th style={{ textAlign: 'center' }}>Actions</th>
              </tr></thead>
              <tbody>
                {threats.map(t => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: '#f1f5f9' }}>{t.title}</div>
                      {t.description && <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description}</div>}
                    </td>
                    <td><span className="badge" style={{ background: t.category_color + '20', color: t.category_color, border: `1px solid ${t.category_color}40` }}>{t.category_name}</span></td>
                    <td><span className={`badge severity-${t.severity}`}>{t.severity}</span></td>
                    <td><span className={`badge status-${t.status}`}>{t.status}</span></td>
                    <td style={{ fontFamily: 'monospace', color: '#22d3ee', fontSize: '0.8rem' }}>{t.source_ip || '—'}</td>
                    <td style={{ color: '#94a3b8' }}>{t.reported_by_name}</td>
                    <td style={{ color: '#64748b', fontSize: '0.78rem' }}>{new Date(t.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                        <button onClick={() => openEdit(t)} style={{ padding: 6, borderRadius: 8, background: 'transparent', border: 'none', color: '#60a5fa', cursor: 'pointer', transition: 'all 0.15s' }} title="Edit"><HiPencil size={16} /></button>
                        <button onClick={() => handleDelete(t.id)} style={{ padding: 6, borderRadius: 8, background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', transition: 'all 0.15s' }} title="Delete"><HiTrash size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid rgba(148,163,184,0.1)' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Page {page} of {totalPages}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: 8, borderRadius: 8, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', opacity: page <= 1 ? 0.3 : 1 }}><HiChevronLeft /></button>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ padding: 8, borderRadius: 8, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', opacity: page >= totalPages ? 0.3 : 1 }}><HiChevronRight /></button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-card animate-fade-in">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f1f5f9' }}>{editing ? 'Edit Threat' : 'New Threat'}</h2>
              <button onClick={() => setShowModal(false)} style={{ padding: 4, background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}><HiX size={20} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Title *</label>
                <input value={form.title} onChange={update('title')} placeholder="e.g. SQL Injection Attempt" required />
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Description</label>
                <textarea value={form.description} onChange={update('description')} rows={3} style={{ resize: 'none' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Category *</label>
                  <select value={form.category_id} onChange={update('category_id')} required>
                    <option value="">Select...</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Severity</label>
                  <select value={form.severity} onChange={update('severity')}>
                    <option value="low">Low</option><option value="medium">Medium</option>
                    <option value="high">High</option><option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              {editing && (
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Status</label>
                  <select value={form.status} onChange={update('status')}>
                    <option value="open">Open</option><option value="investigating">Investigating</option>
                    <option value="mitigated">Mitigated</option><option value="closed">Closed</option>
                  </select>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Source IP</label>
                  <input value={form.source_ip} onChange={update('source_ip')} placeholder="192.168.1.100" style={{ fontFamily: 'monospace' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Target IP</label>
                  <input value={form.target_ip} onChange={update('target_ip')} placeholder="10.0.0.1" style={{ fontFamily: 'monospace' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: 12, fontSize: '0.85rem', borderRadius: 10, border: '1px solid var(--color-border-light)', background: 'transparent', color: '#94a3b8', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" className="btn-glow" style={{ flex: 1, padding: 12, fontSize: '0.85rem', borderRadius: 10 }}>{editing ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
