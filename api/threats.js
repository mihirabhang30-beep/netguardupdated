import { Router } from 'express';
import pool from './db.js';
import { authMiddleware } from './middleware.js';

const router = Router();

// GET /api/threats — list with filters, search, pagination (JOIN)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10;
    const offset = (page - 1) * limit;
    const { severity, status, category_id, search } = req.query;

    let where = 'WHERE 1=1';
    const params = [];

    if (severity) { where += ' AND t.severity = ?'; params.push(severity); }
    if (status) { where += ' AND t.status = ?'; params.push(status); }
    if (category_id) { where += ' AND t.category_id = ?'; params.push(category_id); }
    if (search) { where += ' AND (t.title LIKE ? OR t.source_ip LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM threats t ${where}`, params
    );

    const [rows] = await pool.query(`
      SELECT t.*, c.name as category_name, c.color as category_color,
             u1.username as reported_by_name, u2.username as assigned_to_name
      FROM threats t
      JOIN categories c ON t.category_id = c.id
      JOIN users u1 ON t.reported_by = u1.id
      LEFT JOIN users u2 ON t.assigned_to = u2.id
      ${where}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    res.json({ threats: rows, total, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error('List threats error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/threats — create (INSERT)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, description, category_id, severity, source_ip, target_ip } = req.body;
    if (!title || !category_id) {
      return res.status(400).json({ error: 'Title and category are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO threats (title, description, category_id, severity, source_ip, target_ip, reported_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, description || null, category_id, severity || 'medium', source_ip || null, target_ip || null, req.user.id]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'CREATE_THREAT', `Created threat: ${title}`]
    );

    res.status(201).json({ id: result.insertId, message: 'Threat created' });
  } catch (err) {
    console.error('Create threat error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/threats/:id — update (UPDATE)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { title, description, category_id, severity, status, source_ip, target_ip, assigned_to } = req.body;

    await pool.query(
      `UPDATE threats SET title=?, description=?, category_id=?, severity=?, status=?, 
       source_ip=?, target_ip=?, assigned_to=? WHERE id=?`,
      [title, description, category_id, severity, status, source_ip, target_ip, assigned_to || null, req.params.id]
    );

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'UPDATE_THREAT', `Updated threat #${req.params.id}`]
    );

    res.json({ message: 'Threat updated' });
  } catch (err) {
    console.error('Update threat error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/threats/:id — delete (DELETE)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    // Delete related alerts first
    await pool.query('DELETE FROM alerts WHERE threat_id = ?', [req.params.id]);
    await pool.query('DELETE FROM threats WHERE id = ?', [req.params.id]);

    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)',
      [req.user.id, 'DELETE_THREAT', `Deleted threat #${req.params.id}`]
    );

    res.json({ message: 'Threat deleted' });
  } catch (err) {
    console.error('Delete threat error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/threats/export/csv — CSV export
router.get('/export/csv', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT t.title, t.severity, t.status, t.source_ip, t.target_ip, t.created_at,
             c.name as category, u.username as reported_by
      FROM threats t
      JOIN categories c ON t.category_id = c.id
      JOIN users u ON t.reported_by = u.id
      ORDER BY t.created_at DESC
    `);

    let csv = 'Title,Category,Severity,Status,Source IP,Target IP,Reported By,Date\n';
    rows.forEach(r => {
      csv += `"${r.title}","${r.category}","${r.severity}","${r.status}","${r.source_ip || ''}","${r.target_ip || ''}","${r.reported_by}","${r.created_at}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=threats_export.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
