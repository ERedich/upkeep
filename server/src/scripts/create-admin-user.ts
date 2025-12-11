import dotenv = require('dotenv');
import bcrypt = require('bcrypt');
import pool = require('../db');

dotenv.config();

async function createAdminUser() {
  try {
    // Get first site_id from sites table, or create a default one
    let siteResult = await pool.query('SELECT id FROM sites LIMIT 1');
    
    let siteId: number;
    if (siteResult.rows.length === 0) {
      console.log('No sites found. Creating default site...');
      const insertResult = await pool.query(
        'INSERT INTO sites (key, name, color) VALUES ($1, $2, $3) RETURNING id',
        ['default', 'Default Site', '#1f6feb']
      );
      siteId = insertResult.rows[0].id;
      console.log(`✓ Created default site with id: ${siteId}`);
    } else {
      siteId = siteResult.rows[0].id;
      console.log(`Using existing site_id: ${siteId}`);
    }

    // Check if admin user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE "loginName" = $1',
      ['admin']
    );

    if (existingUser.rows.length > 0) {
      console.log('Admin user already exists. Updating password...');
      
      // Hash the password
      const hashedPassword = await bcrypt.hash('admin', 10);
      
      // Update existing admin user
      await pool.query(
        'UPDATE users SET password = $1 WHERE "loginName" = $2',
        [hashedPassword, 'admin']
      );
      
      console.log('✓ Admin user password updated successfully');
      process.exit(0);
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash('admin', 10);

    // Create admin user
    const result = await pool.query(
      `INSERT INTO users ("loginName", "firstName", "lastName", email, password, site_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, "loginName", "firstName", "lastName", email`,
      ['admin', 'Admin', 'User', 'admin@upkeep.com', hashedPassword, siteId]
    );

    console.log('✓ Admin user created successfully:');
    console.log(JSON.stringify(result.rows[0], null, 2));
    process.exit(0);
  } catch (error) {
    console.error('✗ Error creating admin user:', error);
    process.exit(1);
  }
}

createAdminUser();

