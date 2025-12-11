import pool = require('./db');
import type {
  TableDefinition,
  ColumnDefinition,
  AlterTableOptions,
  DbOperationResult,
  ColumnType,
} from './types/db';

/**
 * Database Agent - Handles database schema operations
 * Provides methods for creating tables, altering tables, and managing database structure
 */
class DatabaseAgent {
  /**
   * Creates a table with the specified definition
   * Automatically adds an auto-incrementing 'id' column if not provided
   */
  async createTable(definition: TableDefinition): Promise<DbOperationResult> {
    try {
      // Check if an 'id' column already exists
      const hasIdColumn = definition.columns.some(col => col.name.toLowerCase() === 'id');
      
      // If no 'id' column exists, automatically add one
      if (!hasIdColumn) {
        const autoIdColumn: ColumnDefinition = {
          name: 'id',
          type: 'SERIAL',
          primaryKey: true,
          nullable: false,
        };
        // Prepend the id column to the beginning of the columns array
        definition.columns = [autoIdColumn, ...definition.columns];
      }
      
      const query = this.buildCreateTableQuery(definition);
      
      await pool.query(query);
      
      return {
        success: true,
        message: `Table '${definition.name}' created successfully`,
        query,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to create table '${definition.name}'`,
        error: error as Error,
      };
    }
  }

  /**
   * Alters an existing table with the specified changes
   */
  async alterTable(options: AlterTableOptions): Promise<DbOperationResult> {
    try {
      const queries: string[] = [];
      const tableName = options.tableName;

      // Add columns
      if (options.addColumns && options.addColumns.length > 0) {
        for (const column of options.addColumns) {
          queries.push(`ALTER TABLE ${this.quoteIdentifier(tableName)} ADD COLUMN ${this.buildColumnDefinition(column)}`);
        }
      }

      // Drop columns
      if (options.dropColumns && options.dropColumns.length > 0) {
        for (const columnName of options.dropColumns) {
          queries.push(`ALTER TABLE ${this.quoteIdentifier(tableName)} DROP COLUMN ${this.quoteIdentifier(columnName)}`);
        }
      }

      // Alter columns
      if (options.alterColumns && options.alterColumns.length > 0) {
        for (const column of options.alterColumns) {
          const alterStatements: string[] = [];

          if (column.type !== undefined) {
            const typeStr = this.getTypeString(column.type, column.length);
            alterStatements.push(`TYPE ${typeStr}`);
          }

          if (column.nullable !== undefined) {
            alterStatements.push(column.nullable ? 'DROP NOT NULL' : 'SET NOT NULL');
          }

          if (column.default !== undefined) {
            alterStatements.push(`SET DEFAULT ${this.formatDefaultValue(column.default)}`);
          } else if (column.dropDefault) {
            alterStatements.push('DROP DEFAULT');
          }

          if (alterStatements.length > 0) {
            queries.push(
              `ALTER TABLE ${this.quoteIdentifier(tableName)} ALTER COLUMN ${this.quoteIdentifier(column.name)} ${alterStatements.join(', ')}`
            );
          }
        }
      }

      // Rename column
      if (options.renameColumn) {
        queries.push(
          `ALTER TABLE ${this.quoteIdentifier(tableName)} RENAME COLUMN ${this.quoteIdentifier(options.renameColumn.oldName)} TO ${this.quoteIdentifier(options.renameColumn.newName)}`
        );
      }

      // Add constraints
      if (options.addConstraints && options.addConstraints.length > 0) {
        for (const constraint of options.addConstraints) {
          const constraintName = constraint.name || `${tableName}_${constraint.type.toLowerCase().replace(' ', '_')}_${Date.now()}`;
          let constraintDef = '';

          switch (constraint.type) {
            case 'PRIMARY KEY':
              if (constraint.columns && constraint.columns.length > 0) {
                constraintDef = `PRIMARY KEY (${constraint.columns.map(c => this.quoteIdentifier(c)).join(', ')})`;
              }
              break;
            case 'UNIQUE':
              if (constraint.columns && constraint.columns.length > 0) {
                constraintDef = `UNIQUE (${constraint.columns.map(c => this.quoteIdentifier(c)).join(', ')})`;
              }
              break;
            case 'FOREIGN KEY':
              if (constraint.columns && constraint.columns.length > 0 && constraint.foreignKey) {
                const onDelete = constraint.foreignKey.onDelete || 'NO ACTION';
                const onUpdate = constraint.foreignKey.onUpdate || 'NO ACTION';
                constraintDef = `FOREIGN KEY (${constraint.columns.map(c => this.quoteIdentifier(c)).join(', ')}) REFERENCES ${this.quoteIdentifier(constraint.foreignKey.table)} (${this.quoteIdentifier(constraint.foreignKey.column)}) ON DELETE ${onDelete} ON UPDATE ${onUpdate}`;
              }
              break;
            case 'CHECK':
              if (constraint.check) {
                constraintDef = `CHECK (${constraint.check})`;
              }
              break;
          }

          if (constraintDef) {
            queries.push(
              `ALTER TABLE ${this.quoteIdentifier(tableName)} ADD CONSTRAINT ${this.quoteIdentifier(constraintName)} ${constraintDef}`
            );
          }
        }
      }

      // Drop constraints
      if (options.dropConstraints && options.dropConstraints.length > 0) {
        for (const constraintName of options.dropConstraints) {
          queries.push(
            `ALTER TABLE ${this.quoteIdentifier(tableName)} DROP CONSTRAINT ${this.quoteIdentifier(constraintName)}`
          );
        }
      }

      if (queries.length === 0) {
        return {
          success: false,
          message: 'No alterations specified',
        };
      }

      // Execute all queries in a transaction
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (const query of queries) {
          await client.query(query);
        }
        await client.query('COMMIT');
        
        return {
          success: true,
          message: `Table '${tableName}' altered successfully`,
          query: queries.join('; '),
        };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      return {
        success: false,
        message: `Failed to alter table '${options.tableName}'`,
        error: error as Error,
      };
    }
  }

  /**
   * Drops a table
   */
  async dropTable(tableName: string, ifExists: boolean = true): Promise<DbOperationResult> {
    try {
      const ifExistsClause = ifExists ? 'IF EXISTS' : '';
      const query = `DROP TABLE ${ifExistsClause} ${this.quoteIdentifier(tableName)}`;
      
      await pool.query(query);
      
      return {
        success: true,
        message: `Table '${tableName}' dropped successfully`,
        query,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to drop table '${tableName}'`,
        error: error as Error,
      };
    }
  }

  /**
   * Checks if a table exists
   */
  async tableExists(tableName: string): Promise<boolean> {
    try {
      const result = await pool.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`,
        [tableName]
      );
      return result.rows[0]?.exists ?? false;
    } catch (error) {
      console.error('Error checking table existence:', error);
      return false;
    }
  }

  /**
   * Gets the structure of a table
   */
  async getTableStructure(tableName: string): Promise<any> {
    try {
      const result = await pool.query(
        `SELECT 
          column_name,
          data_type,
          character_maximum_length,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' 
        AND table_name = $1
        ORDER BY ordinal_position`,
        [tableName]
      );
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to get table structure: ${(error as Error).message}`);
    }
  }

  /**
   * Executes a raw SQL query
   */
  async executeQuery(query: string, params?: any[]): Promise<any> {
    try {
      const result = await pool.query(query, params);
      return {
        success: true,
        rows: result.rows,
        rowCount: result.rowCount,
      };
    } catch (error) {
      return {
        success: false,
        error: error as Error,
      };
    }
  }

  /**
   * Builds a CREATE TABLE query from a table definition
   */
  private buildCreateTableQuery(definition: TableDefinition): string {
    const ifNotExists = definition.ifNotExists ? 'IF NOT EXISTS' : '';
    const columns = definition.columns.map(col => this.buildColumnDefinition(col)).join(', ');
    
    // Extract primary key columns
    const primaryKeyColumns = definition.columns
      .filter(col => col.primaryKey)
      .map(col => col.name);

    let primaryKeyClause = '';
    if (primaryKeyColumns.length > 0) {
      primaryKeyClause = `, PRIMARY KEY (${primaryKeyColumns.map(c => this.quoteIdentifier(c)).join(', ')})`;
    }

    return `CREATE TABLE ${ifNotExists} ${this.quoteIdentifier(definition.name)} (${columns}${primaryKeyClause})`;
  }

  /**
   * Builds a column definition string
   */
  private buildColumnDefinition(column: ColumnDefinition): string {
    const typeStr = this.getTypeString(column.type, column.length);
    const parts: string[] = [this.quoteIdentifier(column.name), typeStr];

    // SERIAL and BIGSERIAL types automatically include NOT NULL and auto-increment
    const isSerialType = column.type === 'SERIAL' || column.type === 'BIGSERIAL';

    if (!isSerialType) {
      if (column.primaryKey && !column.nullable) {
        parts.push('NOT NULL');
      } else if (!column.nullable) {
        parts.push('NOT NULL');
      }

      if (column.default !== undefined) {
        parts.push(`DEFAULT ${this.formatDefaultValue(column.default)}`);
      }
    }

    if (column.unique) {
      parts.push('UNIQUE');
    }

    // Foreign key is handled separately in constraints
    if (column.foreignKey) {
      const onDelete = column.foreignKey.onDelete || 'NO ACTION';
      const onUpdate = column.foreignKey.onUpdate || 'NO ACTION';
      parts.push(
        `REFERENCES ${this.quoteIdentifier(column.foreignKey.table)} (${this.quoteIdentifier(column.foreignKey.column)}) ON DELETE ${onDelete} ON UPDATE ${onUpdate}`
      );
    }

    return parts.join(' ');
  }

  /**
   * Gets the SQL type string for a column type
   */
  private getTypeString(type: ColumnType, length?: number): string {
    if (type === 'VARCHAR' && length) {
      return `VARCHAR(${length})`;
    }
    // SERIAL and BIGSERIAL don't need length parameter
    if (type === 'SERIAL' || type === 'BIGSERIAL') {
      return type;
    }
    return type;
  }

  /**
   * Formats a default value for SQL
   */
  private formatDefaultValue(value: string | number | boolean | null): string {
    if (value === null) {
      return 'NULL';
    }
    if (typeof value === 'string') {
      // Check if it's a SQL function call
      if (value.toUpperCase().startsWith('NOW()') || 
          value.toUpperCase().startsWith('CURRENT_TIMESTAMP') ||
          value.toUpperCase().startsWith('UUID_GENERATE_V4()')) {
        return value;
      }
      return `'${value.replace(/'/g, "''")}'`;
    }
    if (typeof value === 'boolean') {
      return value ? 'TRUE' : 'FALSE';
    }
    return String(value);
  }

  /**
   * Quotes an identifier to prevent SQL injection
   */
  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replace(/"/g, '""')}"`;
  }
}

// Export a singleton instance
const dbAgent = new DatabaseAgent();
export = dbAgent;

