import { Router } from 'express';
import pool from './db.js';
import { authMiddleware } from './middleware.js';

const router = Router();

// GET /api/dashboard/stats
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const [[{ totalThreats }]] = await pool.query('SELECT COUNT(*) as totalThreats FROM threats');
    const [[{ openThreats }]] = await pool.query("SELECT COUNT(*) as openThreats FROM threats WHERE status IN ('open','investigating')");
    const [[{ totalAlerts }]] = await pool.query('SELECT COUNT(*) as totalAlerts FROM alerts WHERE resolved = FALSE');
    const [[{ blockedIPs }]] = await pool.query('SELECT COUNT(*) as blockedIPs FROM blocked_ips WHERE is_active = TRUE');
    const [[{ totalUsers }]] = await pool.query('SELECT COUNT(*) as totalUsers FROM users');

    // Severity distribution
    const [severityDist] = await pool.query(
      'SELECT severity, COUNT(*) as count FROM threats GROUP BY severity'
    );

    // Category distribution (JOIN)
    const [categoryDist] = await pool.query(`
      SELECT c.name, c.color, COUNT(t.id) as count 
      FROM categories c 
      LEFT JOIN threats t ON t.category_id = c.id 
      GROUP BY c.id, c.name, c.color
      HAVING count > 0
      ORDER BY count DESC
    `);

    // Recent threats (JOIN)
    const [recentThreats] = await pool.query(`
      SELECT t.id, t.title, t.severity, t.status, t.created_at,
             c.name as category_name, c.color as category_color,
             u.username as reported_by_name
      FROM threats t
      JOIN categories c ON t.category_id = c.id
      JOIN users u ON t.reported_by = u.id
      ORDER BY t.created_at DESC LIMIT 5
    `);

    // Monthly trend (last 6 months)
    const [monthlyTrend] = await pool.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as count
      FROM threats
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY month ORDER BY month
    `);

    res.json({
      totalThreats, openThreats, totalAlerts, blockedIPs, totalUsers,
      severityDist, categoryDist, recentThreats, monthlyTrend
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
