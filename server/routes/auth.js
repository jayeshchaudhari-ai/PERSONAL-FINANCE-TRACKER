const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('node:fs');
const path = require('node:path');
const db = require('../db');
const authMiddleware = require('../utils/authMiddleware');

const router = express.Router();
const dataDir = process.env.PFT_DATA_DIR || path.join(__dirname, '..', 'data');
const avatarsDir = path.join(dataDir, 'uploads', 'avatars');

const getUserById = (id) => db.prepare(`
  SELECT id, username, email, role, avatar
  FROM users
  WHERE id = ?
`).get(id);

const toPublicUser = (user) => ({
  id: user.id,
  _id: user.id,
  username: user.username,
  email: user.email,
  role: user.role,
  avatar: user.avatar
});

router.post('/register', async (req, res) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;

    if (!username || !email || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({
        success: false,
        msg: 'Please provide all required fields'
      });
    }

    const existingUser = db.prepare(`
      SELECT id FROM users
      WHERE lower(email) = lower(?) OR lower(username) = lower(?)
    `).get(email, username);

    if (existingUser) {
      return res.status(400).json({
        success: false,
        msg: 'User with this email or username already exists'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash)
      VALUES (?, ?, ?)
    `).run(username, email, passwordHash);

    const user = getUserById(result.lastInsertRowid);
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      success: true,
      token,
      user: toPublicUser(user),
      msg: 'User registered successfully'
    });
  } catch (error) {
    console.error('Registration error:', error.message);
    return res.status(500).json({
      success: false,
      msg: 'Server error during registration'
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;

    if (!email || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({
        success: false,
        msg: 'Please provide both email and password'
      });
    }

    const user = db.prepare(`
      SELECT id, username, email, password_hash, role, avatar
      FROM users
      WHERE lower(email) = lower(?)
    `).get(email);

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid email or password'
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      success: true,
      token,
      user: toPublicUser(user),
      msg: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({
      success: false,
      msg: 'Server error during login'
    });
  }
});

router.get('/me', authMiddleware, (req, res) => {
  const user = getUserById(req.user.id);
  if (!user) return res.status(404).json({ msg: 'User not found' });
  return res.json(toPublicUser(user));
});

router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const currentUser = getUserById(req.user.id);
    if (!currentUser) return res.status(404).json({ msg: 'User not found' });

    const username = typeof req.body.username === 'string' ? req.body.username.trim() : undefined;
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : undefined;

    if (email || username) {
      const conflict = db.prepare(`
        SELECT id FROM users
        WHERE id != ?
          AND (
            (? IS NOT NULL AND lower(email) = lower(?))
            OR (? IS NOT NULL AND lower(username) = lower(?))
          )
      `).get(
        req.user.id,
        email || null, email || null,
        username || null, username || null
      );

      if (conflict) {
        return res.status(400).json({
          msg: email ? 'Email or username already in use' : 'Username already in use'
        });
      }
    }

    const updates = [];
    const values = [];
    if (username !== undefined) {
      if (!username) return res.status(400).json({ msg: 'Username cannot be empty' });
      updates.push('username = ?');
      values.push(username);
    }
    if (email !== undefined) {
      if (!email) return res.status(400).json({ msg: 'Email cannot be empty' });
      updates.push('email = ?');
      values.push(email);
    }
    if (typeof req.body.password === 'string' && req.body.password.length > 0) {
      updates.push('password_hash = ?');
      values.push(await bcrypt.hash(req.body.password, 10));
    }

    if (req.file) {
      fs.mkdirSync(avatarsDir, { recursive: true });
      if (currentUser.avatar) {
        const oldAvatar = path.join(avatarsDir, path.basename(currentUser.avatar));
        if (fs.existsSync(oldAvatar)) fs.unlinkSync(oldAvatar);
      }
      updates.push('avatar = ?');
      values.push(`/uploads/avatars/${req.file.filename}`);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(req.user.id);
      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const updatedUser = getUserById(req.user.id);
    return res.json({
      success: true,
      user: toPublicUser(updatedUser),
      msg: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Profile update error:', error.message);
    return res.status(500).json({
      success: false,
      msg: 'Server error during profile update'
    });
  }
});

module.exports = router;
