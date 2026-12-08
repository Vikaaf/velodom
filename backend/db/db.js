import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { bikes } from './seed-data.js';

const dbPath = process.env.VELODOM_DB_PATH || path.join(import.meta.dirname, 'velodom.db');
const schemaPath = path.join(import.meta.dirname, 'schema.sql');

export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec(readFileSync(schemaPath, 'utf8'));
db.exec('BEGIN IMMEDIATE');
try {
  if (!db.prepare('PRAGMA table_info(bikes)').all().some(column => column.name === 'archived')) {
    db.exec('ALTER TABLE bikes ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1))');
  }
  const sizeColumns = db.prepare('PRAGMA table_info(bike_sizes)').all();
  if (!sizeColumns.some(column => column.name === 'price')) {
    db.exec('ALTER TABLE bike_sizes ADD COLUMN price INTEGER CHECK (price >= 0)');
  }
  if (!sizeColumns.some(column => column.name === 'old_price')) {
    db.exec('ALTER TABLE bike_sizes ADD COLUMN old_price INTEGER CHECK (old_price >= 0)');
  }
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)');
  const migration = 'frame-surcharges';
  if (!db.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(migration)) {
    // Convert automatically populated complete-bike prices. Preserve custom entries as surcharges.
    const normalize = db.prepare(`
      UPDATE bike_sizes
      SET price = CASE WHEN bike_sizes.price IN (?, bikes.price + ?) THEN ? ELSE bike_sizes.price END,
          old_price = CASE WHEN bike_sizes.old_price IN (?, bikes.old_price + ?) THEN NULL ELSE bike_sizes.old_price END
      FROM bikes
      WHERE bikes.id = bike_sizes.bike_id AND bikes.sku = ? AND frame_size = ?
    `);
    for (const bike of bikes) {
      for (const size of bike.sizes) {
        const adjustment = size.price;
        const legacyOldPrice = bike.old_price == null ? null : bike.old_price + adjustment;
        normalize.run(bike.price + adjustment, adjustment, adjustment, legacyOldPrice, adjustment, bike.sku, size.frame_size);
      }
    }
    db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(migration);
  }
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}
