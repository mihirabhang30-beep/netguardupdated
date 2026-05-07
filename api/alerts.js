import { Router } from 'express';
import pool from './db.js';
import { authMiddleware } from './middleware.js';

const router = Router();

// GET /api/alerts
router.get('/', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const { severity, resolved } = req.query;

    let where = 'WHERE 1=1';
    const params = [];
    if (severity) { where += ' AND a.severity = ?'; params.push(severity); }
    if (resolved === 'true') { where += ' AND a.resolved = TRUE'; }
    if (resolved === 'false') { where += ' AND a.resolved = FALSE'; }

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM alerts a ${where}`, params);

    // JOIN alerts with threats and users
    const [rows] = await pool.query(`
      SELECT a.*, t.title as threat_title, u.username as resolved_by_name
      FROM alerts a
      LEFT JOIN threats t ON a.threat_id = t.id
      LEFT JOIN users u ON a.resolved_by = u.id
      ${where}
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    const [[{ unresolved }]] = await pool.query('SELECT COUNT(*) as unresolved FROM alerts WHERE resolved = FALSE');

    res.json({ alerts: rows, total, unresolved, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('List alerts error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/alerts — create alert
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { threat_id, alert_type, message, severity, source_ip } = req.body;
    if (!alert_type || !message) {
      return res.status(400).json({ error: 'Alert type and message are required' });
    }

    const [result] = await pool.query(
      'INSERT INTO alerts (threat_id, alert_type, message, severity, source_ip) VALUES (?, ?, ?, ?, ?)',
      [threat_id || null, alert_type, message, severity || 'medium', source_ip || null]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'CREATE_ALERT', `Created alert: ${alert_type}`]
    );

    res.status(201).json({ id: result.insertId, message: 'Alert created' });
  } catch (err) {
    console.error('Create alert error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/alerts/:id/resolve — resolve alert (UPDATE)
router.put('/:id/resolve', authMiddleware, async (req, res) => {
  try {
    await pool.query('UPDATE alerts SET resolved = TRUE, resolved_by = ? WHERE id = ?', [req.user.id, req.params.id]);

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'RESOLVE_ALERT', `Resolved alert #${req.params.id}`]
    );

    res.json({ message: 'Alert resolved' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/alerts/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM alerts WHERE id = ?', [req.params.id]);

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'DELETE_ALERT', `Deleted alert #${req.params.id}`]
    );

    res.json({ message: 'Alert deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
