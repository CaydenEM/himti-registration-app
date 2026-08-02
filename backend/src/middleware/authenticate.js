const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pool } = require('../config/database');

const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.headers.authorization;
  const token = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : null;

  if (!token) {
    throw new ApiError(401, 'Not authorized to access this route.', 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired.', 'UNAUTHORIZED');
  }

  const { rows } = await pool.query(
    'SELECT id, role, is_active FROM users WHERE id = $1',
    [decoded.id]
  );
  const user = rows[0];

  if (!user || !user.is_active) {
    throw new ApiError(401, 'The account for this session is unavailable.', 'UNAUTHORIZED');
  }

  req.user = user;
  next();
});

module.exports = authenticate;
