const express = require('express');
const db = require('../db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const validPeriods = ['daily', 'weekly', 'monthly', 'yearly'];

const toBudget = (row) => ({
  id: row.id,
  _id: row.id,
  user: row.user_id,
  category: row.category,
  amount: row.amount_cents / 100,
  spent: row.spent_cents / 100,
  period: row.period,
  createdAt: row.created_at
});

const toCents = (amount) => {
  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount < 0) return null;
  return Math.round(parsedAmount * 100);
};

router.get('/', authMiddleware, (req, res) => {
  try {
    const budgets = db.prepare(`
      SELECT * FROM budgets
      WHERE user_id = ?
      ORDER BY created_at DESC, id DESC
    `).all(req.user.id);
    return res.json({ data: budgets.map(toBudget) });
  } catch (error) {
    console.error('List budgets error:', error.message);
    return res.status(500).json({ msg: 'Unable to load budgets' });
  }
});

router.post('/', authMiddleware, (req, res) => {
  const { category, amount, period = 'monthly' } = req.body;
  const amountCents = toCents(amount);

  if (typeof category !== 'string' || !category.trim() || amountCents === null ||
      amountCents === 0 || !validPeriods.includes(period)) {
    return res.status(400).json({ msg: 'Provide a valid category, amount, and period' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO budgets (user_id, category, amount_cents, spent_cents, period)
      VALUES (?, ?, ?, 0, ?)
    `).run(req.user.id, category.trim(), amountCents, period);
    const budget = db.prepare(
      'SELECT * FROM budgets WHERE id = ? AND user_id = ?'
    ).get(result.lastInsertRowid, req.user.id);
    return res.status(201).json({ data: toBudget(budget) });
  } catch (error) {
    console.error('Create budget error:', error.message);
    return res.status(500).json({ msg: 'Unable to save budget' });
  }
});

router.put('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ msg: 'Budget not found' });
  }

  const updates = [];
  const values = [];
  const { category, amount, period, spent } = req.body;

  if (category !== undefined) {
    if (typeof category !== 'string' || !category.trim()) {
      return res.status(400).json({ msg: 'Invalid category' });
    }
    updates.push('category = ?');
    values.push(category.trim());
  }
  if (amount !== undefined) {
    const amountCents = toCents(amount);
    if (amountCents === null) return res.status(400).json({ msg: 'Invalid amount' });
    updates.push('amount_cents = ?');
    values.push(amountCents);
  }
  if (period !== undefined) {
    if (!validPeriods.includes(period)) return res.status(400).json({ msg: 'Invalid period' });
    updates.push('period = ?');
    values.push(period);
  }
  if (spent !== undefined) {
    const spentCents = toCents(spent);
    if (spentCents === null) return res.status(400).json({ msg: 'Invalid spent amount' });
    updates.push('spent_cents = ?');
    values.push(spentCents);
  }

  try {
    if (updates.length > 0) {
      values.push(id, req.user.id);
      const result = db.prepare(`
        UPDATE budgets SET ${updates.join(', ')}
        WHERE id = ? AND user_id = ?
      `).run(...values);
      if (result.changes === 0) return res.status(404).json({ msg: 'Budget not found' });
    }

    const budget = db.prepare(
      'SELECT * FROM budgets WHERE id = ? AND user_id = ?'
    ).get(id, req.user.id);
    if (!budget) return res.status(404).json({ msg: 'Budget not found' });
    return res.json({ data: toBudget(budget) });
  } catch (error) {
    console.error('Update budget error:', error.message);
    return res.status(500).json({ msg: 'Unable to update budget' });
  }
});

router.delete('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ msg: 'Budget not found' });
  }

  try {
    const result = db.prepare(
      'DELETE FROM budgets WHERE id = ? AND user_id = ?'
    ).run(id, req.user.id);
    if (result.changes === 0) return res.status(404).json({ msg: 'Budget not found' });
    return res.json({ msg: 'Budget removed' });
  } catch (error) {
    console.error('Delete budget error:', error.message);
    return res.status(500).json({ msg: 'Unable to delete budget' });
  }
});

module.exports = router;
