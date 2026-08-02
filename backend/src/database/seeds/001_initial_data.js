const bcrypt = require('bcrypt');
const env = require('../../config/env');

async function seed(client) {
  try {
    await client.query('BEGIN');

    // seed divisions
    const divisions = [
      { name: 'Academic Event', commissionNumber: 1, commissionName: 'Education', description: 'Plans and executes academic events for HIMTI members.' },
      { name: 'Responsi', commissionNumber: 1, commissionName: 'Education', description: 'Supports academic mentoring and learning activities.' },
      { name: 'Publication & Marketing', commissionNumber: 2, commissionName: 'Relation Expansion', description: 'Manages publication, promotion, and external communication.' },
      { name: 'HIMTI Care', commissionNumber: 2, commissionName: 'Relation Expansion', description: 'Runs social initiatives and community engagement.' },
      { name: 'Web Development', commissionNumber: 3, commissionName: 'Research & Development', description: 'Develops and maintains HIMTI web products.' },
      { name: 'Creative & Design', commissionNumber: 3, commissionName: 'Research & Development', description: 'Creates visual, branding, and multimedia assets.' },
      { name: 'Supervisor', commissionNumber: 4, commissionName: 'Resource & Development', description: 'Supports operational supervision and member coordination.' },
      { name: 'Human Resource Development', commissionNumber: 4, commissionName: 'Resource & Development', description: 'Develops members and manages internal relations.' }
    ];

    for (const div of divisions) {
      await client.query(
        `INSERT INTO divisions (name, commission_number, commission_name, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (name) DO UPDATE SET
           commission_number = EXCLUDED.commission_number,
           commission_name = EXCLUDED.commission_name,
           description = EXCLUDED.description,
           is_active = TRUE`,
        [div.name, div.commissionNumber, div.commissionName, div.description]
      );
    }

    await client.query(
      `UPDATE divisions
       SET is_active = FALSE
       WHERE commission_number IS NULL
         AND name = ANY($1::text[])`,
      [['Technology', 'Education', 'Human Resources', 'Public Relations', 'Creative and Design', 'Event', 'Other']]
    );
    console.log('Divisions seeded.');

    // seed admin
    const adminEmail = env.ADMIN_EMAIL;
    const adminPassword = env.ADMIN_PASSWORD;
    
    // check if admin exists
    const { rows } = await client.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
    if (rows.length === 0) {
      const passwordHash = await bcrypt.hash(adminPassword, env.BCRYPT_SALT_ROUNDS);
      await client.query(
        `INSERT INTO users (
          full_name, nim, email, phone, study_program, intake_year, campus, password_hash, role
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, 'ADMIN'
        )`,
        [
          env.ADMIN_FULL_NAME,
          env.ADMIN_NIM,
          adminEmail,
          '080000000000', // default admin phone
          'Computer Science', // default study program
          new Date().getFullYear(), // current year
          'Kemanggisan', // default campus
          passwordHash
        ]
      );
      console.log('Administrator account seeded.');
    } else {
      console.log('Administrator account already exists.');
    }

    // ========================= // Seed applicant demo account // ========================= 
    const demoUserEmail = 'user@binus.ac.id'; 
    const demoUserPassword = 'user123'; 
    const { rows: demoUserRows } = await client.query( 'SELECT id FROM users WHERE email = $1', 
      [demoUserEmail] ); 
    if (demoUserRows.length === 0) { 
      const demoUserPasswordHash = await bcrypt.hash( demoUserPassword, env.BCRYPT_SALT_ROUNDS ); 
      await client.query( 
        `INSERT INTO users 
        ( 
        full_name, 
        nim, 
        email, 
        phone, 
        study_program, 
        intake_year, 
        campus, 
        instagram_username, 
        password_hash, role ) 
        VALUES ( $1, $2, $3, $4, $5, $6, $7, $8, $9, 'APPLICANT' )`, 
        [ 'Demo HIMTI Applicant', '2600000000', demoUserEmail, '081234567891', 'Computer Science', 2026, 'Kemanggisan', 'demo_himti_user', demoUserPasswordHash ] ); 
        console.log('Demo applicant account seeded.'); 
      } else { 
        console.log('Demo applicant account already exists.'); 
      }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

module.exports = { seed };
