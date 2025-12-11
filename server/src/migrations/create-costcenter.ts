import dbAgent = require('../dbAgent');
import type { TableDefinition } from '../types/db';

/**
 * Migration: Create costcenter table
 * Creates a table with:
 * - id (auto-incrementing, primary key) - automatically added
 * - key (text)
 * - name (text)
 */
async function createCostCenterTable() {
  const tableDefinition: TableDefinition = {
    name: 'costcenter',
    columns: [
      {
        name: 'key',
        type: 'TEXT',
        nullable: false,
      },
      {
        name: 'name',
        type: 'TEXT',
        nullable: false,
      },
    ],
    ifNotExists: true,
  };

  console.log('Creating costcenter table...');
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
createCostCenterTable()
  .then(() => {
    console.log('Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });

