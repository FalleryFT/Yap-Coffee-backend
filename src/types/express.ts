// Menambah properti kustom ke Request Express, diisi oleh middleware auth.
// Diimpor dari app.ts agar ikut terbaca saat Vercel memeriksa tipe.
declare global {
  namespace Express {
    interface Request {
      adminId?: number;
      customerId?: number;
    }
  }
}

export {};
