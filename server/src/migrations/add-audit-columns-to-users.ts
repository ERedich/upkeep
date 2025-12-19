import pool = require('../db');
import dotenv = require('dotenv');

dotenv.config();

/**
 * Migration: Add audit columns to users table
 * Adds: createdBy, createdOn, updatedBy, updatedOn
 */
async function addAuditColumnsToUsers() {
  try {
    console.log('Adding audit columns to users table...');

    // Check if columns already exist
    const checkColumns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name IN ('createdBy', 'createdOn', 'updatedBy', 'updatedOn')
    `);

    const existingColumns = checkColumns.rows.map((row: any) => row.column_name);
    const columnsToAdd = [];

    if (!existingColumns.includes('createdBy')) {
      columnsToAdd.push({
        name: 'createdBy',
        type: 'INTEGER',
        nullable: true,
        foreignKey: { table: 'users', column: 'id', onDelete: 'SET NULL', onUpdate: 'CASCADE' }
      });
    }

    if (!existingColumns.includes('createdOn')) {
      columnsToAdd.push({
        name: 'createdOn',
        type: 'TIMESTAMP',
        nullable: true,
        default: 'CURRENT_TIMESTAMP'
      });
    }

    if (!existingColumns.includes('updatedBy')) {
      columnsToAdd.push({
        name: 'updatedBy',
        type: 'INTEGER',
        nullable: true,
        foreignKey: { table: 'users', column: 'id', onDelete: 'SET NULL', onUpdate: 'CASCADE' }
      });
    }

    if (!existingColumns.includes('updatedOn')) {
      columnsToAdd.push({
        name: 'updatedOn',
        type: 'TIMESTAMP',
        nullable: true
      });
    }

    if (columnsToAdd.length === 0) {
      console.log('All audit columns already exist in users table. Skipping migration.');
      process.exit(0);
    }

    // Add columns
    for (const column of columnsToAdd) {
      // Quote column names to preserve case
      const quotedName = `"${column.name}"`;
      let alterQuery = `ALTER TABLE users ADD COLUMN ${quotedName}`;
      
      if (column.type === 'INTEGER') {
        alterQuery += ' INTEGER';
      } else if (column.type === 'TIMESTAMP') {
        alterQuery += ' TIMESTAMP';
      }

      if (column.nullable === false) {
        alterQuery += ' NOT NULL';
      }

      if (column.default) {
        alterQuery += ` DEFAULT ${column.default}`;
      }

      await pool.query(alterQuery);

      // Add foreign key constraint if needed
      if (column.foreignKey) {
        const fkName = `users_${column.name}_fkey`;
        const onDelete = column.foreignKey.onDelete || 'NO ACTION';
        const onUpdate = column.foreignKey.onUpdate || 'NO ACTION';
        const quotedName = `"${column.name}"`;
        
        await pool.query(`
          ALTER TABLE users 
          ADD CONSTRAINT ${fkName} 
          FOREIGN KEY (${quotedName}) 
          REFERENCES ${column.foreignKey.table}(${column.foreignKey.column}) 
          ON DELETE ${onDelete} 
          ON UPDATE ${onUpdate}
        `);
      }

      console.log(`✓ Added column ${column.name}`);
    }

    console.log('✓ Successfully added audit columns to users table');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error adding audit columns:', error);
    process.exit(1);
  }
}

// Run the migration
addAuditColumnsToUsers();

