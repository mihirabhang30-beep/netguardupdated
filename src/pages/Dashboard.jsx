import { useState, useEffect } from 'react';
import api from '../api';
import { HiCollection, HiExclamation, HiBan, HiShieldExclamation } from 'react-icons/hi';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats').then(res => setStats(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}>
      <div style={{ width: 40, height: 40, border: '4px solid rgba(59,130,246,0.3)', borderTop: '4px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
    </div>
  );
  if (!stats) return <div className="empty-state"><p>Failed to load dashboard</p></div>;

  const statCards = [
    { label: 'Total Threats', value: stats.totalThreats, icon: HiCollection, bg: 'bg-grad-blue' },
    { label: 'Open Threats', value: stats.openThreats, icon: HiShieldExclamation, bg: 'bg-grad-orange' },
    { label: 'Active Alerts', value: stats.totalAlerts, icon: HiExclamation, bg: 'bg-grad-red' },
    { label: 'Blocked IPs', value: stats.blockedIPs, icon: HiBan, bg: 'bg-grad-purple' },
  ];

  const severityData = {
    labels: (stats.severityDist || []).map(s => s.severity?.charAt(0).toUpperCase() + s.severity?.slice(1)),
    datasets: [{
      data: (stats.severityDist || []).map(s => s.count),
      backgroundColor: (stats.severityDist || []).map(s => ({ low: '#6b7280', medium: '#3b82f6', high: '#f59e0b', critical: '#ef4444' })[s.severity]),
      borderWidth: 0, borderRadius: 4
    }]
  };

  const categoryData = {
    labels: (stats.categoryDist || []).map(c => c.name),
    datasets: [{
      label: 'Threats',
      data: (stats.categoryDist || []).map(c => c.count),
      backgroundColor: (stats.categoryDist || []).map(c => c.color + '50'),
      borderColor: (stats.categoryDist || []).map(c => c.color),
      borderWidth: 1.5, borderRadius: 6
    }]
  };

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#94a3b8', font: { size: 10 } } },
      y: { grid: { color: 'rgba(148,163,184,0.08)' }, ticks: { color: '#94a3b8', font: { size: 10 } }, beginAtZero: true }
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Security overview and threat analytics</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="glass-card animate-fade-in" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16, animationDelay: `${i * 0.1}s` }}>
              <div className={`stat-icon-box ${card.bg}`}>
                <Icon size={24} />
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600, marginBottom: 2 }}>{card.label}</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#f1f5f9', lineHeight: 1 }}>{(card.value || 0).toLocaleString()}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: 16, marginBottom: 24 }}>
        <div className="glass-card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 16 }}>Severity Distribution</h3>
          <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {severityData.labels.length > 0 ? (
              <Doughnut data={severityData} options={{
                responsive: true, maintainAspectRatio: false, cutout: '62%',
                plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', font: { size: 11, weight: 500 }, padding: 16, usePointStyle: true, pointStyleWidth: 10 } } }
              }} />
            ) : <p style={{ color: '#64748b', fontSize: '0.85rem' }}>No data yet</p>}
          </div>
        </div>
        <div className="glass-card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#e2e8f0', marginBottom: 16 }}>Threats by Category</h3>
          <div style={{ height: 250 }}>
            {categoryData.labels.length > 0 ? (
              <Bar data={categoryData} options={chartOpts} />
            ) : <p style={{ color: '#64748b', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>No data yet</p>}
          </div>
        </div>
      </div>

      {/* Recent Threats */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
          <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: '#e2e8f0' }}>Recent Threats</h3>
        </div>
        {(stats.recentThreats || []).length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr>
                <th>Title</th>
                <th>Category</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Reported By</th>
                <th>Date</th>
              </tr></thead>
              <tbody>
                {stats.recentThreats.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600, color: '#f1f5f9' }}>{t.title}</td>
                    <td>
                      <span className="badge" style={{ background: t.category_color + '20', color: t.category_color, border: `1px solid ${t.category_color}40` }}>{t.category_name}</span>
                    </td>
                    <td><span className={`badge severity-${t.severity}`}>{t.severity}</span></td>
                    <td><span className={`badge status-${t.status}`}>{t.status}</span></td>
                    <td style={{ color: '#94a3b8' }}>{t.reported_by_name}</td>
                    <td style={{ color: '#64748b', fontSize: '0.78rem' }}>{new Date(t.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>No threats logged yet</p>
            <p style={{ fontSize: '0.85rem' }}>Start by creating a new threat report</p>
          </div>
        )}
      </div>
    </div>
  );
}
