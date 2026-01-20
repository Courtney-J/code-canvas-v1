
import { db } from './index.server';
import * as schema from './schema';
import { sql } from 'drizzle-orm';
import { fileURLToPath } from 'url';

async function wipeDatabase() {
  try {
    console.log('Wiping database...');
    
    // SQLite-specific wipe
    // Get all tables
    const tables = db.all(sql`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`);
    
    // Disable foreign key constraints temporarily
    db.run(sql`PRAGMA foreign_keys = OFF`);
    
    for (const { name } of tables as { name: string }[]) {
      if (name === 'sqlite_sequence') continue;
      console.log(`Dropping table: ${name}`);
      db.run(sql.raw(`DROP TABLE IF EXISTS "${name}"`));
    }
    
    db.run(sql`PRAGMA foreign_keys = ON`);
    
    console.log(`Dropped ${tables.length} tables`);
    console.log('Database wiped successfully');
  } catch (error) {
    console.error('Database wipe failed:', error);
    process.exit(1);
  }
}

// Run if this file is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  wipeDatabase().then(() => {
    console.log('Wipe completed');
    process.exit(0);
  }).catch((error) => {
    console.error('Wipe failed:', error);
    process.exit(1);
  });
}

export { wipeDatabase };
