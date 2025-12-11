/**
 * Database column types supported by PostgreSQL
 */
export type ColumnType =
  | 'VARCHAR'
  | 'TEXT'
  | 'INTEGER'
  | 'BIGINT'
  | 'SMALLINT'
  | 'SERIAL'
  | 'BIGSERIAL'
  | 'DECIMAL'
  | 'NUMERIC'
  | 'REAL'
  | 'DOUBLE PRECISION'
  | 'BOOLEAN'
  | 'DATE'
  | 'TIME'
  | 'TIMESTAMP'
  | 'TIMESTAMPTZ'
  | 'JSON'
  | 'JSONB'
  | 'UUID'
  | 'BYTEA';

/**
 * Column definition for table creation
 */
export interface ColumnDefinition {
  name: string;
  type: ColumnType;
  length?: number; // For VARCHAR
  nullable?: boolean;
  default?: string | number | boolean;
  primaryKey?: boolean;
  unique?: boolean;
  foreignKey?: {
    table: string;
    column: string;
    onDelete?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
    onUpdate?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
  };
}

/**
 * Table definition for creation
 */
export interface TableDefinition {
  name: string;
  columns: ColumnDefinition[];
  ifNotExists?: boolean;
}

/**
 * Options for altering a table
 */
export interface AlterTableOptions {
  tableName: string;
  addColumns?: ColumnDefinition[];
  dropColumns?: string[];
  alterColumns?: Array<{
    name: string;
    type?: ColumnType;
    length?: number;
    nullable?: boolean;
    default?: string | number | boolean | null;
    dropDefault?: boolean;
  }>;
  renameColumn?: {
    oldName: string;
    newName: string;
  };
  addConstraints?: Array<{
    type: 'PRIMARY KEY' | 'UNIQUE' | 'FOREIGN KEY' | 'CHECK';
    columns?: string[];
    name?: string;
    foreignKey?: {
      table: string;
      column: string;
      onDelete?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
      onUpdate?: 'CASCADE' | 'SET NULL' | 'RESTRICT' | 'NO ACTION';
    };
    check?: string; // SQL expression for CHECK constraint
  }>;
  dropConstraints?: string[]; // Constraint names to drop
}

/**
 * Result of a database operation
 */
export interface DbOperationResult {
  success: boolean;
  message: string;
  error?: Error;
  query?: string;
}

