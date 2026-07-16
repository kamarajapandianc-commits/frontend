const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite:', err.message);
    process.exit(1);
  }
});

const queryType = process.argv[2] || 'properties';

if (queryType === 'properties') {
  console.log('\n--- REGISTERED HOUSES (PROPERTIES) ---');
  db.all('SELECT id, property_number, owner_name, door_number, street, latitude, longitude, last_visit_date FROM properties ORDER BY property_number DESC', [], (err, rows) => {
    if (err) {
      console.error(err.message);
    } else {
      console.table(rows);
    }
    db.close();
  });
} else if (queryType === 'collections') {
  console.log('\n--- SOLID WASTE COLLECTIONS LOG ---');
  db.all('SELECT id, property_id, waste_given, is_segregated, collected_date, collected_at FROM collections ORDER BY collected_at DESC', [], (err, rows) => {
    if (err) {
      console.error(err.message);
    } else {
      console.table(rows.map(r => ({
        ...r,
        waste_given: r.waste_given === 1 ? 'Yes' : 'No',
        is_segregated: r.is_segregated === 1 ? 'Yes' : 'No'
      })));
    }
    db.close();
  });
} else if (queryType === 'summaries') {
  console.log('\n--- DAILY SUMMARIES LOG ---');
  db.all('SELECT * FROM daily_summaries ORDER BY summary_date DESC', [], (err, rows) => {
    if (err) {
      console.error(err.message);
    } else {
      console.table(rows);
    }
    db.close();
  });
} else {
  // Allow running raw SQL queries directly from command line!
  console.log(`\n--- RUNNING SQL: "${queryType}" ---`);
  db.all(queryType, [], (err, rows) => {
    if (err) {
      console.error(err.message);
    } else {
      console.table(rows);
    }
    db.close();
  });
}
