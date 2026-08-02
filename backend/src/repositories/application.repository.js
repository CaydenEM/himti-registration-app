const { pool } = require('../config/database');

class ApplicationRepository {
  async create(applicationData) {
    const {
      userId,
      divisionId,
      divisionId2,
      divisionId3,
      gpa,
      lineId,
      motivation,
      reasonForJoining,
      reasonForJoining2,
      reasonForJoining3,
      relevantSkills,
      organizationalExperience,
      timeCommitmentAgreed,
      portfolioUrl,
      cvUrl,
      linkedinUrl,
      githubUrl,
      commitmentLetterUrl,
      additionalNotes,
    } = applicationData;

    const result = await pool.query(
      `INSERT INTO himti_applications (
        user_id, division_id, division_id_2, division_id_3, gpa, line_id,
        motivation, reason_for_joining, reason_for_joining_2, reason_for_joining_3, relevant_skills,
        organizational_experience, time_commitment_agreed, portfolio_url,
        cv_url, linkedin_url, github_url, commitment_letter_url, additional_notes
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
      ) RETURNING id, status, submitted_at`,
      [
        userId, divisionId, divisionId2, divisionId3, gpa, lineId,
        motivation, reasonForJoining, reasonForJoining2, reasonForJoining3, relevantSkills,
        organizationalExperience, timeCommitmentAgreed, portfolioUrl, cvUrl,
        linkedinUrl, githubUrl, commitmentLetterUrl, additionalNotes
      ]
    );

    return result.rows[0];
  }

  async findByUserId(userId) {
    const result = await pool.query(
      `SELECT 
        a.id, a.gpa, a.line_id, a.motivation, a.reason_for_joining,
        a.reason_for_joining_2, a.reason_for_joining_3, a.relevant_skills,
        a.organizational_experience, a.portfolio_url, a.cv_url, a.linkedin_url, a.github_url,
        a.commitment_letter_url,
        a.additional_notes, a.time_commitment_agreed, a.status, a.admin_note,
        a.submitted_at, a.reviewed_at,
        d1.id as division_id, d1.name as division_name,
        d2.id as division_id_2, d2.name as division_name_2,
        d3.id as division_id_3, d3.name as division_name_3
       FROM himti_applications a
       JOIN divisions d1 ON a.division_id = d1.id
       LEFT JOIN divisions d2 ON a.division_id_2 = d2.id
       LEFT JOIN divisions d3 ON a.division_id_3 = d3.id
       WHERE a.user_id = $1`,
      [userId]
    );
    return result.rows[0];
  }

  async updatePendingApplication(id, updateData) {
    const fieldMap = {
      divisionId: 'division_id',
      divisionId2: 'division_id_2',
      divisionId3: 'division_id_3',
      gpa: 'gpa',
      lineId: 'line_id',
      motivation: 'motivation',
      reasonForJoining: 'reason_for_joining',
      reasonForJoining2: 'reason_for_joining_2',
      reasonForJoining3: 'reason_for_joining_3',
      relevantSkills: 'relevant_skills',
      organizationalExperience: 'organizational_experience',
      portfolioUrl: 'portfolio_url',
      cvUrl: 'cv_url',
      linkedinUrl: 'linkedin_url',
      githubUrl: 'github_url',
      commitmentLetterUrl: 'commitment_letter_url',
      additionalNotes: 'additional_notes',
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
      `UPDATE himti_applications
       SET
         ${assignments},
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $${values.length} AND status = 'PENDING'
       RETURNING id, status, updated_at`,
      values
    );

    return result.rows[0];
  }

  async getStatistics() {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_applications,
        COUNT(*) FILTER (WHERE status = 'PENDING') as pending_applications,
        COUNT(*) FILTER (WHERE status = 'ACCEPTED') as accepted_applications,
        COUNT(*) FILTER (WHERE status = 'REJECTED') as rejected_applications
      FROM himti_applications
    `);
    
    return {
      totalApplications: parseInt(result.rows[0].total_applications, 10),
      pendingApplications: parseInt(result.rows[0].pending_applications, 10),
      acceptedApplications: parseInt(result.rows[0].accepted_applications, 10),
      rejectedApplications: parseInt(result.rows[0].rejected_applications, 10),
    };
  }

  async findApplications(params) {
    const { page = 1, limit = 10, search, status, divisionId, intakeYear, sortBy = 'submitted_at', sortOrder = 'DESC' } = params;
    
    const offset = (page - 1) * limit;
    
    let whereClauses = [];
    let queryParams = [];
    let paramIndex = 1;

    if (search) {
      whereClauses.push(`(u.full_name ILIKE $${paramIndex} OR u.nim ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    if (status) {
      whereClauses.push(`a.status = $${paramIndex}`);
      queryParams.push(status);
      paramIndex++;
    }

    if (divisionId) {
      whereClauses.push(`a.division_id = $${paramIndex}`);
      queryParams.push(divisionId);
      paramIndex++;
    }

    if (intakeYear) {
      whereClauses.push(`u.intake_year = $${paramIndex}`);
      queryParams.push(intakeYear);
      paramIndex++;
    }

    const whereString = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // whitelist sort columns
    const allowedSortColumns = {
      'submitted_at': 'a.submitted_at',
      'full_name': 'u.full_name',
      'nim': 'u.nim',
      'status': 'a.status'
    };
    const sortCol = allowedSortColumns[sortBy] || 'a.submitted_at';
    const sortDir = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const query = `
      SELECT 
        a.id as application_id, a.status, a.submitted_at, a.cv_url,
        u.id as user_id, u.full_name, u.nim, u.email,
        d.name as division_name
      FROM himti_applications a
      JOIN users u ON a.user_id = u.id
      JOIN divisions d ON a.division_id = d.id
      ${whereString}
      ORDER BY ${sortCol} ${sortDir}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    const countQuery = `
      SELECT COUNT(*) 
      FROM himti_applications a
      JOIN users u ON a.user_id = u.id
      ${whereString}
    `;

    const dataParams = [...queryParams, limit, offset];
    
    const [dataResult, countResult] = await Promise.all([
      pool.query(query, dataParams),
      pool.query(countQuery, queryParams)
    ]);

    const totalItems = parseInt(countResult.rows[0].count, 10);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items: dataResult.rows,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalItems,
        totalPages
      }
    };
  }

  async findByIdWithDetails(id) {
    const result = await pool.query(
      `SELECT 
        a.id as application_id, a.gpa, a.line_id, a.motivation, a.reason_for_joining,
        a.reason_for_joining_2, a.reason_for_joining_3, a.relevant_skills,
        a.organizational_experience, a.portfolio_url, a.cv_url, a.linkedin_url, a.github_url,
        a.commitment_letter_url,
        a.additional_notes, a.status, a.admin_note, a.submitted_at, a.reviewed_at,
        u.id as user_id, u.full_name, u.nim, u.email, u.phone, u.study_program,
        u.intake_year, u.campus, u.instagram_username,
        d1.id as division_id, d1.name as division_name,
        d2.id as division_id_2, d2.name as division_name_2,
        d3.id as division_id_3, d3.name as division_name_3,
        r.full_name as reviewer_name
       FROM himti_applications a
       JOIN users u ON a.user_id = u.id
       JOIN divisions d1 ON a.division_id = d1.id
       LEFT JOIN divisions d2 ON a.division_id_2 = d2.id
       LEFT JOIN divisions d3 ON a.division_id_3 = d3.id
       LEFT JOIN users r ON a.reviewed_by = r.id
       WHERE a.id = $1`,
      [id]
    );
    return result.rows[0];
  }

  async updateStatus(id, updateData) {
    const { status, adminNote, reviewerId } = updateData;

    const result = await pool.query(
      `UPDATE himti_applications
       SET 
         status = $1,
         admin_note = COALESCE($2, admin_note),
         reviewed_by = $3,
         reviewed_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, status, admin_note, reviewed_at`,
      [status, adminNote, reviewerId, id]
    );

    return result.rows[0];
  }

  async findById(id) {
    const result = await pool.query(
      'SELECT * FROM himti_applications WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }
}

module.exports = new ApplicationRepository();
