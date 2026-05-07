import { useState, useEffect } from 'react';
import api from '../api';
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi';
import toast from 'react-hot-toast';

const actionColor = (action) => {
  if (action.includes('DELETE')) return { bg: 'rgba(239,68,68,0.12)', color: '#f87171', border: 'rgba(239,68,68,0.25)' };
  if (action.includes('CREATE')||action.includes('REGISTER')) return { bg: 'rgba(16,185,129,0.12)', color: '#34d399', border: 'rgba(16,185,129,0.25)' };
  if (action.includes('UPDATE')||action.includes('CHANGE')||action.includes('RESOLVE')) return { bg: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: 'rgba(59,130,246,0.25)' };
  if (action.includes('BLOCK')||action.includes('UNBLOCK')) return { bg: 'rgba(249,115,22,0.12)', color: '#fb923c', border: 'rgba(249,115,22,0.25)' };
  if (action.includes('LOGIN')) return { bg: 'rgba(6,182,212,0.12)', color: '#22d3ee', border: 'rgba(6,182,212,0.25)' };
  return { bg: 'rgba(107,114,128,0.12)', color: '#94a3b8', border: 'rgba(107,114,128,0.25)' };
};

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actions, setActions] = useState([]);
  const [filterAction, setFilterAction] = useState('');
  const [loading, setLoading] = useState(true);

  const fetch_ = async () => {
    try {
      const params = { page };
      if (filterAction) params.action = filterAction;
      const res = await api.get('/admin/audit-logs', { params });
      setLogs(res.data.logs); setTotalPages(res.data.totalPages); setActions(res.data.actions);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetch_(); }, [page, filterAction]);

  return (
    <div>
      <div className="page-header"><h1>Audit Logs</h1><p>Complete action history</p></div>
      <div className="glass-card" style={{ padding: 16, marginBottom: 16 }}>
        <select value={filterAction} onChange={e => { setFilterAction(e.target.value); setPage(1); }} style={{ minWidth: 200 }}>
          <option value="">All Actions</option>
          {actions.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:'60px 0' }}>
            <div style={{ width:32,height:32,border:'4px solid rgba(59,130,246,0.3)',borderTop:'4px solid #3b82f6',borderRadius:'50%',animation:'spin 1s linear infinite' }}/>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state"><p>No audit logs found</p></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>Action</th><th>User</th><th>Details</th><th>IP Address</th><th>Time</th></tr></thead>
              <tbody>
                {logs.map(l => { const ac = actionColor(l.action); return (
                  <tr key={l.id}>
                    <td><span className="badge" style={{ background: ac.bg, color: ac.color, border: `1px solid ${ac.border}` }}>{l.action}</span></td>
                    <td style={{ color: '#e2e8f0', fontWeight: 600 }}>{l.username}</td>
                    <td style={{ color: '#94a3b8', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.details || '—'}</td>
                    <td style={{ fontFamily: 'monospace', color: '#22d3ee', fontSize: '0.78rem' }}>{l.ip_address || '—'}</td>
                    <td style={{ color: '#64748b', fontSize: '0.78rem' }}>{new Date(l.created_at).toLocaleString()}</td>
                  </tr>
                );})}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px',borderTop:'1px solid rgba(148,163,184,0.1)' }}>
            <span style={{ fontSize:'0.85rem',color:'#64748b' }}>Page {page} of {totalPages}</span>
            <div style={{ display:'flex',gap:4 }}>
              <button disabled={page<=1} onClick={()=>setPage(p=>p-1)} style={{ padding:8,borderRadius:8,background:'transparent',border:'none',color:'#94a3b8',cursor:'pointer',opacity:page<=1?0.3:1 }}><HiChevronLeft/></button>
              <button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)} style={{ padding:8,borderRadius:8,background:'transparent',border:'none',color:'#94a3b8',cursor:'pointer',opacity:page>=totalPages?0.3:1 }}><HiChevronRight/></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
