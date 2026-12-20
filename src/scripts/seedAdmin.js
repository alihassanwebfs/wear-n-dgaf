import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';

const name=process.env.ADMIN_NAME || 'WEAR N DGAF Admin';
const email=(process.env.ADMIN_EMAIL || 'admin@wearndgaf.com').toLowerCase().trim();
const password=process.env.ADMIN_PASSWORD || '';
if (password.length < 12) {
  console.error('Set ADMIN_PASSWORD in backend/.env to a unique password of at least 12 characters.');
  process.exit(1);
}
try {
  const hash=await bcrypt.hash(password,12);
  await pool.execute(
    `INSERT INTO admins (name,email,password_hash) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash)`,
    [name,email,hash]
  );
  console.log(`Admin ready: ${email}`);
} catch(e) { console.error(e.message); process.exitCode=1; }
finally { await pool.end(); }
