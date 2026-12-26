const express = require('express');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const toGoal = (row) => ({
  id: row.id,
  _id: row.id,
  user: row.user_id,
  title: row.title,
  description: row.description,
  targetAmount: row.target_amount_cents / 100,
  currentAmount: row.current_amount_cents / 100,
  targetDate: row.target_date,
  createdAt: row.created_at
});

const toCents = (amount) => {
  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount < 0) return null;
  return Math.round(parsedAmount * 100);
};

router.get('/', authMiddleware, (req, res) => {
  try {
    const goals = db.prepare(`
      SELECT * FROM goals
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `).all(req.user.id);
    return res.json(goals.map(toGoal));
  } catch (error) {
    console.error('List goals error:', error.message);
    return res.status(500).json({ msg: 'Unable to load goals' });
  }
});

router.post('/', authMiddleware, (req, res) => {
  const {
    title,
    targetAmount,
    currentAmount = 0,
    targetDate = null,
    description = ''
  } = req.body;
  const targetCents = toCents(targetAmount);
  const currentCents = toCents(currentAmount);

  if (typeof title !== 'string' || !title.trim() ||
      targetCents === null || currentCents === null) {
    return res.status(400).json({ msg: 'Provide a valid title and amounts' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO goals
        (user_id, title, description, target_amount_cents, current_amount_cents, target_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      title.trim(),
      typeof description === 'string' ? description : '',
      targetCents,
      currentCents,
      targetDate || null
    );
    const goal = db.prepare(
      'SELECT * FROM goals WHERE id = ? AND user_id = ?'
    ).get(result.lastInsertRowid, req.user.id);
    return res.status(201).json(toGoal(goal));
  } catch (error) {
    console.error('Create goal error:', error.message);
    return res.status(500).json({ msg: 'Unable to save goal' });
  }
});

router.put('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ msg: 'Goal not found' });
  }

  const updates = [];
  const values = [];
  const { title, description, targetAmount, currentAmount, targetDate } = req.body;

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ msg: 'Invalid title' });
    }
    updates.push('title = ?');
    values.push(title.trim());
  }
  if (description !== undefined) {
    updates.push('description = ?');
    values.push(typeof description === 'string' ? description : '');
  }
  if (targetAmount !== undefined) {
    const amountCents = toCents(targetAmount);
    if (amountCents === null) return res.status(400).json({ msg: 'Invalid target amount' });
    updates.push('target_amount_cents = ?');
    values.push(amountCents);
  }
  if (currentAmount !== undefined) {
    const amountCents = toCents(currentAmount);
    if (amountCents === null) return res.status(400).json({ msg: 'Invalid current amount' });
    updates.push('current_amount_cents = ?');
    values.push(amountCents);
  }
  if (targetDate !== undefined) {
    updates.push('target_date = ?');
    values.push(targetDate || null);
  }

  try {
    if (updates.length > 0) {
      values.push(id, req.user.id);
      const result = db.prepare(`
        UPDATE goals SET ${updates.join(', ')}
        WHERE id = ? AND user_id = ?
      `).run(...values);
      if (result.changes === 0) return res.status(404).json({ msg: 'Goal not found' });
    }

    const goal = db.prepare(
      'SELECT * FROM goals WHERE id = ? AND user_id = ?'
    ).get(id, req.user.id);
    if (!goal) return res.status(404).json({ msg: 'Goal not found' });
    return res.json(toGoal(goal));
  } catch (error) {
    console.error('Update goal error:', error.message);
    return res.status(500).json({ msg: 'Unable to update goal' });
  }
});

router.delete('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ msg: 'Goal not found' });
  }

  try {
    const result = db.prepare(
      'DELETE FROM goals WHERE id = ? AND user_id = ?'
    ).run(id, req.user.id);
    if (result.changes === 0) return res.status(404).json({ msg: 'Goal not found' });
    return res.json({ msg: 'Goal removed' });
  } catch (error) {
    console.error('Delete goal error:', error.message);
    return res.status(500).json({ msg: 'Unable to delete goal' });
  }
});

module.exports = router;
