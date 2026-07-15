const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and body parser
app.use(cors());
app.use(express.json());

// Setup SQLite database file connection
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    return console.error('Database connection error:', err.message);
  }
  console.log(`SQLite database connected successfully at: ${dbPath}`);
  initializeDatabase();
});

// Initialize database schema and insert seed data
function initializeDatabase() {
  db.serialize(() => {
    // 1. Create Officers Table
    db.run(`CREATE TABLE IF NOT EXISTS officers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'collector',
      ward TEXT NOT NULL,
      panchayat TEXT DEFAULT 'Peraiyur Town Panchayat'
    )`);

    // 2. Create Properties (Houses) Table
    db.run(`CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      property_number TEXT UNIQUE NOT NULL,
      door_number TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      owner_phone TEXT NOT NULL,
      street TEXT NOT NULL,
      ward_number TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      property_type TEXT DEFAULT 'Residential',
      image_url TEXT,
      verification_status TEXT DEFAULT 'Verified',
      last_visit_date TEXT
    )`);

    // 3. Create Solid Waste Collections Table
    db.run(`CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
      collected_at TEXT DEFAULT CURRENT_TIMESTAMP,
      waste_given INTEGER DEFAULT 1, -- 1 for yes, 0 for no
      is_segregated INTEGER NOT NULL, -- 0 for false, 1 for true
      photo_url TEXT,
      sms_sent INTEGER DEFAULT 0,
      officer_id INTEGER REFERENCES officers(id),
      collected_date TEXT DEFAULT (date('now'))
    )`);

    // Run SQLite migrations to add columns if they do not exist
    db.run(`ALTER TABLE collections ADD COLUMN waste_given INTEGER DEFAULT 1`, (err) => {
      // Column may already exist
    });
    db.run(`ALTER TABLE collections ADD COLUMN collected_date TEXT`, (err) => {
      // Column may already exist
    });

    // 3b. Create Daily Summaries Table
    db.run(`CREATE TABLE IF NOT EXISTS daily_summaries (
      id TEXT PRIMARY KEY,
      summary_date TEXT UNIQUE NOT NULL,
      total_houses INTEGER DEFAULT 0,
      total_given INTEGER DEFAULT 0,
      total_not_given INTEGER DEFAULT 0,
      total_segregated INTEGER DEFAULT 0,
      last_updated TEXT DEFAULT CURRENT_TIMESTAMP
    )`);

    // 4. Create SMS History Table
    db.run(`CREATE TABLE IF NOT EXISTS sms_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      message TEXT NOT NULL,
      sent_at TEXT DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'Delivered'
    )`);

    // Seed mock officers if empty
    db.get('SELECT COUNT(*) as count FROM officers', (err, row) => {
      if (row && row.count === 0) {
        db.run(`INSERT INTO officers (name, email, password, role, ward) VALUES 
          ('செல்வம்', 'officer@panchayat.in', '123456', 'collector', '03'),
          ('மீனாட்சி', 'admin@panchayat.in', 'admin123', 'admin', 'All')`);
        console.log('Seeded mock officers.');
      }
    });

    // Seed mock properties (houses in Peraiyur) if empty
    db.get('SELECT COUNT(*) as count FROM properties', (err, row) => {
      if (row && row.count === 0) {
        db.run(`INSERT INTO properties (id, property_number, door_number, owner_name, owner_phone, street, ward_number, latitude, longitude, property_type, image_url, verification_status, last_visit_date) VALUES
          ('prop-1', 'TP-W03-00001', '12/4', 'காமராஜ் பாண்டியன்', '9876543210', 'மெயின் ரோடு', '03', 9.735821, 77.789240, 'Residential', 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400', 'Verified', '2026-07-14'),
          ('prop-2', 'TP-W03-00002', '12/5', 'முத்து கிருஷ்ணன்', '9845612307', 'மெயின் ரோடு', '03', 9.736120, 77.790110, 'Residential', 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=400', 'Verified', '2026-07-14'),
          ('prop-3', 'TP-W03-00003', '5/18', 'சின்னச்சாமி', '9043215789', 'சன்னாசி தெரு', '03', 9.735110, 77.788910, 'Residential', 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400', 'Verified', '2026-07-14'),
          ('prop-4', 'TP-W04-00001', '4/110', 'மீனாம்பாள்', '9443210987', 'நேதாஜி ரோடு', '04', 9.738012, 77.792110, 'Residential', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400', 'Verified', '2026-07-14'),
          ('prop-5', 'TP-W05-00001', '8/3B', 'கணேசன் மூர்த்தி', '9150021436', 'பஜார் வீதி', '05', 9.734210, 77.787120, 'Commercial', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400', 'Verified', '2026-07-14')`);
        console.log('Seeded mock properties.');
      }
    });
  });
}

// Helper function to update daily summaries table for a given date
function updateDailySummary(dateString) {
  db.get(`
    SELECT 
      (SELECT COUNT(*) FROM properties) as total_houses,
      COUNT(CASE WHEN waste_given = 1 THEN 1 END) as total_given,
      COUNT(CASE WHEN waste_given = 0 THEN 1 END) as total_not_given,
      COUNT(CASE WHEN waste_given = 1 AND is_segregated = 1 THEN 1 END) as total_segregated
    FROM collections
    WHERE date(collected_at) = date(?) OR collected_date = ?
  `, [dateString, dateString], (err, row) => {
    if (err) {
      console.error('Error calculating daily summary:', err.message);
      return;
    }
    if (row) {
      const summaryId = `sum-${dateString}`;
      db.run(`
        INSERT INTO daily_summaries (id, summary_date, total_houses, total_given, total_not_given, total_segregated, last_updated)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(summary_date) DO UPDATE SET
          total_houses = excluded.total_houses,
          total_given = excluded.total_given,
          total_not_given = excluded.total_not_given,
          total_segregated = excluded.total_segregated,
          last_updated = datetime('now')
      `, [summaryId, dateString, row.total_houses, row.total_given, row.total_not_given, row.total_segregated]);
    }
  });
}

// Helper function to mock SMS Gateway Dispatch (e.g. Msg91/Textlocal)
async function sendSegregationWarningSMS(ownerName, phone, doorNo, street) {
  const message = `உங்கள் குப்பை உங்கள் பொறுப்பு! ${ownerName} அவர்களே, கதவு எண் ${doorNo} (${street}) முகவரியில் உள்ள உங்கள் வீட்டு குப்பைகளை மக்கும் மற்றும் மக்காத குப்பைகளாக பிரித்து வழங்குமாறு கேட்டுக்கொள்கிறோம். நன்றி!`;
  
  console.log(`\n========================================`);
  console.log(`[SMS GATEWAY DISPATCH] To: +91${phone}`);
  console.log(`Message: ${message}`);
  console.log(`========================================\n`);

  return new Promise((resolve) => {
    // Save dispatch to SMS History log
    db.run(
      'INSERT INTO sms_history (owner_name, phone_number, message, status) VALUES (?, ?, ?, ?)',
      [ownerName, phone, message, 'Delivered'],
      (err) => {
        if (err) {
          console.error('Failed to log SMS dispatch to database', err.message);
          resolve(false);
        } else {
          resolve(true);
        }
      }
    );
  });
}

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// 1. Officer Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  db.get(
    'SELECT id, name, email, role, ward, panchayat FROM officers WHERE LOWER(email) = LOWER(?) AND password = ?',
    [email, password],
    (err, row) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database query error' });
      }
      if (!row) {
        return res.status(401).json({ error: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறானது' });
      }
      res.json(row);
    }
  );
});

// 2. Fetch all houses (with optional ward filter)
app.get('/api/properties', (req, res) => {
  const { ward } = req.query;
  let queryText = 'SELECT * FROM properties ORDER BY property_number DESC';
  let queryParams = [];

  if (ward && ward !== 'All') {
    queryText = 'SELECT * FROM properties WHERE ward_number = ? ORDER BY property_number DESC';
    queryParams = [ward];
  }

  db.all(queryText, queryParams, (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to retrieve properties' });
    }
    res.json(rows);
  });
});

// 3. Register a New House
app.post('/api/properties', (req, res) => {
  const {
    ownerName,
    ownerPhone,
    doorNumber,
    wardNumber,
    street,
    village,
    district,
    latitude,
    longitude,
    propertyType,
    imageUrl
  } = req.body;

  if (!doorNumber || !street || !ownerName || !ownerPhone) {
    return res.status(400).json({ error: 'Missing mandatory fields' });
  }

  db.get(
    'SELECT COUNT(*) as count FROM properties WHERE ward_number = ?',
    [wardNumber],
    (err, row) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database count error' });
      }
      const count = (row ? row.count : 0) + 1;
      const formattedCount = String(count).padStart(5, '0');
      const propertyNumber = `TP-W${wardNumber}-${formattedCount}`;
      const id = `prop-${Date.now()}`;

      db.run(
        `INSERT INTO properties (
          id, property_number, door_number, owner_name, owner_phone, street, 
          ward_number, latitude, longitude, property_type, image_url, 
          verification_status, last_visit_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now'))`,
        [
          id, propertyNumber, doorNumber, ownerName, ownerPhone, street,
          wardNumber, latitude || 9.735821, longitude || 77.789240,
          propertyType || 'Residential', imageUrl || 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?q=80&w=400',
          'Verified'
        ],
        function (insertErr) {
          if (insertErr) {
            console.error(insertErr);
            return res.status(500).json({ error: 'Failed to register property' });
          }
          res.status(201).json({
            id,
            property_number: propertyNumber,
            door_number: doorNumber,
            owner_name: ownerName,
            owner_phone: ownerPhone,
            street,
            ward_number: wardNumber,
            latitude,
            longitude,
            property_type: propertyType,
            image_url: imageUrl,
            verification_status: 'Verified'
          });
        }
      );
    }
  );
});

// 4. Fetch Solid Waste Collections for Today
app.get('/api/collections/today', (req, res) => {
  db.all(
    `SELECT c.id, c.property_id, c.collected_at, c.waste_given, c.is_segregated, c.photo_url, c.sms_sent,
            p.owner_name, p.door_number, p.street, p.ward_number, p.owner_phone
     FROM collections c
     JOIN properties p ON c.property_id = p.id
     WHERE date(c.collected_at) = date('now') OR c.collected_date = date('now')
     ORDER BY c.collected_at DESC`,
    [],
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to retrieve today\'s collections' });
      }
      const formatted = rows.map(row => ({
        id: row.id,
        propertyId: row.property_id,
        collectedAt: row.collected_at,
        wasteGiven: row.waste_given === 1,
        isSegregated: row.is_segregated === 1,
        photoUrl: row.photo_url,
        smsSent: row.sms_sent === 1,
        ownerName: row.owner_name,
        doorNumber: row.door_number,
        street: row.street,
        wardNumber: row.ward_number,
        ownerPhone: row.owner_phone
      }));
      res.json(formatted);
    }
  );
});

// 4b. Fetch Solid Waste Collections by Date
app.get('/api/collections/by-date', (req, res) => {
  const { date } = req.query;
  if (!date) {
    return res.status(400).json({ error: 'Date parameter is required (YYYY-MM-DD)' });
  }

  db.all(
    `SELECT c.id, c.property_id, c.collected_at, c.waste_given, c.is_segregated, c.photo_url, c.sms_sent,
            p.owner_name, p.door_number, p.street, p.ward_number, p.owner_phone
     FROM collections c
     JOIN properties p ON c.property_id = p.id
     WHERE date(c.collected_at) = date(?) OR c.collected_date = ?
     ORDER BY c.collected_at DESC`,
    [date, date],
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to retrieve collections' });
      }
      const formatted = rows.map(row => ({
        id: row.id,
        propertyId: row.property_id,
        collectedAt: row.collected_at,
        wasteGiven: row.waste_given === 1,
        isSegregated: row.is_segregated === 1,
        photoUrl: row.photo_url,
        smsSent: row.sms_sent === 1,
        ownerName: row.owner_name,
        doorNumber: row.door_number,
        street: row.street,
        wardNumber: row.ward_number,
        ownerPhone: row.owner_phone
      }));
      res.json(formatted);
    }
  );
});

// 4c. Fetch Daily Waste Summaries for Reports
app.get('/api/reports/waste-summary', (req, res) => {
  db.all(
    `SELECT * FROM daily_summaries ORDER BY summary_date DESC`,
    [],
    (err, rows) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Failed to retrieve daily summaries' });
      }
      res.json(rows);
    }
  );
});

// 5. Submit a Waste Collection Log
app.post('/api/collections', (req, res) => {
  const { propertyId, wasteGiven, isSegregated, photoUrl, officerId } = req.body;
  if (!propertyId || wasteGiven === undefined) {
    return res.status(400).json({ error: 'Property ID and waste status are required' });
  }

  db.get('SELECT * FROM properties WHERE id = ?', [propertyId], (err, property) => {
    if (err || !property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    const collectionId = `col-${Date.now()}`;
    const todayDateStr = new Date().toISOString().substring(0, 10);
    const wasteGivenVal = wasteGiven ? 1 : 0;
    // Segregation is only relevant if they gave waste. If they didn't give waste, segregation is false.
    const isSegVal = (wasteGiven && isSegregated) ? 1 : 0;
    // Send SMS warning if they gave waste but did not segregate
    const initialSmsSent = (wasteGiven && !isSegregated) ? 1 : 0;

    db.run(
      'INSERT INTO collections (id, property_id, waste_given, is_segregated, photo_url, sms_sent, officer_id, collected_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [collectionId, propertyId, wasteGivenVal, isSegVal, photoUrl || '', initialSmsSent, officerId || null, todayDateStr],
      async function (insertErr) {
        if (insertErr) {
          console.error(insertErr);
          return res.status(500).json({ error: 'Failed to save waste collection log' });
        }

        let smsSent = false;
        if (wasteGiven && !isSegregated) {
          smsSent = await sendSegregationWarningSMS(
            property.owner_name,
            property.owner_phone,
            property.door_number,
            property.street
          );
          // Update actual sms_sent status based on dispatch result
          db.run('UPDATE collections SET sms_sent = ? WHERE id = ?', [smsSent ? 1 : 0, collectionId], () => {
            updateDailySummary(todayDateStr);
          });
        } else {
          updateDailySummary(todayDateStr);
        }

        // Update last visit date on property
        db.run('UPDATE properties SET last_visit_date = ? WHERE id = ?', [todayDateStr, propertyId]);

        res.status(201).json({
          id: collectionId,
          propertyId,
          wasteGiven,
          isSegregated,
          smsSent: initialSmsSent === 1,
          collectedAt: new Date().toISOString()
        });
      }
    );
  });
});

// 6. Fetch Sent SMS warnings history
app.get('/api/sms-history', (req, res) => {
  db.all('SELECT * FROM sms_history ORDER BY sent_at DESC', [], (err, rows) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to retrieve SMS history log' });
    }
    res.json(rows);
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Solid Waste Panchayat API server running on port ${PORT}`);
});
