import pool = require('../db');
import dotenv = require('dotenv');

dotenv.config();

/**
 * Migration: Rename site_id column to viewSite in users table
 */
async function renameSiteIdToViewSite() {
  try {
    console.log('Renaming site_id to viewSite in users table...');

    // Check if column exists
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'site_id'
    `);

    if (checkColumn.rows.length === 0) {
      console.log('Column site_id does not exist in users table. Skipping migration.');
      process.exit(0);
    }

    // Check if viewSite already exists
    const checkViewSite = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'viewSite'
    `);

    if (checkViewSite.rows.length > 0) {
      console.log('Column viewSite already exists in users table. Skipping migration.');
      process.exit(0);
    }

    // Rename the column
    await pool.query(`
      ALTER TABLE users RENAME COLUMN site_id TO "viewSite"
    `);

    console.log('✓ Successfully renamed site_id to viewSite in users table');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error renaming column:', error);
    process.exit(1);
  }
}

// Run the migration
renameSiteIdToViewSite();

