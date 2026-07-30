const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pool } = require('../config/database');

const authenticate = asyncHandler(async (req, res, next) => {
  let token;

  console.log('--- AUTHENTICATION DEBUG ---');
  console.log(
    'Authorization header:',
    req.headers.authorization
  );

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  console.log(
    'Token found:',
    token ? 'YES' : 'NO'
  );

  if (!token) {
    return next(
      new ApiError(
        401,
        'Not authorized to access this route',
        'UNAUTHORIZED'
      )
    );
  }

  try {
    const decoded = verifyToken(token);

    console.log(
      'Decoded token:',
      decoded
    );

    const { rows } = await pool.query(
      `SELECT id, role, is_active
       FROM users
       WHERE id = $1`,
      [decoded.id]
    );

    const user = rows[0];

    console.log(
      'Database user found:',
      user ? 'YES' : 'NO'
    );

    if (!user) {
      return next(
        new ApiError(
          401,
          'User associated with this token no longer exists.',
          'UNAUTHORIZED'
        )
      );
    }

    if (!user.is_active) {
      return next(
        new ApiError(
          401,
          'User account is inactive.',
          'UNAUTHORIZED'
        )
      );
    }

    req.user = user;

    console.log(
      'Authentication successful'
    );

    next();
  } catch (error) {
    console.error(
      'Authentication error:',
      error.message
    );

    return next(
      new ApiError(
        401,
        'Not authorized to access this route',
        'UNAUTHORIZED'
      )
    );
  }
});

module.exports = authenticate;