const jwt = require('jsonwebtoken');
const db = require('../db');

module.exports = (req, res, next) => {
  const authorization = req.header('Authorization') || '';
  const token = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : null;

  if (!token) {
    return res.status(401).json({ msg: 'No token, authorization denied' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ msg: 'Token is not valid' });
  }

  const user = db.prepare(
    'SELECT id, username, email, role, avatar FROM users WHERE id = ?'
  ).get(Number(decoded.id));

  if (!user) {
    return res.status(401).json({ msg: 'Token is not valid' });
  }

  req.user = {
    ...user,
    _id: user.id
  };
  next();
};
