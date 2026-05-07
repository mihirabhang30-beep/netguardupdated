import { Router } from 'express';
import pool from './db.js';
import { authMiddleware, adminOnly } from './middleware.js';

const router = Router();

// GET /api/blocked
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.*, u.username as blocked_by_name
      FROM blocked_ips b
      LEFT JOIN users u ON b.blocked_by = u.id
      ORDER BY b.blocked_at DESC
    `);
    const active = rows.filter(r => r.is_active).length;
    res.json({ blocked: rows, activeCount: active });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/blocked — block IP
router.post('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { ip_address, reason } = req.body;
    if (!ip_address) return res.status(400).json({ error: 'IP address is required' });

    const [existing] = await pool.query('SELECT id FROM blocked_ips WHERE ip_address = ? AND is_active = TRUE', [ip_address]);
    if (existing.length > 0) return res.status(409).json({ error: 'IP is already blocked' });

    await pool.query(
      'INSERT INTO blocked_ips (ip_address, reason, blocked_by) VALUES (?, ?, ?)',
      [ip_address, reason || 'Manually blocked', req.user.id]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'BLOCK_IP', `Blocked IP: ${ip_address}`]
    );

    res.status(201).json({ message: 'IP blocked' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/blocked/:id/unblock
router.put('/:id/unblock', authMiddleware, adminOnly, async (req, res) => {
  try {
    await pool.query('UPDATE blocked_ips SET is_active = FALSE, unblocked_at = NOW() WHERE id = ?', [req.params.id]);

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'UNBLOCK_IP', `Unblocked IP #${req.params.id}`]
    );

    res.json({ message: 'IP unblocked' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
