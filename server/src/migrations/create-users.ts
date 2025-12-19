import dbAgent = require('../dbAgent');
import type { TableDefinition } from '../types/db';

/**
 * Migration: Create users table
 * Creates a table with:
 * - id (auto-incrementing, primary key) - automatically added
 * - loginName (text)
 * - firstName (text)
 * - lastName (text)
 * - email (text)
 * - password (text)
 * - site_id (integer, foreign key referencing sites.id)
 */
async function createUsersTable() {
  const tableDefinition: TableDefinition = {
    name: 'users',
    columns: [
      {
        name: 'loginName',
        type: 'TEXT',
        nullable: false,
        unique: true,
      },
      {
        name: 'firstName',
        type: 'TEXT',
        nullable: false,
      },
      {
        name: 'lastName',
        type: 'TEXT',
        nullable: false,
      },
      {
        name: 'email',
        type: 'TEXT',
        nullable: false,
        unique: true,
      },
      {
        name: 'password',
        type: 'TEXT',
        nullable: false,
      },
      {
        name: 'site_id',
        type: 'INTEGER',
        nullable: false,
        foreignKey: {
          table: 'sites',
          column: 'id',
          onDelete: 'RESTRICT',
          onUpdate: 'CASCADE',
        },
      },
    ],
    ifNotExists: true,
  };

  console.log('Creating users table...');
  const result = await dbAgent.createTable(tableDefinition);

  if (result.success) {
    console.log('✓ Success:', result.message);
    if (result.query) {
      console.log('Query:', result.query);
    }
  } else {
    console.error('✗ Error:', result.message);
    if (result.error) {
      console.error('Details:', result.error.message);
    }
    process.exit(1);
  }
}

// Run the migration
createUsersTable()
  .then(() => {
    console.log('Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });








