import { Router } from 'express';
import pool from './db.js';
import { authMiddleware, adminOnly } from './middleware.js';

const router = Router();

// GET /api/admin/users
router.get('/users', authMiddleware, adminOnly, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, username, email, role, created_at, last_login FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/admin/users/:id/role — toggle role (UPDATE)
router.put('/users/:id/role', authMiddleware, adminOnly, async (req, res) => {
  try {
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'Cannot change your own role' });
    }
    const [rows] = await pool.query('SELECT role FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });

    const newRole = rows[0].role === 'admin' ? 'analyst' : 'admin';
    await pool.query('UPDATE users SET role = ? WHERE id = ?', [newRole, req.params.id]);

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'CHANGE_ROLE', `Changed user #${req.params.id} role to ${newRole}`]
    );

    res.json({ message: `Role changed to ${newRole}` });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete yourself' });
    }

    await pool.query('DELETE FROM audit_logs WHERE user_id = ?', [req.params.id]);
    await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'DELETE_USER', `Deleted user #${req.params.id}`]
    );

    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', authMiddleware, adminOnly, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    const { action, user_id } = req.query;

    let where = 'WHERE 1=1';
    const params = [];
    if (action) { where += ' AND a.action = ?'; params.push(action); }
    if (user_id) { where += ' AND a.user_id = ?'; params.push(user_id); }

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM audit_logs a ${where}`, params);

    const [rows] = await pool.query(`
      SELECT a.*, u.username 
      FROM audit_logs a
      JOIN users u ON a.user_id = u.id
      ${where}
      ORDER BY a.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    // Unique actions for filter
    const [actions] = await pool.query('SELECT DISTINCT action FROM audit_logs ORDER BY action');

    res.json({ logs: rows, total, page, totalPages: Math.ceil(total / limit), actions: actions.map(a => a.action) });
  } catch (err) {
    console.error('Audit logs error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/admin/categories
router.get('/categories', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
