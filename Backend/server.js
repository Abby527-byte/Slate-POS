const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =========================================
// KONEKSI DATABASE
// =========================================
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: 'pos2',
  waitForConnections: true,
  connectionLimit: 10,
});

const JWT_SECRET = process.env.JWT_SECRET || 'ganti_secret_ini';

// =========================================
// KONFIGURASI UPLOAD GAMBAR (MULTER)
// =========================================
const uploadDir = path.join(__dirname, 'uploads', 'menu');
fs.mkdirSync(uploadDir, { recursive: true });

// Serve folder /uploads secara publik agar bisa diakses lewat URL
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBaseName = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${safeBaseName || 'menu'}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format file harus berupa gambar (JPG, PNG, WEBP, atau GIF)'), false);
  }
};

const uploadMenuImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maksimal 5MB
});

// =========================================
// KONFIGURASI UPLOAD PROFILE PICTURE
// =========================================
const uploadProfileDir = path.join(__dirname, 'uploads', 'profile');
fs.mkdirSync(uploadProfileDir, { recursive: true });

const profileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadProfileDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBaseName = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${safeBaseName || 'profile'}-${uniqueSuffix}${ext}`);
  },
});

const uploadProfileImage = multer({
  storage: profileStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const deleteImageFile = (imagePath) => {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  const fullPath = path.join(__dirname, imagePath);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) console.error('Gagal menghapus file lama:', err);
    });
  }
};

// =========================================
// MIDDLEWARE AUTH
// =========================================
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Token tidak ditemukan' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token tidak valid' });
    }
    req.user = user;
    next();
  });
};

// =========================================
// REGISTER
// =========================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, email } = req.body;

    if (!username || !password || !email) {
      return res.status(400).json({ message: 'Username, password, dan email wajib diisi' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'email sudah dipakai' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      'INSERT INTO users (username, password, email) VALUES (?, ?, ?)',
      [username, hashedPassword, email]
    );

    res.status(201).json({ message: 'Registrasi berhasil' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// =========================================
// LOGIN
// =========================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'email dan password wajib diisi' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'email atau password salah' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'email atau password salah' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      message: 'Login berhasil',
      token,
      user: { id: user.id, username: user.username, email: user.email, picture: user.picture },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// =========================================
// MENU CRUD
// =========================================

// CREATE - Tambah Menu (FormData dengan field "image")
app.post(
  '/api/menu',
  authenticateToken,
  uploadMenuImage.single('image'),
  async (req, res) => {
    try {
      const { name, price, category } = req.body;
      const user_id = req.user.id;

      if (!name || !price || !category) {
        if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
        return res.status(400).json({ message: 'Nama, harga, dan kategori wajib diisi' });
      }

      if (!['Food', 'Drink'].includes(category)) {
        if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
        return res.status(400).json({ message: 'Kategori harus Food atau Drink' });
      }

      const imagePath = req.file ? `/uploads/menu/${req.file.filename}` : null;

      await pool.query(
        'INSERT INTO menu (name, price, category, image, user_id) VALUES (?, ?, ?, ?, ?)',
        [name, price, category, imagePath, user_id]
      );

      res.status(201).json({
        message: 'Menu berhasil ditambahkan',
        image: imagePath,
      });
    } catch (err) {
      if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
      console.error(err);
      res.status(500).json({ message: err.message || 'Terjadi kesalahan server' });
    }
  }
);

// READ - Ambil semua menu milik user
app.get('/api/menu', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.id;

    const [rows] = await pool.query(
      'SELECT * FROM menu WHERE user_id = ? ORDER BY created_at DESC',
      [user_id]
    );

    res.json({ menus: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// READ - Ambil menu by ID
app.get('/api/menu/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const [rows] = await pool.query(
      'SELECT * FROM menu WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Menu tidak ditemukan' });
    }

    res.json({ menu: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// UPDATE - Edit Menu (FormData dengan field "image" opsional)
app.put(
  '/api/menu/:id',
  authenticateToken,
  uploadMenuImage.single('image'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { name, price, category } = req.body;
      const user_id = req.user.id;

      if (!name || !price || !category) {
        if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
        return res.status(400).json({ message: 'Nama, harga, dan kategori wajib diisi' });
      }

      if (!['Food', 'Drink'].includes(category)) {
        if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
        return res.status(400).json({ message: 'Kategori harus Food atau Drink' });
      }

      const [existingRows] = await pool.query(
        'SELECT image FROM menu WHERE id = ? AND user_id = ?',
        [id, user_id]
      );

      if (existingRows.length === 0) {
        if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
        return res.status(404).json({ message: 'Menu tidak ditemukan atau bukan milik Anda' });
      }

      const oldImage = existingRows[0].image;
      const imagePath = req.file ? `/uploads/menu/${req.file.filename}` : oldImage;

      await pool.query(
        'UPDATE menu SET name = ?, price = ?, category = ?, image = ? WHERE id = ? AND user_id = ?',
        [name, price, category, imagePath, id, user_id]
      );

      if (req.file && oldImage) {
        deleteImageFile(oldImage);
      }

      res.json({
        message: 'Menu berhasil diupdate',
        image: imagePath,
      });
    } catch (err) {
      if (req.file) deleteImageFile(`/uploads/menu/${req.file.filename}`);
      console.error(err);
      res.status(500).json({ message: err.message || 'Terjadi kesalahan server' });
    }
  }
);

// DELETE - Hapus Menu
app.delete('/api/menu/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const [rows] = await pool.query(
      'SELECT image FROM menu WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Menu tidak ditemukan atau bukan milik Anda' });
    }

    // Cek apakah menu masih digunakan dalam order_items
    const [orderItems] = await pool.query(
      'SELECT COUNT(*) AS total FROM order_items WHERE menu_id = ?',
      [id]
    );

    if (orderItems[0].total > 0) {
      return res.status(400).json({
        message: 'Menu tidak dapat dihapus karena sudah digunakan dalam transaksi order. Hapus order terkait terlebih dahulu.'
      });
    }

    const [result] = await pool.query(
      'DELETE FROM menu WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (result.affectedRows > 0 && rows[0].image) {
      deleteImageFile(rows[0].image);
    }

    res.json({ message: 'Menu berhasil dihapus' });
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(400).json({
        message: 'Menu tidak dapat dihapus karena masih direferensi oleh data order lain.'
      });
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// =========================================
// ORDERS CRUD
// =========================================

// CREATE - Tambah Order dengan Items
app.post('/api/orders', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { customer_name, items, notes } = req.body;
    const user_id = req.user.id;

    if (!customer_name || !items || items.length === 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Customer name and items must be filled in' });
    }

    // Insert ke table orders
    const [orderResult] = await connection.query(
      'INSERT INTO orders (customer_name, status, notes, user_id) VALUES (?, ?, ?, ?)',
      [customer_name, 'diproses', notes || null, user_id]
    );

    const order_id = orderResult.insertId;

    // Insert ke table order_items
    for (const item of items) {
      await connection.query(
        'INSERT INTO order_items (order_id, menu_id, qty) VALUES (?, ?, ?)',
        [order_id, item.menu_id, item.quantity]
      );
    }

    await connection.commit();

    res.status(201).json({
      message: 'Order successfully added',
      order_id: order_id,
    });
  } catch (err) {
    await connection.rollback();
    console.error(err);
    res.status(500).json({ message: 'A server error occurred' });
  } finally {
    connection.release();
  }
});

// READ - Ambil semua orders milik user dengan items
app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.id;

    // Ambil semua orders
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
      [user_id]
    );

    // Untuk setiap order, ambil items-nya
    for (let order of orders) {
      const [items] = await pool.query(
        `SELECT oi.*, m.name, m.price, m.category, m.image 
         FROM order_items oi 
         JOIN menu m ON oi.menu_id = m.id 
         WHERE oi.order_id = ?`,
        [order.id]
      );
      order.items = items;

      // Hitung total
      order.total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    }

    res.json({ orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'A server error occurred' });
  }
});

// READ - Ambil order by ID dengan items
app.get('/api/orders/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orders[0];

    // Ambil items
    const [items] = await pool.query(
      `SELECT oi.*, m.name, m.price, m.category, m.image 
       FROM order_items oi 
       JOIN menu m ON oi.menu_id = m.id 
       WHERE oi.order_id = ?`,
      [order.id]
    );

    order.items = items;
    order.total = items.reduce((sum, item) => sum + item.price * item.qty, 0);

    res.json({ order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'A server error occurred' });
  }
});

// UPDATE - Edit Order (customer name dan items)
app.put('/api/orders/:id', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { customer_name, items, notes } = req.body;
    const user_id = req.user.id;

    if (!customer_name || !items || items.length === 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Customer name and items must filled' });
    }

    // Update order
    const [result] = await connection.query(
      'UPDATE orders SET customer_name = ?, notes = ? WHERE id = ? AND user_id = ?',
      [customer_name, notes || null, id, user_id]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    // Hapus order_items lama
    await connection.query('DELETE FROM order_items WHERE order_id = ?', [id]);

    // Insert order_items baru
    for (const item of items) {
      await connection.query(
        'INSERT INTO order_items (order_id, menu_id, qty) VALUES (?, ?, ?)',
        [id, item.menu_id, item.quantity]
      );
    }

    await connection.commit();

    res.json({ message: 'Order updated' });
  } catch (err) {
    await connection.rollback();
    console.error(err);
    res.status(500).json({ message: 'A server error occurred' });
  } finally {
    connection.release();
  }
});

// UPDATE - Update status order
app.patch('/api/orders/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user_id = req.user.id;

    if (!['diproses', 'selesai'].includes(status)) {
      return res.status(400).json({ message: 'Status harus diproses atau selesai' });
    }

    const [result] = await pool.query(
      'UPDATE orders SET status = ? WHERE id = ? AND user_id = ?',
      [status, id, user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Order tidak ditemukan atau bukan milik Anda' });
    }

    res.json({ message: 'Status order berhasil diupdate' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// DELETE - Hapus Order
app.delete('/api/orders/:id', authenticateToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const user_id = req.user.id;

    // Hapus order_items dulu
    await connection.query('DELETE FROM order_items WHERE order_id = ?', [id]);

    // Hapus order
    const [result] = await connection.query(
      'DELETE FROM orders WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    await connection.commit();
    res.json({ message: 'Order Deleted' });
  } catch (err) {
    await connection.rollback();
    console.error(err);
    res.status(500).json({ message: 'A server error occurred' });
  } finally {
    connection.release();
  }
});

// =========================================
// USERS - PROFILE & PASSWORD
// =========================================

// UPDATE - Update username & email user by Id
app.put('/api/users/profile', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { username, email } = req.body;

    if (!username || !email) {
      return res.status(400).json({ message: 'Username dan email wajib diisi' });
    }

    // Cek apakah email sudah dipakai user lain
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? AND id != ?',
      [email, user_id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email sudah dipakai akun lain' });
    }

    // Query PUT untuk update table users per Id
    const [result] = await pool.query(
      'UPDATE users SET username = ?, email = ? WHERE id = ?',
      [username, email, user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    // Kirim data user terbaru biar frontend bisa update localStorage
    const [userRows] = await pool.query('SELECT id, username, email, picture FROM users WHERE id = ?', [user_id]);

    res.json({
      message: 'Profil berhasil diupdate',
      user: { id: user_id, username, email, picture: userRows[0].picture },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// UPDATE - Update password user by Id (verify password lama dulu)
app.put('/api/users/password', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ message: 'Password lama dan password baru wajib diisi' });
    }

    // Ambil data user by Id buat verifikasi password lama
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [user_id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const isMatch = await bcrypt.compare(current_password, rows[0].password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Password lama salah' });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);

    // Query PUT untuk update table users per Id
    await pool.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, user_id]
    );

    res.json({ message: 'Password berhasil diupdate' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// =========================================
// USERS - PROFILE PICTURE UPLOAD
// =========================================

// POST - Upload profile picture
app.post('/api/users/picture', authenticateToken, uploadProfileImage.single('picture'), async (req, res) => {
  try {
    const user_id = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'File gambar wajib diupload' });
    }

    const imagePath = `/uploads/profile/${req.file.filename}`;

    const [rows] = await pool.query('SELECT picture FROM users WHERE id = ?', [user_id]);
    if (rows.length === 0) {
      deleteImageFile(imagePath);
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const oldPicture = rows[0].picture;

    await pool.query('UPDATE users SET picture = ? WHERE id = ?', [imagePath, user_id]);

    if (oldPicture) {
      deleteImageFile(oldPicture);
    }

    const [userRows] = await pool.query('SELECT id, username, email, picture FROM users WHERE id = ?', [user_id]);

    res.json({
      message: 'Foto profil berhasil diupload',
      user: { id: user_id, username: userRows[0].username, email: userRows[0].email, picture: imagePath },
    });
  } catch (err) {
    if (req.file) deleteImageFile(`/uploads/profile/${req.file.filename}`);
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// =========================================
// ERROR HANDLER (TERMASUK MULTER)
// =========================================
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran gambar maksimal 5MB' });
    }
    return res.status(400).json({ message: err.message });
  }
  if (err) {
    return res.status(400).json({ message: err.message || 'Terjadi kesalahan' });
  }
  next();
});

// =========================================
// START SERVER
// =========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});