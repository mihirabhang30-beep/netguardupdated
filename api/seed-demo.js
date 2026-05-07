import pool from './db.js';

async function seedDemoData() {
  const conn = await pool.getConnection();
  try {
    console.log('[*] Starting demo data seeding...\n');

    // ─── 1. Create demo users ──────────────────────────────────────
    const bcrypt = await import('bcryptjs');
    const adminHash = await bcrypt.hash('Mihir@123', 10);
    const userHash = await bcrypt.hash('User@123', 10);

    // ── Delete old users and recreate fresh ──
    // Clear FK-dependent data first
    await conn.query('DELETE FROM audit_logs');
    await conn.query('DELETE FROM alerts');
    await conn.query('DELETE FROM blocked_ips');
    await conn.query('DELETE FROM threats');
    await conn.query('DELETE FROM users');
    console.log('[✓] Cleared all existing data for fresh seed\n');

    // Create admin user — mihir
    const [adminResult] = await conn.query(
      'INSERT INTO users (username, email, password_hash, role, last_login) VALUES (?, ?, ?, ?, NOW())',
      ['mihir', 'mihir@scalimo.com', adminHash, 'admin']
    );
    const adminId = adminResult.insertId;
    console.log('[+] Admin created  →  mihir / Mihir@123  (mihir@scalimo.com)');

    // Create analyst user — user
    const [userResult] = await conn.query(
      'INSERT INTO users (username, email, password_hash, role, last_login) VALUES (?, ?, ?, ?, ?)',
      ['user', 'user@scalimo.com', userHash, 'analyst', '2026-05-07 14:22:00']
    );
    const analystId = userResult.insertId;
    console.log('[+] Analyst created →  user / User@123   (user@scalimo.com)');

    // ─── 2. Get category IDs ───────────────────────────────────────
    const [categories] = await conn.query('SELECT id, name FROM categories ORDER BY id');
    const catMap = {};
    categories.forEach(c => { catMap[c.name] = c.id; });
    console.log(`[✓] Found ${categories.length} categories\n`);

    // ─── 4. Insert Threats (15 realistic entries) ──────────────────
    const threats = [
      {
        title: 'SQL Injection on Login API',
        description: 'Detected multiple SQL injection payloads targeting /api/auth/login endpoint. Attack attempts include UNION-based and Boolean-based blind injection techniques.',
        category: 'Data Breach', severity: 'critical', status: 'investigating',
        source_ip: '185.220.101.34', target_ip: '10.0.1.5', reported_by: adminId,
        created: '2026-05-06 08:15:00'
      },
      {
        title: 'DDoS Attack on Web Server',
        description: 'Volumetric DDoS attack detected with traffic exceeding 15 Gbps. HTTP flood targeting port 443. Origin traced to botnet cluster in Eastern Europe.',
        category: 'DDoS Attack', severity: 'critical', status: 'mitigated',
        source_ip: '203.0.113.0', target_ip: '10.0.0.1', reported_by: adminId,
        created: '2026-05-05 03:22:00'
      },
      {
        title: 'Ransomware Detected on Workstation WS-042',
        description: 'WannaCry variant detected on workstation WS-042 in the Finance department. File encryption process was halted by endpoint protection.',
        category: 'Malware', severity: 'critical', status: 'open',
        source_ip: '192.168.5.42', target_ip: '192.168.5.42', reported_by: analystId,
        created: '2026-05-07 11:45:00'
      },
      {
        title: 'Phishing Email Campaign Targeting HR',
        description: 'Coordinated phishing campaign detected. 47 emails with malicious attachments sent to HR department from spoofed @company-hr.com domain.',
        category: 'Phishing', severity: 'high', status: 'investigating',
        source_ip: '91.198.174.12', target_ip: '10.0.2.0', reported_by: analystId,
        created: '2026-05-07 09:30:00'
      },
      {
        title: 'Brute Force SSH Attack on Server',
        description: 'Over 12,000 failed SSH login attempts detected on production server SRV-DB01 in the last 2 hours. Originating from multiple IPs in China.',
        category: 'Brute Force', severity: 'high', status: 'mitigated',
        source_ip: '116.31.116.42', target_ip: '10.0.0.50', reported_by: adminId,
        created: '2026-05-06 16:00:00'
      },
      {
        title: 'Unauthorized Port Scan from Internal Host',
        description: 'Full TCP port scan (65535 ports) detected from internal workstation targeting the DMZ network segment. Scanning all hosts in 172.16.0.0/24 subnet.',
        category: 'Port Scan', severity: 'high', status: 'open',
        source_ip: '192.168.3.101', target_ip: '172.16.0.0', reported_by: analystId,
        created: '2026-05-07 15:10:00'
      },
      {
        title: 'Suspicious Data Exfiltration via DNS',
        description: 'DNS tunneling activity detected. Large volumes of encoded data being sent via DNS TXT queries to external domain suspicious-dns.xyz.',
        category: 'Data Breach', severity: 'high', status: 'investigating',
        source_ip: '192.168.1.88', target_ip: '8.8.8.8', reported_by: adminId,
        created: '2026-05-06 22:30:00'
      },
      {
        title: 'Employee Accessing Restricted Files After Hours',
        description: 'User account jsmith accessed 23 classified documents from the R&D shared drive between 11 PM and 3 AM. This is outside normal working hours and authorization scope.',
        category: 'Insider Threat', severity: 'high', status: 'open',
        source_ip: '192.168.2.15', target_ip: '10.0.5.10', reported_by: adminId,
        created: '2026-05-07 03:15:00'
      },
      {
        title: 'Trojan Backdoor on Mail Server',
        description: 'Backdoor trojan identified on mail server MX-01. Reverse shell connection established to C2 server. Process running as hidden service.',
        category: 'Malware', severity: 'critical', status: 'investigating',
        source_ip: '45.33.32.156', target_ip: '10.0.0.25', reported_by: analystId,
        created: '2026-05-07 07:50:00'
      },
      {
        title: 'SYN Flood on API Gateway',
        description: 'SYN flood attack targeting the API gateway on port 8443. Approximately 500,000 SYN packets per second from spoofed source addresses.',
        category: 'DDoS Attack', severity: 'medium', status: 'closed',
        source_ip: '198.51.100.0', target_ip: '10.0.0.2', reported_by: adminId,
        created: '2026-05-04 12:00:00'
      },
      {
        title: 'WordPress Plugin Vulnerability Exploit',
        description: 'Exploitation attempt on outdated WordPress plugin (CVE-2026-1234). Attacker attempted remote code execution via file upload vulnerability.',
        category: 'Other', severity: 'medium', status: 'mitigated',
        source_ip: '177.54.150.200', target_ip: '10.0.1.20', reported_by: analystId,
        created: '2026-05-06 10:20:00'
      },
      {
        title: 'Credential Stuffing on Customer Portal',
        description: 'Automated credential stuffing attack detected on customer login portal. 8,500 unique username/password combinations tested in 30 minutes.',
        category: 'Brute Force', severity: 'medium', status: 'closed',
        source_ip: '162.247.74.27', target_ip: '10.0.1.15', reported_by: adminId,
        created: '2026-05-03 18:45:00'
      },
      {
        title: 'Spear Phishing Against CEO',
        description: 'Targeted spear phishing email received by CEO with malicious PDF attachment. Email spoofed from board member address.',
        category: 'Phishing', severity: 'medium', status: 'closed',
        source_ip: '185.100.87.202', target_ip: '10.0.2.1', reported_by: analystId,
        created: '2026-05-05 09:00:00'
      },
      {
        title: 'Nmap Scan from External IP',
        description: 'External reconnaissance scan detected. Nmap service version detection scan targeting public-facing web servers.',
        category: 'Port Scan', severity: 'low', status: 'closed',
        source_ip: '45.77.65.211', target_ip: '203.0.113.10', reported_by: analystId,
        created: '2026-05-04 20:10:00'
      },
      {
        title: 'Suspicious VPN Connection from Unknown Country',
        description: 'VPN connection established from North Korea IP range. User account appears legitimate but geo-location is anomalous.',
        category: 'Insider Threat', severity: 'low', status: 'investigating',
        source_ip: '175.45.176.0', target_ip: '10.0.0.100', reported_by: adminId,
        created: '2026-05-07 13:30:00'
      },
    ];

    const threatIds = [];
    for (const t of threats) {
      const catId = catMap[t.category] || catMap['Other'];
      const [result] = await conn.query(
        `INSERT INTO threats (title, description, category_id, severity, status, source_ip, target_ip, reported_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.title, t.description, catId, t.severity, t.status, t.source_ip, t.target_ip, t.reported_by, t.created, t.created]
      );
      threatIds.push(result.insertId);
    }
    console.log(`[+] Inserted ${threats.length} threats`);

    // ─── 5. Insert Alerts (12 entries) ─────────────────────────────
    const alerts = [
      { threat_idx: 0, type: 'SQL Injection Detected', msg: 'WAF triggered: SQL injection payload detected in POST /api/auth/login — UNION SELECT attempted.', severity: 'critical', ip: '185.220.101.34', resolved: false },
      { threat_idx: 1, type: 'DDoS Traffic Spike', msg: 'Network traffic exceeded 15 Gbps threshold. Automated DDoS mitigation activated on edge firewall.', severity: 'critical', ip: '203.0.113.0', resolved: true },
      { threat_idx: 2, type: 'Ransomware Activity', msg: 'Endpoint Detection: WannaCry variant encrypting files on workstation WS-042. Process quarantined.', severity: 'critical', ip: '192.168.5.42', resolved: false },
      { threat_idx: 3, type: 'Phishing Campaign Alert', msg: '47 phishing emails detected with malicious .docx attachments. All emails quarantined by mail filter.', severity: 'high', ip: '91.198.174.12', resolved: false },
      { threat_idx: 4, type: 'SSH Brute Force Alert', msg: '12,847 failed SSH login attempts from 116.31.116.42. IP has been automatically blocked by fail2ban.', severity: 'high', ip: '116.31.116.42', resolved: true },
      { threat_idx: 6, type: 'DNS Tunneling Detected', msg: 'Anomalous DNS query volume: 4,200 TXT queries in 10 minutes to suspicious-dns.xyz. Potential data exfiltration.', severity: 'high', ip: '192.168.1.88', resolved: false },
      { threat_idx: 8, type: 'C2 Communication Detected', msg: 'Outbound connection to known C2 server (45.33.32.156:4444) from mail server MX-01. Reverse shell suspected.', severity: 'critical', ip: '10.0.0.25', resolved: false },
      { threat_idx: 5, type: 'Internal Port Scan', msg: 'Full TCP port scan detected from 192.168.3.101 targeting DMZ (172.16.0.0/24). 65535 ports scanned.', severity: 'high', ip: '192.168.3.101', resolved: false },
      { threat_idx: 9, type: 'SYN Flood Mitigated', msg: 'SYN flood attack on API gateway mitigated. Rate limiting applied. Traffic normalized.', severity: 'medium', ip: '198.51.100.0', resolved: true },
      { threat_idx: 11, type: 'Credential Stuffing', msg: '8,500 login attempts from rotating IPs detected on customer portal. CAPTCHA enforcement activated.', severity: 'medium', ip: '162.247.74.27', resolved: true },
      { threat_idx: null, type: 'Firewall Rule Violation', msg: 'Unauthorized outbound connection attempt on port 6667 (IRC) from internal host 192.168.4.55.', severity: 'medium', ip: '192.168.4.55', resolved: false },
      { threat_idx: null, type: 'Certificate Expiry Warning', msg: 'SSL certificate for api.netguard.local expires in 7 days. Renewal required to prevent service interruption.', severity: 'low', ip: null, resolved: false },
    ];

    for (let i = 0; i < alerts.length; i++) {
      const a = alerts[i];
      const tid = a.threat_idx !== null ? threatIds[a.threat_idx] : null;
      const created = new Date('2026-05-04T00:00:00');
      created.setHours(created.getHours() + i * 7 + Math.floor(Math.random() * 5));
      await conn.query(
        `INSERT INTO alerts (threat_id, alert_type, message, severity, source_ip, resolved, resolved_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [tid, a.type, a.msg, a.severity, a.ip, a.resolved, a.resolved ? adminId : null, created.toISOString().slice(0, 19).replace('T', ' ')]
      );
    }
    console.log(`[+] Inserted ${alerts.length} alerts`);

    // ─── 6. Insert Blocked IPs (6 entries) ─────────────────────────
    const blockedIPs = [
      { ip: '185.220.101.34', reason: 'SQL injection attacks on login API endpoint', active: true, date: '2026-05-06 08:30:00' },
      { ip: '203.0.113.0', reason: 'Source of DDoS volumetric attack (15 Gbps)', active: true, date: '2026-05-05 03:45:00' },
      { ip: '116.31.116.42', reason: 'SSH brute force — 12,847 failed attempts', active: true, date: '2026-05-06 16:15:00' },
      { ip: '91.198.174.12', reason: 'Phishing campaign origin — spoofed HR domain', active: true, date: '2026-05-07 10:00:00' },
      { ip: '162.247.74.27', reason: 'Credential stuffing attack on customer portal', active: false, date: '2026-05-03 19:00:00' },
      { ip: '45.33.32.156', reason: 'Known C2 server — backdoor trojan communication', active: true, date: '2026-05-07 08:00:00' },
    ];

    for (const b of blockedIPs) {
      await conn.query(
        `INSERT INTO blocked_ips (ip_address, reason, blocked_by, is_active, blocked_at, unblocked_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [b.ip, b.reason, adminId, b.active, b.date, b.active ? null : '2026-05-05 12:00:00']
      );
    }
    console.log(`[+] Inserted ${blockedIPs.length} blocked IPs`);

    // ─── 7. Insert Audit Logs (25+ entries) ────────────────────────
    const auditLogs = [
      { user: adminId, action: 'USER_LOGIN', details: 'Admin mihir logged in successfully', ip: '192.168.1.10', time: '2026-05-04 08:00:00' },
      { user: analystId, action: 'USER_LOGIN', details: 'Analyst user logged in', ip: '192.168.1.25', time: '2026-05-04 09:15:00' },
      { user: adminId, action: 'CREATE_THREAT', details: 'Created threat: DDoS Attack on Web Server', ip: '192.168.1.10', time: '2026-05-05 03:25:00' },
      { user: adminId, action: 'BLOCK_IP', details: 'Blocked IP 203.0.113.0 — DDoS source', ip: '192.168.1.10', time: '2026-05-05 03:45:00' },
      { user: adminId, action: 'UPDATE_THREAT', details: 'Updated threat status: DDoS Attack → mitigated', ip: '192.168.1.10', time: '2026-05-05 06:00:00' },
      { user: adminId, action: 'RESOLVE_ALERT', details: 'Resolved alert: DDoS Traffic Spike', ip: '192.168.1.10', time: '2026-05-05 06:05:00' },
      { user: analystId, action: 'USER_LOGIN', details: 'Analyst user logged in', ip: '192.168.1.25', time: '2026-05-05 09:00:00' },
      { user: analystId, action: 'CREATE_THREAT', details: 'Created threat: Spear Phishing Against CEO', ip: '192.168.1.25', time: '2026-05-05 09:05:00' },
      { user: adminId, action: 'UPDATE_THREAT', details: 'Updated threat status: Spear Phishing → closed', ip: '192.168.1.10', time: '2026-05-05 17:00:00' },
      { user: adminId, action: 'CREATE_THREAT', details: 'Created threat: SQL Injection on Login API', ip: '192.168.1.10', time: '2026-05-06 08:20:00' },
      { user: adminId, action: 'BLOCK_IP', details: 'Blocked IP 185.220.101.34 — SQL injection source', ip: '192.168.1.10', time: '2026-05-06 08:30:00' },
      { user: adminId, action: 'CREATE_THREAT', details: 'Created threat: Brute Force SSH Attack', ip: '192.168.1.10', time: '2026-05-06 16:05:00' },
      { user: adminId, action: 'BLOCK_IP', details: 'Blocked IP 116.31.116.42 — SSH brute force', ip: '192.168.1.10', time: '2026-05-06 16:15:00' },
      { user: adminId, action: 'RESOLVE_ALERT', details: 'Resolved alert: SSH Brute Force Alert', ip: '192.168.1.10', time: '2026-05-06 17:00:00' },
      { user: adminId, action: 'UPDATE_THREAT', details: 'Updated threat status: Brute Force SSH → mitigated', ip: '192.168.1.10', time: '2026-05-06 17:05:00' },
      { user: adminId, action: 'CREATE_THREAT', details: 'Created threat: Suspicious Data Exfiltration via DNS', ip: '192.168.1.10', time: '2026-05-06 22:35:00' },
      { user: adminId, action: 'USER_LOGIN', details: 'Admin mihir logged in successfully', ip: '192.168.1.10', time: '2026-05-07 07:30:00' },
      { user: analystId, action: 'CREATE_THREAT', details: 'Created threat: Trojan Backdoor on Mail Server', ip: '192.168.1.25', time: '2026-05-07 07:55:00' },
      { user: adminId, action: 'BLOCK_IP', details: 'Blocked IP 45.33.32.156 — C2 server', ip: '192.168.1.10', time: '2026-05-07 08:00:00' },
      { user: analystId, action: 'CREATE_THREAT', details: 'Created threat: Phishing Email Campaign Targeting HR', ip: '192.168.1.25', time: '2026-05-07 09:35:00' },
      { user: adminId, action: 'BLOCK_IP', details: 'Blocked IP 91.198.174.12 — Phishing origin', ip: '192.168.1.10', time: '2026-05-07 10:00:00' },
      { user: analystId, action: 'CREATE_THREAT', details: 'Created threat: Ransomware Detected on Workstation', ip: '192.168.1.25', time: '2026-05-07 11:50:00' },
      { user: adminId, action: 'CREATE_THREAT', details: 'Created threat: Suspicious VPN Connection', ip: '192.168.1.10', time: '2026-05-07 13:35:00' },
      { user: analystId, action: 'USER_LOGIN', details: 'Analyst user logged in', ip: '192.168.1.25', time: '2026-05-07 14:22:00' },
      { user: analystId, action: 'CREATE_THREAT', details: 'Created threat: Unauthorized Port Scan from Internal Host', ip: '192.168.1.25', time: '2026-05-07 15:15:00' },
      { user: adminId, action: 'CHANGE_ROLE', details: 'Changed role for user to analyst', ip: '192.168.1.10', time: '2026-05-07 16:00:00' },
      { user: adminId, action: 'UNBLOCK_IP', details: 'Unblocked IP 162.247.74.27 — threat resolved', ip: '192.168.1.10', time: '2026-05-05 12:00:00' },
    ];

    for (const log of auditLogs) {
      await conn.query(
        'INSERT INTO audit_logs (user_id, action, details, ip_address, created_at) VALUES (?, ?, ?, ?, ?)',
        [log.user, log.action, log.details, log.ip, log.time]
      );
    }
    console.log(`[+] Inserted ${auditLogs.length} audit logs`);

    console.log('\n══════════════════════════════════════════════');
    console.log('  ✅ Demo data seeded successfully!');
    console.log('──────────────────────────────────────────────');
    console.log('  Users:');
    console.log('    Admin   →  mihir / Mihir@123   (mihir@scalimo.com)');
    console.log('    Analyst →  user  / User@123    (user@scalimo.com)');
    console.log('──────────────────────────────────────────────');
    console.log(`  Threats:    ${threats.length}`);
    console.log(`  Alerts:     ${alerts.length}`);
    console.log(`  Blocked IPs: ${blockedIPs.length}`);
    console.log(`  Audit Logs: ${auditLogs.length}`);
    console.log('══════════════════════════════════════════════\n');

  } catch (err) {
    console.error('[!] Seed error:', err.message);
    console.error(err);
  } finally {
    conn.release();
    process.exit(0);
  }
}

seedDemoData();
