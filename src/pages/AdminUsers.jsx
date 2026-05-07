import { useState, useEffect } from 'react';
import api from '../api';
import { HiTrash, HiSwitchHorizontal } from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch_ = async () => {
    try { const res = await api.get('/admin/users'); setUsers(res.data); }
    catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetch_(); }, []);

  const toggleRole = async (id) => {
    try { await api.put(`/admin/users/${id}/role`); toast.success('Role updated'); fetch_(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };
  const deleteUser = async (id, name) => {
    if (!confirm(`Delete user "${name}"?`)) return;
    try { await api.delete(`/admin/users/${id}`); toast.success('User deleted'); fetch_(); }
    catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  return (
    <div>
      <div className="page-header"><h1>User Management</h1><p>{users.length} registered users</p></div>
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display:'flex',justifyContent:'center',padding:'60px 0' }}>
            <div style={{ width:32,height:32,border:'4px solid rgba(59,130,246,0.3)',borderTop:'4px solid #3b82f6',borderRadius:'50%',animation:'spin 1s linear infinite' }}/>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Last Login</th><th style={{textAlign:'center'}}>Actions</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                        <div style={{ width:34,height:34,borderRadius:'50%',background:'linear-gradient(135deg,#3b82f6,#06b6d4)',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:'0.8rem',fontWeight:700,flexShrink:0 }}>{u.username[0].toUpperCase()}</div>
                        <span style={{ fontWeight:600,color:'#f1f5f9' }}>{u.username}</span>
                      </div>
                    </td>
                    <td style={{color:'#94a3b8'}}>{u.email}</td>
                    <td><span className="badge" style={u.role==='admin'?{background:'rgba(59,130,246,0.15)',color:'#60a5fa',border:'1px solid rgba(59,130,246,0.3)'}:{background:'rgba(107,114,128,0.15)',color:'#94a3b8',border:'1px solid rgba(107,114,128,0.3)'}}>{u.role}</span></td>
                    <td style={{color:'#64748b',fontSize:'0.78rem'}}>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td style={{color:'#64748b',fontSize:'0.78rem'}}>{u.last_login?new Date(u.last_login).toLocaleString():'Never'}</td>
                    <td><div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:4}}>
                      <button onClick={()=>toggleRole(u.id)} style={{padding:6,borderRadius:8,background:'transparent',border:'none',color:'#60a5fa',cursor:'pointer'}} title="Toggle role"><HiSwitchHorizontal size={16}/></button>
                      <button onClick={()=>deleteUser(u.id,u.username)} style={{padding:6,borderRadius:8,background:'transparent',border:'none',color:'#f87171',cursor:'pointer'}} title="Delete"><HiTrash size={16}/></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
