import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const dbPath = path.join(import.meta.dirname, 'velodom.db');
const schemaPath = path.join(import.meta.dirname, 'schema.sql');

export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec(readFileSync(schemaPath, 'utf8'));
