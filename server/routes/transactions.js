const express = require('express');
const db = require('../db');
const authMiddleware = require('../utils/authMiddleware');

const router = express.Router();

const toTransaction = (row) => ({
  id: row.id,
  _id: row.id,
  user: row.user_id,
  type: row.type,
  amount: row.amount_cents / 100,
  category: row.category,
  description: row.description,
  date: row.date
});

const amountToCents = (amount) => {
  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return null;
  return Math.round(parsedAmount * 100);
};

router.post('/', authMiddleware, (req, res) => {
  const { type, amount, category, description, date } = req.body;
  const amountCents = amountToCents(amount);

  if (!['income', 'expense'].includes(type) || amountCents === null ||
      typeof category !== 'string' || !category.trim()) {
    return res.status(400).json({ msg: 'Provide a valid type, amount, and category' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO transactions (user_id, type, amount_cents, category, description, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      type,
      amountCents,
      category.trim(),
      typeof description === 'string' ? description : '',
      date || new Date().toISOString()
    );

    const transaction = db.prepare(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ?'
    ).get(result.lastInsertRowid, req.user.id);

    return res.status(201).json(toTransaction(transaction));
  } catch (error) {
    console.error('Create transaction error:', error.message);
    return res.status(500).json({ msg: 'Unable to save transaction' });
  }
});

router.get('/', authMiddleware, (req, res) => {
  const conditions = ['user_id = ?'];
  const values = [req.user.id];
  const { type, category, startDate, endDate } = req.query;

  if (type) {
    conditions.push('type = ?');
    values.push(type);
  }
  if (category) {
    conditions.push('category = ?');
    values.push(category);
  }
  if (startDate) {
    conditions.push('date >= ?');
    values.push(startDate);
  }
  if (endDate) {
    conditions.push('date <= ?');
    values.push(endDate);
  }

  try {
    const rows = db.prepare(`
      SELECT * FROM transactions
      WHERE ${conditions.join(' AND ')}
      ORDER BY date DESC, id DESC
    `).all(...values);

    return res.json({ data: rows.map(toTransaction) });
  } catch (error) {
    console.error('List transactions error:', error.message);
    return res.status(500).json({ msg: 'Unable to load transactions' });
  }
});

router.put('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ msg: 'Transaction not found' });
  }

  const allowedFields = [];
  const values = [];
  const { type, amount, category, description, date } = req.body;

  if (type !== undefined) {
    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ msg: 'Invalid transaction type' });
    }
    allowedFields.push('type = ?');
    values.push(type);
  }
  if (amount !== undefined) {
    const amountCents = amountToCents(amount);
    if (amountCents === null) return res.status(400).json({ msg: 'Invalid amount' });
    allowedFields.push('amount_cents = ?');
    values.push(amountCents);
  }
  if (category !== undefined) {
    if (typeof category !== 'string' || !category.trim()) {
      return res.status(400).json({ msg: 'Invalid category' });
    }
    allowedFields.push('category = ?');
    values.push(category.trim());
  }
  if (description !== undefined) {
    allowedFields.push('description = ?');
    values.push(typeof description === 'string' ? description : '');
  }
  if (date !== undefined) {
    allowedFields.push('date = ?');
    values.push(date);
  }

  try {
    if (allowedFields.length > 0) {
      values.push(id, req.user.id);
      const result = db.prepare(`
        UPDATE transactions SET ${allowedFields.join(', ')}
        WHERE id = ? AND user_id = ?
      `).run(...values);
      if (result.changes === 0) {
        return res.status(404).json({ msg: 'Transaction not found' });
      }
    }

    const transaction = db.prepare(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ?'
    ).get(id, req.user.id);
    if (!transaction) return res.status(404).json({ msg: 'Transaction not found' });
    return res.json(toTransaction(transaction));
  } catch (error) {
    console.error('Update transaction error:', error.message);
    return res.status(500).json({ msg: 'Unable to update transaction' });
  }
});

router.delete('/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(404).json({ msg: 'Transaction not found' });
  }

  try {
    const result = db.prepare(
      'DELETE FROM transactions WHERE id = ? AND user_id = ?'
    ).run(id, req.user.id);

    if (result.changes === 0) {
      return res.status(404).json({ msg: 'Transaction not found' });
    }
    return res.json({ msg: 'Transaction deleted' });
  } catch (error) {
    console.error('Delete transaction error:', error.message);
    return res.status(500).json({ msg: 'Unable to delete transaction' });
  }
});

module.exports = router;
