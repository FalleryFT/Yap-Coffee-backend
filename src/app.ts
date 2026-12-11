import './types/express.js'; // tipe req.adminId dan req.customerId
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { requireAdminAuth, requireCustomerAuth } from './middlewares/auth.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { adminRoutes } from './routes/adminRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { chatRoutes } from './routes/chatRoutes.js';
import { meRoutes } from './routes/meRoutes.js';
import { paymentRoutes } from './routes/paymentRoutes.js';
import { clearCacheAfterWrite, responseCache } from './utils/responseCache.js';

export const app = express();
export default app; // dipakai Vercel; server.ts tetap untuk lokal

// Vercel berada di belakang proxy; diperlukan agar rate limit membaca IP asli.
if (process.env.VERCEL) app.set('trust proxy', 1);

// Urutan penting: cors dan pembaca JSON harus lebih dulu daripada semua rute.
app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (seperti curl, mobile app native)
      if (!origin) return callback(null, true);
      if (
        env.corsOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json());

// Satu baris log per permintaan (pino), lengkap dengan ID permintaan. Body sengaja tidak dicatat (berisi sandi/token).
app.use(requestLogger);

app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'OK', data: { uptime: process.uptime() } });
});

// Halaman tujuan setelah pembayaran Midtrans; aplikasi mencegatnya di WebView.
app.get('/payment/finish', (_req, res) => {
  res.type('html').send('<p>Pembayaran diproses. Anda dapat menutup halaman ini.</p>');
});
// ── Cache respons ──
// Setiap permintaan tulis (POST/PUT/PATCH/DELETE) mengosongkan seluruh cache.
app.use('/api', clearCacheAfterWrite);

// Saat cache kosong, permintaan diteruskan (next) ke handler aslinya di rute di bawah.
app.get('/api/admin/menu', requireAdminAuth, responseCache(30_000));
app.get('/api/admin/menu/categories', requireAdminAuth, responseCache(60_000));
app.get('/api/admin/settings', requireAdminAuth, responseCache(60_000));
app.get('/api/admin/history/stats', requireAdminAuth, responseCache(120_000));
app.get('/api/admin/history/revenue', requireAdminAuth, responseCache(120_000));
app.get('/api/menu', requireCustomerAuth, responseCache(15_000)); // katalog pelanggan

app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentRoutes); // webhook Midtrans, tanpa login
app.use('/api', meRoutes);
app.use('/api', chatRoutes);

app.use(notFoundHandler);
app.use(errorHandler);