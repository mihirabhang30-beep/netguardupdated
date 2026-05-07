import pool from './db.js';

async function initDatabase() {
  const conn = await pool.getConnection();
  try {
    console.log('[*] Connected to MySQL. Creating tables...');

    // 1. users
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(80) NOT NULL UNIQUE,
        email VARCHAR(120) NOT NULL UNIQUE,
        password_hash VARCHAR(256) NOT NULL,
        role ENUM('admin','analyst') NOT NULL DEFAULT 'analyst',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME NULL
      )
    `);

    // 2. categories
    await conn.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description VARCHAR(500) NULL,
        color VARCHAR(7) NOT NULL DEFAULT '#3b82f6',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. threats
    await conn.query(`
      CREATE TABLE IF NOT EXISTS threats (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        description TEXT NULL,
        category_id INT NOT NULL,
        severity ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
        status ENUM('open','investigating','mitigated','closed') NOT NULL DEFAULT 'open',
        source_ip VARCHAR(45) NULL,
        target_ip VARCHAR(45) NULL,
        reported_by INT NOT NULL,
        assigned_to INT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES categories(id),
        FOREIGN KEY (reported_by) REFERENCES users(id),
        FOREIGN KEY (assigned_to) REFERENCES users(id)
      )
    `);

    // 4. alerts
    await conn.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        threat_id INT NULL,
        alert_type VARCHAR(100) NOT NULL,
        message VARCHAR(500) NOT NULL,
        severity ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
        source_ip VARCHAR(45) NULL,
        resolved BOOLEAN NOT NULL DEFAULT FALSE,
        resolved_by INT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (threat_id) REFERENCES threats(id) ON DELETE SET NULL,
        FOREIGN KEY (resolved_by) REFERENCES users(id)
      )
    `);

    // 5. blocked_ips
    await conn.query(`
      CREATE TABLE IF NOT EXISTS blocked_ips (
        id INT AUTO_INCREMENT PRIMARY KEY,
        ip_address VARCHAR(45) NOT NULL,
        reason VARCHAR(300) NOT NULL,
        blocked_by INT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        blocked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        unblocked_at DATETIME NULL,
        FOREIGN KEY (blocked_by) REFERENCES users(id)
      )
    `);

    // 6. audit_logs
    await conn.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        action VARCHAR(100) NOT NULL,
        details VARCHAR(500) NULL,
        ip_address VARCHAR(45) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    console.log('[+] All 6 tables created successfully!');

    // Seed default categories
    const [cats] = await conn.query('SELECT COUNT(*) as c FROM categories');
    if (cats[0].c === 0) {
      await conn.query(`
        INSERT INTO categories (name, description, color) VALUES
        ('DDoS Attack', 'Distributed Denial of Service attacks', '#ef4444'),
        ('Malware', 'Malicious software detected', '#f59e0b'),
        ('Phishing', 'Social engineering and phishing attempts', '#8b5cf6'),
        ('Port Scan', 'Unauthorized port scanning activity', '#3b82f6'),
        ('Brute Force', 'Password brute force attempts', '#ec4899'),
        ('Data Breach', 'Unauthorized data access or exfiltration', '#dc2626'),
        ('Insider Threat', 'Suspicious internal user activity', '#f97316'),
        ('Other', 'Other security incidents', '#6b7280')
      `);
      console.log('[+] Default categories seeded.');
    }

    // Seed admin user (password: Mihir@123)
    const [users] = await conn.query('SELECT COUNT(*) as c FROM users');
    if (users[0].c === 0) {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('Mihir@123', 10);
      await conn.query(
        'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
        ['mihir', 'mihir@scalimo.com', hash, 'admin']
      );
      console.log('[+] Admin user created (mihir / Mihir@123)');
    }

    console.log('[+] Database initialization complete!');
  } catch (err) {
    console.error('[!] Init error:', err.message);
  } finally {
    conn.release();
  }
}

initDatabase().then(() => process.exit(0));
