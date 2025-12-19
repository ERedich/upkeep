import dotenv = require('dotenv');
import pool = require('../db');
import bcrypt = require('bcrypt');

dotenv.config();

async function seedUsers() {
  try {
    // Get all site_ids from sites table
    const siteResult = await pool.query('SELECT id FROM sites ORDER BY id LIMIT 3');
    
    if (siteResult.rows.length === 0) {
      console.log('✗ No sites found. Please create at least one site first.');
      process.exit(1);
    }

    const siteIds = siteResult.rows.map(row => row.id);
    console.log(`Using site_ids: ${siteIds.join(', ')}`);

    // Check if dummy users already exist
    const existingUsers = await pool.query(
      `SELECT "loginName" FROM users WHERE "loginName" IN ('user1', 'user2', 'user3')`
    );
    
    if (existingUsers.rows.length > 0) {
      console.log(`Found ${existingUsers.rows.length} existing dummy users. Skipping seed.`);
      process.exit(0);
    }

    // Dummy users data
    const users = [
      {
        loginName: 'user1',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'password123',
        site_ids: [siteIds[0]],
      },
      {
        loginName: 'user2',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        password: 'password123',
        site_ids: siteIds.length > 1 ? [siteIds[1]] : [siteIds[0]],
      },
      {
        loginName: 'user3',
        firstName: 'Bob',
        lastName: 'Johnson',
        email: 'bob.johnson@example.com',
        password: 'password123',
        site_ids: siteIds.length > 2 ? [siteIds[2]] : [siteIds[0]],
      },
    ];

    // Insert users
    for (const user of users) {
      // Hash the password
      const hashedPassword = await bcrypt.hash(user.password, 10);

      // Start transaction
      await pool.query('BEGIN');

      try {
        // Create user
        const userResult = await pool.query(
          `INSERT INTO users ("loginName", "firstName", "lastName", email, password)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id, "loginName", "firstName", "lastName", email`,
          [user.loginName, user.firstName, user.lastName, user.email, hashedPassword]
        );

        const userId = userResult.rows[0].id;

        // Insert into junction table
        for (const siteId of user.site_ids) {
          await pool.query(
            'INSERT INTO users_sites (user_id, site_id) VALUES ($1, $2)',
            [userId, siteId]
          );
        }

        await pool.query('COMMIT');

        console.log(`✓ Created user: ${userResult.rows[0].loginName} - ${userResult.rows[0].firstName} ${userResult.rows[0].lastName}`);
      } catch (error) {
        await pool.query('ROLLBACK');
        throw error;
      }
    }

    console.log('✓ Successfully created 3 dummy users');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error seeding users:', error);
    process.exit(1);
  }
}

// Run the seed
seedUsers();

