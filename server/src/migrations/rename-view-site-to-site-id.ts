import pool = require('../db');
import dotenv = require('dotenv');

dotenv.config();

/**
 * Migration: Rename viewSite column back to site_id in users table
 */
async function renameViewSiteToSiteId() {
  try {
    console.log('Renaming viewSite to site_id in users table...');

    // Check if viewSite column exists
    const checkViewSite = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'viewSite'
    `);

    if (checkViewSite.rows.length === 0) {
      console.log('Column viewSite does not exist in users table. Skipping migration.');
      process.exit(0);
    }

    // Check if site_id already exists
    const checkSiteId = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'site_id'
    `);

    if (checkSiteId.rows.length > 0) {
      console.log('Column site_id already exists in users table. Skipping migration.');
      process.exit(0);
    }

    // Rename the column
    await pool.query(`
      ALTER TABLE users RENAME COLUMN "viewSite" TO site_id
    `);

    console.log('✓ Successfully renamed viewSite to site_id in users table');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error renaming column:', error);
    process.exit(1);
  }
}

// Run the migration
renameViewSiteToSiteId();

