const { pool } = require('../config/database');

class UserRepository {
  async create(userData) {
    const {
      fullName,
      nim,
      email,
      phone,
      studyProgram,
      intakeYear,
      campus,
      instagramUsername,
      passwordHash,
      role = 'APPLICANT',
    } = userData;

    const result = await pool.query(
      `INSERT INTO users (
        full_name, nim, email, phone, study_program, intake_year, campus, 
        instagram_username, password_hash, role
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
      ) RETURNING id, full_name, nim, email, role, created_at`,
      [
        fullName, nim, email, phone, studyProgram, intakeYear, campus,
        instagramUsername, passwordHash, role
      ]
    );

    return result.rows[0];
  }

  async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  async findByNim(nim) {
    const result = await pool.query(
      'SELECT * FROM users WHERE nim = $1',
      [nim]
    );
    return result.rows[0];
  }

  async findById(id) {
    const result = await pool.query(
      'SELECT id, full_name, nim, email, phone, study_program, intake_year, campus, instagram_username, role, is_active, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  async updateProfile(id, updateData) {
    const fieldMap = {
      fullName: 'full_name',
      phone: 'phone',
      studyProgram: 'study_program',
      intakeYear: 'intake_year',
      campus: 'campus',
      instagramUsername: 'instagram_username',
    };
    const updates = Object.entries(fieldMap)
      .filter(([key]) => updateData[key] !== undefined);

    if (updates.length === 0) {
      return this.findById(id);
    }

    const values = updates.map(([key]) => updateData[key]);
    const assignments = updates
      .map(([, column], index) => `${column} = $${index + 1}`)
      .join(',\n         ');
    values.push(id);

    const result = await pool.query(
      `UPDATE users 
       SET 
         ${assignments},
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $${values.length}
       RETURNING id, full_name, nim, email, phone, study_program, intake_year, campus,
         instagram_username, role, is_active, updated_at`,
      values
    );

    return result.rows[0];
  }
}

module.exports = new UserRepository();
