const { pool } = require('../config/database');

class DivisionRepository {
  async findAllActive() {
    const result = await pool.query(
      `SELECT id, name, description, commission_number, commission_name
       FROM divisions
       WHERE is_active = true
       ORDER BY commission_number ASC NULLS LAST, name ASC`
    );
    return result.rows;
  }

  async findById(id) {
    const result = await pool.query(
      'SELECT * FROM divisions WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }
}

module.exports = new DivisionRepository();
