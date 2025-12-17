import cors = require('cors');
import dotenv = require('dotenv');
import express = require('express');
import bcrypt = require('bcrypt');
import pool = require('./db');
import dbAgent = require('./dbAgent');

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT now() as current_time');
    res.json({ status: 'ok', dbTime: rows[0]?.current_time ?? null });
  } catch (err) {
    console.error('healthcheck failed', err);
    res.status(500).json({ status: 'error', message: 'Database unreachable' });
  }
});

// Database agent endpoints
app.post('/db/create-table', async (req, res) => {
  try {
    const result = await dbAgent.createTable(req.body);
    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: (error as Error).message,
    });
  }
});

app.post('/db/alter-table', async (req, res) => {
  try {
    const result = await dbAgent.alterTable(req.body);
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: (error as Error).message,
    });
  }
});

app.delete('/db/drop-table/:tableName', async (req, res) => {
  try {
    const { tableName } = req.params;
    const ifExists = req.query.ifExists !== 'false';
    const result = await dbAgent.dropTable(tableName, ifExists);
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: (error as Error).message,
    });
  }
});

app.get('/db/table-exists/:tableName', async (req, res) => {
  try {
    const { tableName } = req.params;
    const exists = await dbAgent.tableExists(tableName);
    res.json({ tableName, exists });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: (error as Error).message,
    });
  }
});

app.get('/db/table-structure/:tableName', async (req, res) => {
  try {
    const { tableName } = req.params;
    const structure = await dbAgent.getTableStructure(tableName);
    res.json({ tableName, structure });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: (error as Error).message,
    });
  }
});

app.post('/db/execute-query', async (req, res) => {
  try {
    const { query, params } = req.body;
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Query is required',
      });
    }
    const result = await dbAgent.executeQuery(query, params);
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: (error as Error).message,
    });
  }
});

// Authentication endpoints
app.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    // Find user by loginName
    const { rows } = await pool.query(
      'SELECT id, "loginName", "firstName", "lastName", email, password, site_id FROM users WHERE "loginName" = $1',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const user = rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    // Return user data (excluding password)
    const { password: _, ...userWithoutPassword } = user;
    res.json({
      message: 'Login successful',
      user: userWithoutPassword,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'An error occurred during login' });
  }
});

// Sites endpoints
app.get('/sites', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, key, name, color FROM sites ORDER BY name ASC'
    );
    res.json(rows);
  } catch (err) {
    console.error('failed to fetch sites', err);
    res.status(500).json({ message: 'Unable to load sites' });
  }
});

app.get('/sites/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      'SELECT id, key, name, color FROM sites WHERE id = $1',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Site not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('failed to fetch site', err);
    res.status(500).json({ message: 'Unable to load site' });
  }
});

app.put('/sites/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { key, name, color } = req.body;

    if (!key || !name || !color) {
      return res.status(400).json({ message: 'Key, name, and color are required' });
    }

    const { rows } = await pool.query(
      'UPDATE sites SET key = $1, name = $2, color = $3 WHERE id = $4 RETURNING id, key, name, color',
      [key, name, color, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Site not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('failed to update site', err);
    res.status(500).json({ message: 'Unable to update site' });
  }
});

app.post('/sites', async (req, res) => {
  try {
    const { key, name, color } = req.body;

    if (!key || !name || !color) {
      return res.status(400).json({ message: 'Key, name, and color are required' });
    }

    const { rows } = await pool.query(
      'INSERT INTO sites (key, name, color) VALUES ($1, $2, $3) RETURNING id, key, name, color',
      [key, name, color]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('failed to create site', err);
    res.status(500).json({ message: 'Unable to create site' });
  }
});

app.delete('/sites/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      'DELETE FROM sites WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Site not found' });
    }

    res.json({ message: 'Site deleted successfully' });
  } catch (err) {
    console.error('failed to delete site', err);
    res.status(500).json({ message: 'Unable to delete site' });
  }
});

// Create users_sites junction table if it doesn't exist and migrate existing data
pool.query(`
  CREATE TABLE IF NOT EXISTS users_sites (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, site_id)
  )
`).then(() => {
  // Migrate existing users with site_id to the junction table
  return pool.query(`
    INSERT INTO users_sites (user_id, site_id)
    SELECT id, site_id FROM users WHERE site_id IS NOT NULL
    ON CONFLICT (user_id, site_id) DO NOTHING
  `);
}).then(() => {
  // Make site_id nullable in users table if it exists and is not nullable
  return pool.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'site_id' AND is_nullable = 'NO'
      ) THEN
        ALTER TABLE users ALTER COLUMN site_id DROP NOT NULL;
      END IF;
    END $$;
  `);
}).catch((err) => {
  console.log('users_sites table setup/migration:', err.message);
});

// Create tasks table if it doesn't exist
pool.query(`
  CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`).then(() => {
  console.log('✓ Tasks table ready');
}).catch((err) => {
  console.log('tasks table setup/migration:', err.message);
});

// Users endpoints
app.get('/users', async (_req, res) => {
  try {
    const { rows: userRows } = await pool.query(
      `SELECT u.id, u."loginName", u."firstName", u."lastName", u.email
       FROM users u
       ORDER BY u."lastName" ASC, u."firstName" ASC`
    );

    // Fetch sites for each user
    const usersWithSites = await Promise.all(
      userRows.map(async (user) => {
        const { rows: siteRows } = await pool.query(
          `SELECT s.id, s.key, s.name, s.color
           FROM sites s
           INNER JOIN users_sites us ON s.id = us.site_id
           WHERE us.user_id = $1
           ORDER BY s.name ASC`,
          [user.id]
        );
        return {
          ...user,
          site_ids: siteRows.map((s) => s.id),
          sites: siteRows,
        };
      })
    );

    res.json(usersWithSites);
  } catch (err) {
    console.error('failed to fetch users', err);
    res.status(500).json({ message: 'Unable to load users' });
  }
});

app.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: userRows } = await pool.query(
      `SELECT u.id, u."loginName", u."firstName", u."lastName", u.email
       FROM users u
       WHERE u.id = $1`,
      [id]
    );
    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { rows: siteRows } = await pool.query(
      `SELECT s.id, s.key, s.name, s.color
       FROM sites s
       INNER JOIN users_sites us ON s.id = us.site_id
       WHERE us.user_id = $1
       ORDER BY s.name ASC`,
      [id]
    );

    res.json({
      ...userRows[0],
      site_ids: siteRows.map((s) => s.id),
      sites: siteRows,
    });
  } catch (err) {
    console.error('failed to fetch user', err);
    res.status(500).json({ message: 'Unable to load user' });
  }
});

app.post('/users', async (req, res) => {
  try {
    const { loginName, firstName, lastName, email, password, site_ids } = req.body;

    if (!loginName || !firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'All fields except sites are required' });
    }

    if (!site_ids || !Array.isArray(site_ids) || site_ids.length === 0) {
      return res.status(400).json({ message: 'At least one site is required' });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Start transaction
    await pool.query('BEGIN');

    try {
      // Create user (without site_id since we're using junction table)
      const { rows } = await pool.query(
        `INSERT INTO users ("loginName", "firstName", "lastName", email, password)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, "loginName", "firstName", "lastName", email`,
        [loginName, firstName, lastName, email, hashedPassword]
      );

      const userId = rows[0].id;

      // Insert into junction table
      for (const siteId of site_ids) {
        await pool.query(
          'INSERT INTO users_sites (user_id, site_id) VALUES ($1, $2)',
          [userId, siteId]
        );
      }

      await pool.query('COMMIT');

      // Fetch user with sites
      const { rows: siteRows } = await pool.query(
        `SELECT s.id, s.key, s.name, s.color
         FROM sites s
         INNER JOIN users_sites us ON s.id = us.site_id
         WHERE us.user_id = $1
         ORDER BY s.name ASC`,
        [userId]
      );

      res.status(201).json({
        ...rows[0],
        site_ids: siteRows.map((s) => s.id),
        sites: siteRows,
      });
    } catch (err) {
      await pool.query('ROLLBACK');
      throw err;
    }
  } catch (err: any) {
    console.error('failed to create user', err);
    if (err.code === '23505') { // Unique violation
      return res.status(400).json({ message: 'Login name or email already exists' });
    }
    if (err.code === '23503') { // Foreign key violation
      return res.status(400).json({ message: 'One or more selected sites do not exist' });
    }
    if (err.code === '23502') { // Not null violation
      return res.status(400).json({ message: `Required field missing: ${err.column || 'unknown'}` });
    }
    const errorMessage = err.message || 'Unable to create user';
    console.error('Error details:', err);
    res.status(500).json({ message: errorMessage });
  }
});

app.put('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { loginName, firstName, lastName, email, site_ids, password } = req.body;

    // Check if user is admin
    const { rows: userRows } = await pool.query(
      'SELECT "loginName" FROM users WHERE id = $1',
      [id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (userRows[0].loginName === 'admin') {
      return res.status(403).json({ message: 'Admin user cannot be edited' });
    }

    if (!loginName || !firstName || !lastName || !email) {
      return res.status(400).json({ message: 'All fields except password and sites are required' });
    }

    if (!site_ids || !Array.isArray(site_ids) || site_ids.length === 0) {
      return res.status(400).json({ message: 'At least one site is required' });
    }

    await pool.query('BEGIN');

    try {
      let query: string;
      let params: any[];

      if (password) {
        // Hash the password if provided
        const hashedPassword = await bcrypt.hash(password, 10);
        query = `UPDATE users SET "loginName" = $1, "firstName" = $2, "lastName" = $3, email = $4, password = $5
                 WHERE id = $6
                 RETURNING id, "loginName", "firstName", "lastName", email`;
        params = [loginName, firstName, lastName, email, hashedPassword, id];
      } else {
        query = `UPDATE users SET "loginName" = $1, "firstName" = $2, "lastName" = $3, email = $4
                 WHERE id = $5
                 RETURNING id, "loginName", "firstName", "lastName", email`;
        params = [loginName, firstName, lastName, email, id];
      }

      const { rows } = await pool.query(query, params);

      if (rows.length === 0) {
        await pool.query('ROLLBACK');
        return res.status(404).json({ message: 'User not found' });
      }

      // Update junction table - delete existing and insert new
      await pool.query('DELETE FROM users_sites WHERE user_id = $1', [id]);
      for (const siteId of site_ids) {
        await pool.query(
          'INSERT INTO users_sites (user_id, site_id) VALUES ($1, $2)',
          [id, siteId]
        );
      }

      await pool.query('COMMIT');

      // Fetch user with sites
      const { rows: siteRows } = await pool.query(
        `SELECT s.id, s.key, s.name, s.color
         FROM sites s
         INNER JOIN users_sites us ON s.id = us.site_id
         WHERE us.user_id = $1
         ORDER BY s.name ASC`,
        [id]
      );

      res.json({
        ...rows[0],
        site_ids: siteRows.map((s) => s.id),
        sites: siteRows,
      });
    } catch (err) {
      await pool.query('ROLLBACK');
      throw err;
    }
  } catch (err: any) {
    console.error('failed to update user', err);
    if (err.code === '23505') { // Unique violation
      return res.status(400).json({ message: 'Login name or email already exists' });
    }
    res.status(500).json({ message: 'Unable to update user' });
  }
});

app.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user is admin
    const { rows: userRows } = await pool.query(
      'SELECT "loginName" FROM users WHERE id = $1',
      [id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (userRows[0].loginName === 'admin') {
      return res.status(403).json({ message: 'Admin user cannot be deleted' });
    }

    const { rows } = await pool.query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );

    res.json({ message: 'User deleted successfully' });
  } catch (err: any) {
    console.error('failed to delete user', err);
    if (err.code === '23503') { // Foreign key violation
      return res.status(400).json({ message: 'Cannot delete user due to existing references' });
    }
    res.status(500).json({ message: 'Unable to delete user' });
  }
});

// Existing task endpoints
app.get('/tasks', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, title, status, created_at, updated_at FROM tasks ORDER BY created_at DESC LIMIT 50'
    );
    res.json(rows);
  } catch (err) {
    console.error('failed to fetch tasks', err);
    res.status(500).json({ message: 'Unable to load tasks' });
  }
});

app.post('/tasks', async (req, res) => {
  const { title, status = 'open' } = req.body;
  if (!title?.trim()) {
    return res.status(400).json({ message: 'title is required' });
  }
  try {
    const { rows } = await pool.query(
      'INSERT INTO tasks (title, status) VALUES ($1, $2) RETURNING id, title, status, created_at, updated_at',
      [title.trim(), status]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('failed to create task', err);
    res.status(500).json({ message: 'Unable to create task' });
  }
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

