import express from 'express';
import path from 'node:path';
import bikesRouter from './routes/bikes.js';
import quizRouter from './routes/quiz.js';
import ordersRouter, { promoRouter } from './routes/orders.js';
import adminRouter from './routes/admin.js';

const app = express();
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
app.use(express.json());
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(import.meta.dirname, '../frontend')));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/bikes', bikesRouter);
app.use('/api/quiz', quizRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/promo', promoRouter);
app.use('/api/admin', adminRouter);

app.listen(PORT, process.env.HOST || undefined, () => console.log(`Сервер запущен: http://localhost:${PORT}`));
