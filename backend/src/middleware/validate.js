const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  try {
    const validData = schema.parse({
      body: req.body || {},
      query: req.query || {},
      params: req.params || {},
    });

    req.body = validData.body;
    req.query = validData.query;
    req.params = validData.params;

    next();
  } catch (error) {
    if (error instanceof ZodError || error?.name === 'ZodError') {
      const issues = error.issues || error.errors || [];

      const formattedErrors = issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      return next(
        new ApiError(400, 'Validation failed.', 'VALIDATION_ERROR', formattedErrors)
      );
    }

    next(error);
  }
};

module.exports = validate;