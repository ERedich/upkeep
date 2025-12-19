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

// Middleware to extract user site_ids from request headers
// Returns null if user is admin (full access) or if no user ID provided
// Returns empty array if user has no sites assigned
// Returns array of site_ids if user has sites assigned
const getUserSiteIds = async (req: express.Request): Promise<number[] | null> => {
  try {
    const userId = req.headers['x-user-id'] as string;
    if (!userId) {
      return null;
    }

    // Check if user is admin - admin gets full access (null = no filtering)
    const { rows: userRows } = await pool.query(
      'SELECT "loginName" FROM users WHERE id = $1',
      [parseInt(userId)]
    );

    if (userRows.length > 0 && userRows[0].loginName === 'admin') {
      return null; // null means no filtering (full access)
    }

    const { rows } = await pool.query(
      `SELECT s.id
       FROM sites s
       INNER JOIN users_sites us ON s.id = us.site_id
       WHERE us.user_id = $1`,
      [parseInt(userId)]
    );

    return rows.map((row: any) => row.id);
  } catch (error) {
    console.error('Error getting user site_ids:', error);
    return null;
  }
};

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
      'SELECT id, "loginName", "firstName", "lastName", email, password FROM users WHERE "loginName" = $1',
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

    // Fetch user's site_ids from junction table
    const { rows: siteRows } = await pool.query(
      `SELECT s.id, s.key, s.name, s.color
       FROM sites s
       INNER JOIN users_sites us ON s.id = us.site_id
       WHERE us.user_id = $1
       ORDER BY s.name ASC`,
      [user.id]
    );

    const site_ids = siteRows.map((s: any) => s.id);

    // Return user data (excluding password) with site_ids
    const { password: _, ...userWithoutPassword } = user;
    res.json({
      message: 'Login successful',
      user: {
        ...userWithoutPassword,
        site_ids: site_ids,
        sites: siteRows,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'An error occurred during login' });
  }
});

// Sites endpoints
app.get('/sites', async (req, res) => {
  try {
    const userSiteIds = await getUserSiteIds(req);
    const allSites = req.query.all === 'true'; // Allow bypassing filter for user management
    
    let query = 'SELECT id, key, name, color, "createdBy", "createdOn", "updatedBy", "updatedOn" FROM sites';
    let params: any[] = [];
    
    // If all=true is requested, show all sites (for user management)
    // Otherwise, filter by user's site access
    if (!allSites && userSiteIds && userSiteIds.length > 0) {
      query += ' WHERE id = ANY($1)';
      params.push(userSiteIds);
    }
    
    query += ' ORDER BY name ASC';
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('failed to fetch sites', err);
    res.status(500).json({ message: 'Unable to load sites' });
  }
});

app.get('/sites/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userSiteIds = await getUserSiteIds(req);
    
    let query = 'SELECT id, key, name, color, "createdBy", "createdOn", "updatedBy", "updatedOn" FROM sites WHERE id = $1';
    let params: any[] = [id];
    
    if (userSiteIds && userSiteIds.length > 0) {
      query += ' AND id = ANY($2)';
      params.push(userSiteIds);
    }
    
    const { rows } = await pool.query(query, params);
    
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
    const userSiteIds = await getUserSiteIds(req);

    if (!key || !name || !color) {
      return res.status(400).json({ message: 'Key, name, and color are required' });
    }

    // Check if user has access to this site
    if (userSiteIds && userSiteIds.length > 0 && !userSiteIds.includes(parseInt(id))) {
      return res.status(403).json({ message: 'You do not have permission to update this site' });
    }

    const updatingUserId = req.headers['x-user-id'] as string;
    const updatedBy = updatingUserId ? parseInt(updatingUserId) : null;
    
    const { rows } = await pool.query(
      'UPDATE sites SET key = $1, name = $2, color = $3, "updatedBy" = $4, "updatedOn" = CURRENT_TIMESTAMP WHERE id = $5 RETURNING id, key, name, color, "createdBy", "createdOn", "updatedBy", "updatedOn"',
      [key, name, color, updatedBy, id]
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
    const userSiteIds = await getUserSiteIds(req);

    if (!key || !name || !color) {
      return res.status(400).json({ message: 'Key, name, and color are required' });
    }

    // Note: Site creation might be restricted to admin users only
    // For now, we allow it but you may want to add admin check here

    const creatingUserId = req.headers['x-user-id'] as string;
    const createdBy = creatingUserId ? parseInt(creatingUserId) : null;

    const { rows } = await pool.query(
      'INSERT INTO sites (key, name, color, "createdBy", "createdOn") VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP) RETURNING id, key, name, color, "createdBy", "createdOn", "updatedBy", "updatedOn"',
      [key, name, color, createdBy]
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
    const userSiteIds = await getUserSiteIds(req);

    // Check if user has access to this site
    if (userSiteIds && userSiteIds.length > 0 && !userSiteIds.includes(parseInt(id))) {
      return res.status(403).json({ message: 'You do not have permission to delete this site' });
    }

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

// Create costcenter table if it doesn't exist
pool.query(`
  CREATE TABLE IF NOT EXISTS costcenter (
    id SERIAL PRIMARY KEY,
    key TEXT NOT NULL,
    name TEXT NOT NULL,
    remark TEXT,
    site_id INTEGER NOT NULL REFERENCES sites(id) ON DELETE RESTRICT ON UPDATE CASCADE
  )
`).then(() => {
  console.log('✓ Costcenter table ready');
}).catch((err) => {
  console.log('costcenter table setup/migration:', err.message);
});

// Users endpoints
app.get('/users', async (req, res) => {
  try {
    const userSiteIds = await getUserSiteIds(req);
    
    let query = `SELECT DISTINCT u.id, u."loginName", u."firstName", u."lastName", u.email, u.site_id, u."createdBy", u."createdOn", u."updatedBy", u."updatedOn"
       FROM users u`;
    let params: any[] = [];
    
    if (userSiteIds && userSiteIds.length > 0) {
      query += ` INNER JOIN users_sites us ON u.id = us.user_id
       WHERE us.site_id = ANY($1)`;
      params.push(userSiteIds);
    }
    
    query += ` ORDER BY u."lastName" ASC, u."firstName" ASC`;
    
    const { rows: userRows } = await pool.query(query, params);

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
          site_id: user.site_id || null,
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
    const userSiteIds = await getUserSiteIds(req);
    
    let query = `SELECT u.id, u."loginName", u."firstName", u."lastName", u.email, u.site_id, u."createdBy", u."createdOn", u."updatedBy", u."updatedOn"
       FROM users u`;
    let params: any[] = [];
    
    if (userSiteIds && userSiteIds.length > 0) {
      query += ` INNER JOIN users_sites us ON u.id = us.user_id
       WHERE u.id = $1 AND us.site_id = ANY($2)`;
      params = [id, userSiteIds];
    } else {
      query += ` WHERE u.id = $1`;
      params = [id];
    }
    
    const { rows: userRows } = await pool.query(query, params);
    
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
      site_id: userRows[0].site_id || null,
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
    const { loginName, firstName, lastName, email, password, site_ids, site_id } = req.body;
    const userSiteIds = await getUserSiteIds(req);
    const creatingUserId = req.headers['x-user-id'] as string;

    if (!loginName || !firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: 'All fields except sites are required' });
    }

    if (!site_ids || !Array.isArray(site_ids) || site_ids.length === 0) {
      return res.status(400).json({ message: 'At least one site is required' });
    }

    // Get creating user's site_id to use as default if not provided
    let defaultSiteId: number | null = null;
    if (creatingUserId) {
      const { rows: creatingUserRows } = await pool.query(
        'SELECT site_id FROM users WHERE id = $1',
        [parseInt(creatingUserId)]
      );
      if (creatingUserRows.length > 0 && creatingUserRows[0].site_id) {
        defaultSiteId = creatingUserRows[0].site_id;
      }
    }
    
    // If no default from creating user, use site_id 1, or first available site
    if (!defaultSiteId) {
      const { rows: site1Rows } = await pool.query('SELECT id FROM sites WHERE id = 1');
      if (site1Rows.length > 0) {
        defaultSiteId = 1;
      } else {
        // Fallback to first available site
        const { rows: firstSiteRows } = await pool.query('SELECT id FROM sites ORDER BY id ASC LIMIT 1');
        if (firstSiteRows.length > 0) {
          defaultSiteId = firstSiteRows[0].id;
        }
      }
    }

    // Determine final site_id: use provided (if explicitly set), or default from creating user, or fail if still null
    // If site_id is undefined (not provided), use defaultSiteId from creating user
    // If site_id is explicitly null or a number, use that value
    const finalSiteId = site_id !== undefined ? (site_id || null) : defaultSiteId;
    if (!finalSiteId) {
      return res.status(400).json({ message: 'Default Site is required and could not be determined' });
    }

    // Verify user has access to all sites they're trying to assign
    if (userSiteIds && userSiteIds.length > 0) {
      const invalidSites = site_ids.filter((siteId: number) => !userSiteIds.includes(siteId));
      if (invalidSites.length > 0) {
        return res.status(403).json({ message: 'You do not have permission to assign users to these sites' });
      }
      
      // Verify site_id
      if (!userSiteIds.includes(finalSiteId)) {
        return res.status(403).json({ message: 'You do not have permission to assign this default site' });
      }
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Start transaction
    await pool.query('BEGIN');

    try {
      // Create user with site_id and audit fields
      const createdBy = creatingUserId ? parseInt(creatingUserId) : null;
      const { rows } = await pool.query(
        `INSERT INTO users ("loginName", "firstName", "lastName", email, password, site_id, "createdBy", "createdOn")
         VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
         RETURNING id, "loginName", "firstName", "lastName", email, site_id, "createdBy", "createdOn"`,
        [loginName, firstName, lastName, email, hashedPassword, finalSiteId, createdBy]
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
    const { loginName, firstName, lastName, email, site_ids, password, site_id } = req.body;
    const userSiteIds = await getUserSiteIds(req);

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

    // Check if current user has access to the user being edited
    if (userSiteIds && userSiteIds.length > 0) {
      const { rows: existingSiteRows } = await pool.query(
        `SELECT site_id FROM users_sites WHERE user_id = $1`,
        [id]
      );
      const existingSiteIds = existingSiteRows.map((r: any) => r.site_id);
      const hasAccess = existingSiteIds.some((siteId: number) => userSiteIds.includes(siteId));
      
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have permission to edit this user' });
      }
      
      // Verify user has access to all sites they're trying to assign
      const invalidSites = site_ids.filter((siteId: number) => !userSiteIds.includes(siteId));
      if (invalidSites.length > 0) {
        return res.status(403).json({ message: 'You do not have permission to assign users to these sites' });
      }
      
      // Verify site_id if provided
      if (site_id && !userSiteIds.includes(site_id)) {
        return res.status(403).json({ message: 'You do not have permission to assign this default site' });
      }
    }

    await pool.query('BEGIN');

    try {
      let query: string;
      let params: any[];

      const updatingUserId = req.headers['x-user-id'] as string;
      const updatedBy = updatingUserId ? parseInt(updatingUserId) : null;

      if (password) {
        // Hash the password if provided
        const hashedPassword = await bcrypt.hash(password, 10);
        query = `UPDATE users SET "loginName" = $1, "firstName" = $2, "lastName" = $3, email = $4, password = $5, site_id = $6, "updatedBy" = $7, "updatedOn" = CURRENT_TIMESTAMP
                 WHERE id = $8
                 RETURNING id, "loginName", "firstName", "lastName", email, site_id, "createdBy", "createdOn", "updatedBy", "updatedOn"`;
        params = [loginName, firstName, lastName, email, hashedPassword, site_id || null, updatedBy, id];
      } else {
        query = `UPDATE users SET "loginName" = $1, "firstName" = $2, "lastName" = $3, email = $4, site_id = $5, "updatedBy" = $6, "updatedOn" = CURRENT_TIMESTAMP
                 WHERE id = $7
                 RETURNING id, "loginName", "firstName", "lastName", email, site_id, "createdBy", "createdOn", "updatedBy", "updatedOn"`;
        params = [loginName, firstName, lastName, email, site_id || null, updatedBy, id];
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
        site_id: rows[0].site_id || null,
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
    const userSiteIds = await getUserSiteIds(req);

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

    // Check if current user has access to the user being deleted
    if (userSiteIds && userSiteIds.length > 0) {
      const { rows: existingSiteRows } = await pool.query(
        `SELECT site_id FROM users_sites WHERE user_id = $1`,
        [id]
      );
      const existingSiteIds = existingSiteRows.map((r: any) => r.site_id);
      const hasAccess = existingSiteIds.some((siteId: number) => userSiteIds.includes(siteId));
      
      if (!hasAccess) {
        return res.status(403).json({ message: 'You do not have permission to delete this user' });
      }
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

// Costcenter endpoints
app.get('/costcenters', async (req, res) => {
  try {
    const userSiteIds = await getUserSiteIds(req);
    
    let query = `SELECT c.id, c.key, c.name, c.remark, c.site_id, c."createdBy", c."createdOn", c."updatedBy", c."updatedOn", s.name as site_name, s.key as site_key
       FROM costcenter c
       LEFT JOIN sites s ON c.site_id = s.id`;
    let params: any[] = [];
    
    if (userSiteIds && userSiteIds.length > 0) {
      query += ' WHERE c.site_id = ANY($1)';
      params.push(userSiteIds);
    }
    
    query += ' ORDER BY c.name ASC';
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('failed to fetch costcenters', err);
    res.status(500).json({ message: 'Unable to load costcenters' });
  }
});

app.get('/costcenters/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userSiteIds = await getUserSiteIds(req);
    
    let query = `SELECT c.id, c.key, c.name, c.remark, c.site_id, c."createdBy", c."createdOn", c."updatedBy", c."updatedOn", s.name as site_name, s.key as site_key
       FROM costcenter c
       LEFT JOIN sites s ON c.site_id = s.id
       WHERE c.id = $1`;
    let params: any[] = [id];
    
    if (userSiteIds && userSiteIds.length > 0) {
      query += ' AND c.site_id = ANY($2)';
      params.push(userSiteIds);
    }
    
    const { rows } = await pool.query(query, params);
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Costcenter not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('failed to fetch costcenter', err);
    res.status(500).json({ message: 'Unable to load costcenter' });
  }
});

app.post('/costcenters', async (req, res) => {
  try {
    const { key, name, remark, site_id } = req.body;
    const userSiteIds = await getUserSiteIds(req);

    if (!key || !name || !site_id) {
      return res.status(400).json({ message: 'Key, name, and site_id are required' });
    }

    // Verify user has access to the site_id they're trying to assign
    if (userSiteIds && userSiteIds.length > 0 && !userSiteIds.includes(site_id)) {
      return res.status(403).json({ message: 'You do not have permission to create costcenters for this site' });
    }

    const creatingUserId = req.headers['x-user-id'] as string;
    const createdBy = creatingUserId ? parseInt(creatingUserId) : null;

    const { rows } = await pool.query(
      'INSERT INTO costcenter (key, name, remark, site_id, "createdBy", "createdOn") VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP) RETURNING id, key, name, remark, site_id, "createdBy", "createdOn", "updatedBy", "updatedOn"',
      [key, name, remark || null, site_id, createdBy]
    );

    res.status(201).json(rows[0]);
  } catch (err: any) {
    console.error('failed to create costcenter', err);
    if (err.code === '23503') {
      return res.status(400).json({ message: 'Selected site does not exist' });
    }
    res.status(500).json({ message: 'Unable to create costcenter' });
  }
});

app.put('/costcenters/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { key, name, remark, site_id } = req.body;
    const userSiteIds = await getUserSiteIds(req);

    if (!key || !name || !site_id) {
      return res.status(400).json({ message: 'Key, name, and site_id are required' });
    }

    // Check if user has access to the existing costcenter
    if (userSiteIds && userSiteIds.length > 0) {
      const { rows: existingRows } = await pool.query(
        'SELECT site_id FROM costcenter WHERE id = $1',
        [id]
      );
      
      if (existingRows.length === 0) {
        return res.status(404).json({ message: 'Costcenter not found' });
      }
      
      if (!userSiteIds.includes(existingRows[0].site_id)) {
        return res.status(403).json({ message: 'You do not have permission to update this costcenter' });
      }
      
      // Verify user has access to the new site_id
      if (!userSiteIds.includes(site_id)) {
        return res.status(403).json({ message: 'You do not have permission to assign costcenters to this site' });
      }
    }

    const updatingUserId = req.headers['x-user-id'] as string;
    const updatedBy = updatingUserId ? parseInt(updatingUserId) : null;

    const { rows } = await pool.query(
      'UPDATE costcenter SET key = $1, name = $2, remark = $3, site_id = $4, "updatedBy" = $5, "updatedOn" = CURRENT_TIMESTAMP WHERE id = $6 RETURNING id, key, name, remark, site_id, "createdBy", "createdOn", "updatedBy", "updatedOn"',
      [key, name, remark || null, site_id, updatedBy, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Costcenter not found' });
    }

    res.json(rows[0]);
  } catch (err: any) {
    console.error('failed to update costcenter', err);
    if (err.code === '23503') {
      return res.status(400).json({ message: 'Selected site does not exist' });
    }
    res.status(500).json({ message: 'Unable to update costcenter' });
  }
});

app.delete('/costcenters/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      'DELETE FROM costcenter WHERE id = $1 RETURNING id',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Costcenter not found' });
    }

    res.json({ message: 'Costcenter deleted successfully' });
  } catch (err: any) {
    console.error('failed to delete costcenter', err);
    if (err.code === '23503') {
      return res.status(400).json({ message: 'Cannot delete costcenter due to existing references' });
    }
    res.status(500).json({ message: 'Unable to delete costcenter' });
  }
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

