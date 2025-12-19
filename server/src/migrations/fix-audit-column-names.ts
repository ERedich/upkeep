import pool = require('../db');
import dotenv = require('dotenv');

dotenv.config();

/**
 * Migration: Fix audit column names to use proper camelCase with quotes
 * Drops and recreates columns with proper quoting
 */
async function fixAuditColumnNames() {
  try {
    console.log('Fixing audit column names in users table...');

    // Check which columns exist (might be lowercase)
    const checkColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND (column_name IN ('createdBy', 'createdby', 'createdOn', 'createdon', 'updatedBy', 'updatedby', 'updatedOn', 'updatedon'))
    `);

    const existingColumns = checkColumns.rows.map((row: any) => row.column_name.toLowerCase());
    
    if (existingColumns.length === 0) {
      console.log('No audit columns found. Run migrate:add-audit-users first.');
      process.exit(0);
    }

    // Drop foreign key constraints first
    const constraints = ['users_createdby_fkey', 'users_updatedby_fkey'];
    for (const constraint of constraints) {
      try {
        await pool.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS ${constraint}`);
        console.log(`✓ Dropped constraint ${constraint}`);
      } catch (e) {
        // Ignore if doesn't exist
      }
    }

    // Drop existing columns (might be lowercase or camelCase)
    const columnsToDrop = ['createdby', 'createdBy', 'createdon', 'createdOn', 'updatedby', 'updatedBy', 'updatedon', 'updatedOn'];
    for (const col of columnsToDrop) {
      try {
        await pool.query(`ALTER TABLE users DROP COLUMN IF EXISTS ${col} CASCADE`);
        await pool.query(`ALTER TABLE users DROP COLUMN IF EXISTS "${col}" CASCADE`);
        console.log(`✓ Dropped column ${col}`);
      } catch (e) {
        // Ignore errors
      }
    }

    // Check if columns still exist before recreating
    const checkAfterDrop = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND (LOWER(column_name) IN ('createdby', 'createdon', 'updatedby', 'updatedon'))
    `);

    if (checkAfterDrop.rows.length > 0) {
      console.log('Some columns still exist, trying to drop them individually...');
      for (const row of checkAfterDrop.rows) {
        try {
          await pool.query(`ALTER TABLE users DROP COLUMN IF EXISTS "${row.column_name}" CASCADE`);
          console.log(`✓ Dropped column ${row.column_name}`);
        } catch (e) {
          console.log(`Could not drop ${row.column_name}:`, (e as Error).message);
        }
      }
    }

    // Recreate columns with proper quoting only if they don't exist
    const checkFinal = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name = 'createdBy'
    `);

    if (checkFinal.rows.length === 0) {
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN "createdBy" INTEGER,
        ADD COLUMN "createdOn" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ADD COLUMN "updatedBy" INTEGER,
        ADD COLUMN "updatedOn" TIMESTAMP
      `);
      console.log('✓ Recreated columns with proper names');
    } else {
      console.log('✓ Columns already exist with proper names');
    }

    // Add foreign key constraints
    await pool.query(`
      ALTER TABLE users 
      ADD CONSTRAINT users_createdby_fkey 
      FOREIGN KEY ("createdBy") 
      REFERENCES users(id) 
      ON DELETE SET NULL 
      ON UPDATE CASCADE
    `);

    await pool.query(`
      ALTER TABLE users 
      ADD CONSTRAINT users_updatedby_fkey 
      FOREIGN KEY ("updatedBy") 
      REFERENCES users(id) 
      ON DELETE SET NULL 
      ON UPDATE CASCADE
    `);

    console.log('✓ Successfully fixed audit column names in users table');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error fixing audit column names:', error);
    process.exit(1);
  }
}

// Run the migration
fixAuditColumnNames();

