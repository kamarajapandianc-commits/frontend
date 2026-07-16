const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite:', err.message);
    process.exit(1);
  }
});

console.log('Clearing database tables...');

db.serialize(() => {
  db.run('DELETE FROM collections', (err) => {
    if (err) console.error('Error clearing collections:', err.message);
    else console.log('✓ Collections table cleared.');
  });
  
  db.run('DELETE FROM properties', (err) => {
    if (err) console.error('Error clearing properties:', err.message);
    else console.log('✓ Properties table cleared.');
  });
  
  db.run('DELETE FROM daily_summaries', (err) => {
    if (err) console.error('Error clearing daily_summaries:', err.message);
    else console.log('✓ Daily summaries table cleared.');
  });
  
  db.run('DELETE FROM sms_history', (err) => {
    if (err) console.error('Error clearing sms_history:', err.message);
    else console.log('✓ SMS history table cleared.');
  });
});

db.close((err) => {
  if (err) {
    console.error(err.message);
  } else {
    console.log('Database tables cleared successfully (Officers login kept intact).');
  }
});
