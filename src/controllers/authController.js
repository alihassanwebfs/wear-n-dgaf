import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import pool from '../config/db.js';

export async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const [rows] = await pool.execute(
    'SELECT id,name,email,password_hash FROM admins WHERE email = ? LIMIT 1',
    [String(email).toLowerCase().trim()]
  );

  const admin = rows[0];

  if (!admin || !(await bcrypt.compare(String(password), admin.password_hash))) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }

  const token = jwt.sign(
    { id: admin.id, email: admin.email, name: admin.name, role: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  res.json({
    token,
    admin: { id: admin.id, name: admin.name, email: admin.email }
  });
}

export async function me(req, res) {
  res.json({
    admin: {
      id: req.admin.id,
      name: req.admin.name,
      email: req.admin.email
    }
  });
}

export async function forgotPassword(req, res) {
  const { email, recoveryPin, newPassword } = req.body || {};

  if (!email || !recoveryPin || !newPassword) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  if (String(newPassword).length < 12) {
    return res.status(400).json({ message: 'New password must be at least 12 characters.' });
  }

  const savedPin = process.env.ADMIN_RECOVERY_PIN;

  if (!savedPin) {
    return res.status(500).json({ message: 'Recovery PIN is not configured.' });
  }

  const provided = Buffer.from(String(recoveryPin));
  const expected = Buffer.from(String(savedPin));

  const pinMatches =
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected);

  if (!pinMatches) {
    return res.status(400).json({ message: 'Email or recovery PIN is incorrect.' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  const [result] = await pool.execute(
    'UPDATE admins SET password_hash = ? WHERE email = ?',
    [await bcrypt.hash(String(newPassword), 12), normalizedEmail]
  );

  if (!result.affectedRows) {
    return res.status(400).json({ message: 'Email or recovery PIN is incorrect.' });
  }

  res.json({ message: 'Password reset successfully. You can now log in.' });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  if (String(newPassword).length < 12) {
    return res.status(400).json({ message: 'New password must be at least 12 characters.' });
  }

  const [rows] = await pool.execute(
    'SELECT password_hash FROM admins WHERE id = ? LIMIT 1',
    [req.admin.id]
  );

  const admin = rows[0];

  if (!admin || !(await bcrypt.compare(String(currentPassword), admin.password_hash))) {
    return res.status(401).json({ message: 'Current password is incorrect.' });
  }

  const hash = await bcrypt.hash(String(newPassword), 12);

  await pool.execute(
    'UPDATE admins SET password_hash = ? WHERE id = ?',
    [hash, req.admin.id]
  );

  res.json({ message: 'Password changed successfully.' });
}