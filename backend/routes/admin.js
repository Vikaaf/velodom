import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/db.js';

const router = Router();
const password = process.env.ADMIN_PASSWORD;
const digest = value => createHash('sha256').update(value).digest();
const passwordHash = password && digest(password);
const sessions = new Map();
const lifetime = 8 * 60 * 60 * 1000;
const cookieName = 'velodom_admin';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production' || process.env.RENDER === 'true',
  path: '/api/admin',
};
const attempts = new Map();
const attemptWindow = 15 * 60 * 1000;
const notFound = res => res.status(404).json({ error: 'Запись не найдена' });

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!passwordHash) return res.status(503).json({ error: 'Вход ещё не настроен' });
  if (req.method !== 'GET' && req.get('X-Velodom-Admin') !== '1') {
    return res.status(403).json({ error: 'Запрос отклонён' });
  }
  next();
});

router.post('/login', (req, res) => {
  const now = Date.now();
  for (const [ip, attempt] of attempts) {
    if (attempt.until <= now) attempts.delete(ip);
  }
  for (const [token, expires] of sessions) {
    if (expires <= now) sessions.delete(token);
  }

  const attempt = attempts.get(req.ip) ?? { count: 0, until: now + attemptWindow };
  if (attempt.count >= 8) {
    const seconds = Math.ceil((attempt.until - now) / 1000);
    return res.set('Retry-After', String(seconds)).status(429).json({ error: 'Слишком много попыток. Попробуйте позже' });
  }
  const supplied = req.body?.password;
  if (typeof supplied !== 'string' || supplied.length > 1024 || !timingSafeEqual(digest(supplied), passwordHash)) {
    attempt.count += 1;
    attempts.set(req.ip, attempt);
    return res.status(401).json({ error: 'Неверный пароль' });
  }
  attempts.delete(req.ip);
  sessions.delete(sessionToken(req));
  const token = randomBytes(32).toString('hex');
  sessions.set(token, now + lifetime);
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetime }).json({ ok: true });
});

function sessionToken(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)velodom_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
}

router.use((req, res, next) => {
  const token = sessionToken(req);
  if (!(sessions.get(token) > Date.now())) {
    sessions.delete(token);
    return res.status(401).json({ error: 'Войдите в панель' });
  }
  next();
});

router.get('/session', (req, res) => res.json({ ok: true }));
router.post('/logout', (req, res) => {
  sessions.delete(sessionToken(req));
  res.clearCookie(cookieName, cookieOptions).json({ ok: true });
});

router.get('/products', (req, res) => res.json(db.prepare(`
  SELECT id, sku, name, brand, price,
    (SELECT COUNT(*) FROM bike_sizes WHERE bike_id = bikes.id AND in_stock = 1) AS available_sizes
  FROM bikes WHERE archived = 0 ORDER BY id DESC
`).all()));

class ValidationError extends Error {}

function requiredText(value, label, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new ValidationError(`Проверьте поле «${label}»`);
  }
  return value.trim();
}

function number(value, label, min, max, integer = true) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new ValidationError(`Проверьте поле «${label}»`);
  }
  return value;
}

function list(value, label, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    throw new ValidationError(`Проверьте список «${label}»`);
  }
  return value;
}

function choice(value, options, label) {
  if (!options.includes(value)) throw new ValidationError(`Проверьте поле «${label}»`);
  return value;
}

function imageUrl(value) {
  const url = requiredText(value, 'Фото', 2048);
  if (/^\/images\/[a-z0-9_./-]+$/i.test(url) && !url.includes('..')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) return parsed.href;
  } catch {
    // Invalid URL.
  }
  throw new ValidationError('Для фото укажите HTTPS-ссылку или путь /images/…');
}

function productData(body = {}) {
  const money = (value, label) => number(value, label, 0, 100000000);
  const optionalMoney = (value, label) => value == null ? null : money(value, label);
  const price = money(body.price, 'Цена');
  const oldPrice = optionalMoney(body.old_price, 'Старая цена');
  if (oldPrice !== null && oldPrice <= price) throw new ValidationError('Старая цена должна быть выше текущей');
  const sizes = list(body.sizes, 'Размеры рам', 1, 24).map(row => {
    const { frame_size, min_height, max_height, price: sizePrice, old_price, in_stock } = row ?? {};
    const min = number(min_height, 'Рост от', 30, 300);
    const max = number(max_height, 'Рост до', min, 300);
    const current = optionalMoney(sizePrice, 'Доплата за раму');
    const previous = optionalMoney(old_price, 'Прежняя доплата за раму');
    if (previous !== null && (oldPrice ?? price) + previous <= price + (current ?? 0)) {
      throw new ValidationError('Старая цена велосипеда с учётом доплаты должна быть выше текущей');
    }
    return [requiredText(frame_size, 'Размер рамы', 24), min, max, current, previous, choice(in_stock, [0, 1], 'Наличие')];
  });
  if (new Set(sizes.map(([size]) => size.toLowerCase())).size !== sizes.length) {
    throw new ValidationError('Размеры рам должны быть уникальными');
  }
  const colors = list(body.colors, 'Цвета', 0, 24).map(row => {
    const { name, color_group, hex } = row ?? {};
    if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) throw new ValidationError('Укажите цвет в формате #27A65A');
    return [requiredText(name, 'Цвет', 60), choice(color_group, ['black', 'white', 'gray', 'green', 'blue', 'red', 'yellow', 'orange', 'pink', 'purple', 'other'], 'Группа цвета'), hex];
  });
  if (new Set(colors.map(([name]) => name.toLowerCase())).size !== colors.length) {
    throw new ValidationError('Названия цветов должны быть уникальными');
  }
  const images = list(body.images, 'Фото', 1, 16).map((value, index) => [imageUrl(value), index + 1]);
  const specs = list(body.specs, 'Характеристики', 0, 100).map((row, index) => [
    requiredText(row?.group_name, 'Группа характеристики'), requiredText(row?.name, 'Характеристика'),
    requiredText(row?.value, 'Значение характеристики', 500), index + 1,
  ]);
  const fields = {
    sku: requiredText(body.sku, 'Артикул', 60),
    name: requiredText(body.name, 'Название'),
    brand: requiredText(body.brand, 'Бренд', 60),
    type: choice(body.type, ['city', 'mountain', 'road', 'kids', 'hybrid'], 'Тип'),
    description: requiredText(body.description, 'Описание', 5000),
    price,
    old_price: oldPrice,
    wheel_size: number(body.wheel_size, 'Колёса', 1, 50, false),
    speeds: number(body.speeds, 'Скорости', 1, 50),
    gender: choice(body.gender, ['unisex', 'male', 'female'], 'Геометрия'),
    age_group: choice(body.age_group, ['adult', 'teen', 'kids'], 'Возраст'),
    model_year: number(body.model_year, 'Год модели', 1900, 2200),
    weight: number(body.weight, 'Вес', 0.1, 100, false),
    badge: choice(body.badge ?? null, [null, 'hit', 'new'], 'Метка'),
  };
  return { fields, sizes, colors, images, specs };
}

const related = [
  ['sizes', 'bike_sizes', 'frame_size, min_height, max_height, price, old_price, in_stock'],
  ['colors', 'bike_colors', 'name, color_group, hex'],
  ['images', 'bike_images', 'url, sort_order'],
  ['specs', 'bike_specs', 'group_name, name, value, sort_order'],
];

function saveProduct(req, res, next) {
  try {
    const id = req.params.id === undefined ? null : Number(req.params.id);
    if (id !== null && (!Number.isSafeInteger(id) || !db.prepare('SELECT 1 FROM bikes WHERE id = ? AND archived = 0').get(id))) {
      return notFound(res);
    }
    const data = productData(req.body ?? {});
    const names = Object.keys(data.fields);
    const values = Object.values(data.fields);
    db.exec('BEGIN IMMEDIATE');
    let productId = id;
    try {
      if (id === null) {
        const insert = db.prepare(`INSERT INTO bikes (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`);
        productId = Number(insert.run(...values).lastInsertRowid);
      } else {
        db.prepare(`UPDATE bikes SET ${names.map(name => name + ' = ?').join(', ')} WHERE id = ?`).run(...values, id);
      }
      for (const [key, table, columns] of related) {
        db.prepare(`DELETE FROM ${table} WHERE bike_id = ?`).run(productId);
        const placeholders = columns.split(', ').map(() => '?').join(', ');
        const insert = db.prepare(`INSERT INTO ${table} (bike_id, ${columns}) VALUES (?, ${placeholders})`);
        for (const row of data[key]) insert.run(productId, ...row);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    res.status(id === null ? 201 : 200).json({ id: productId });
  } catch (error) {
    if (error instanceof ValidationError) return res.status(400).json({ error: error.message });
    if (error.errcode === 2067) return res.status(409).json({ error: 'Товар с таким артикулом уже существует' });
    next(error);
  }
}

router.post('/products', saveProduct);
router.put('/products/:id', saveProduct);

router.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id)) return notFound(res);
  const result = db.prepare('UPDATE bikes SET archived = 1 WHERE id = ? AND archived = 0').run(id);
  if (!result.changes) return notFound(res);
  res.json({ ok: true });
});

router.get('/orders', (req, res) => {
  const status = req.query.status === 'completed' ? 'completed' : 'new';
  const page = Math.max(1, Math.min(100000, Math.floor(Number(req.query.page)) || 1));
  const limit = 20;
  const count = db.prepare('SELECT COUNT(*) AS count FROM orders WHERE status = ?').get(status).count;
  const orders = db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT ? OFFSET ?')
    .all(status, limit, (page - 1) * limit);
  const items = db.prepare(`
    SELECT order_items.*, bikes.name, bikes.sku
    FROM order_items JOIN bikes ON bikes.id = order_items.bike_id
    WHERE order_id = ? ORDER BY order_items.id
  `);
  res.json({ count, page, pages: Math.max(1, Math.ceil(count / limit)),
    orders: orders.map(order => ({ ...order, items: items.all(order.id) })) });
});

router.patch('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id)) return notFound(res);
  const status = req.body?.status;
  if (!['new', 'completed'].includes(status)) return res.status(400).json({ error: 'Недопустимый статус' });
  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  if (!result.changes) return notFound(res);
  res.json({ ok: true });
});

router.delete('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id)) return notFound(res);
  if (!db.prepare('DELETE FROM orders WHERE id = ?').run(id).changes) return notFound(res);
  res.json({ ok: true });
});

export default router;
