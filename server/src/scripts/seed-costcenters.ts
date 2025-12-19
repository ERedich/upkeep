import dotenv = require('dotenv');
import pool = require('../db');

dotenv.config();

async function seedCostCenters() {
  try {
    // Get first site_id from sites table
    const siteResult = await pool.query('SELECT id FROM sites LIMIT 1');
    
    if (siteResult.rows.length === 0) {
      console.log('✗ No sites found. Please create at least one site first.');
      process.exit(1);
    }

    const siteId = siteResult.rows[0].id;
    console.log(`Using site_id: ${siteId}`);

    // Clear existing costcenters if they exist
    const existingCount = await pool.query('SELECT COUNT(*) as count FROM costcenter');
    if (parseInt(existingCount.rows[0].count) > 0) {
      console.log(`Found ${existingCount.rows[0].count} existing costcenters. Clearing them...`);
      await pool.query('DELETE FROM costcenter');
      console.log('✓ Cleared existing costcenters');
    }

    // Dummy costcenters data
    const costCenters = [
      { key: 'CC001', name: 'Production', remark: 'Main production cost center', site_id: siteId },
      { key: 'CC002', name: 'Maintenance', remark: 'Maintenance and repairs', site_id: siteId },
      { key: 'CC003', name: 'Administration', remark: 'Administrative overhead', site_id: siteId },
      { key: 'CC004', name: 'Logistics', remark: 'Shipping and receiving', site_id: siteId },
      { key: 'CC005', name: 'Quality Control', remark: 'Quality assurance department', site_id: siteId },
      { key: 'CC006', name: 'Research & Development', remark: 'R&D department', site_id: siteId },
      { key: 'CC007', name: 'Sales & Marketing', remark: 'Sales and marketing operations', site_id: siteId },
      { key: 'CC008', name: 'IT Services', remark: 'Information technology support', site_id: siteId },
      { key: 'CC009', name: 'Human Resources', remark: 'HR and personnel management', site_id: siteId },
      { key: 'CC010', name: 'Finance & Accounting', remark: 'Financial operations and accounting', site_id: siteId },
    ];

    // Insert costcenters
    for (const cc of costCenters) {
      const result = await pool.query(
        'INSERT INTO costcenter (key, name, remark, site_id) VALUES ($1, $2, $3, $4) RETURNING id, key, name',
        [cc.key, cc.name, cc.remark, cc.site_id]
      );
      console.log(`✓ Created costcenter: ${result.rows[0].key} - ${result.rows[0].name}`);
    }

    console.log('✓ Successfully created 10 dummy costcenters');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error seeding costcenters:', error);
    process.exit(1);
  }
}

// Run the seed
seedCostCenters();

