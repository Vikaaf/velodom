import { db } from './db.js';
import { bikes } from './seed-data.js';

const findBike = db.prepare('SELECT id FROM bikes WHERE sku = ?');
const fillPrice = db.prepare(`
  UPDATE bike_sizes
  SET price = ?
  WHERE bike_id = ? AND frame_size = ? AND price IS NULL
`);

// Fill demo prices for existing catalog entries without reseeding products or orders.
db.exec('BEGIN IMMEDIATE');
let count = 0;
try {
  for (const template of bikes) {
    const bike = findBike.get(template.sku);
    if (!bike) continue;
    for (const size of template.sizes) {
      count += fillPrice.run(size.price, bike.id, size.frame_size).changes;
    }
  }
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}
console.log(`Заполнены цены размеров: ${count}`);
