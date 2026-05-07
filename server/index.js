const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3001;

// ─── 图片上传目录 ───────────────────────────────────────────────
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, uuidv4() + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('只允许上传图片'));
  }
});

// ─── 通用文件上传（PDF/Word/Excel 等）────────────────────────
const ALLOWED_FILE_EXTS = new Set([
  '.pdf','.doc','.docx','.xls','.xlsx','.ppt','.pptx',
  '.txt','.md','.csv','.json','.xml','.yaml','.yml',
  '.zip','.rar','.7z','.tar','.gz',
  '.png','.jpg','.jpeg','.gif','.bmp','.webp','.svg'
]);
const BLOCKED_EXTS = new Set(['.exe','.msi','.bat','.cmd','.ps1','.sh','.php','.jsp','.asp','.aspx','.html','.htm']);

const uploadFile = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (BLOCKED_EXTS.has(ext)) return cb(new Error('不允许上传可执行文件'));
    if (ALLOWED_FILE_EXTS.has(ext) || file.originalname.indexOf('.') === -1) return cb(null, true);
    cb(new Error('不支持的文件类型：' + ext));
  }
});

// ─── 数据库初始化 ───────────────────────────────────────────────
const db = new Database(path.join(__dirname, 'sharetool.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id         TEXT PRIMARY KEY,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL,
    category   TEXT NOT NULL,
    author     TEXT NOT NULL DEFAULT '匿名',
    tags       TEXT DEFAULT '',
    views      INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    icon       TEXT DEFAULT '📄',
    color      TEXT DEFAULT '#4f46e5',
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS comments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id    TEXT NOT NULL,
    author     TEXT NOT NULL DEFAULT '匿名',
    content    TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS stars (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id    TEXT NOT NULL,
    user_key   TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    UNIQUE(post_id, user_key)
  );

  CREATE TABLE IF NOT EXISTS procurement (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name    TEXT NOT NULL,
    category     TEXT NOT NULL DEFAULT '其他',
    spec         TEXT DEFAULT '',
    quantity     REAL NOT NULL DEFAULT 0,
    unit         TEXT DEFAULT '个',
    unit_price   REAL DEFAULT 0,
    total_price  REAL DEFAULT 0,
    supplier     TEXT DEFAULT '',
    purchaser    TEXT DEFAULT '',
    warehouse    TEXT DEFAULT '',
    remark       TEXT DEFAULT '',
    status       TEXT DEFAULT '已入库',
    order_no     TEXT DEFAULT '',
    purchase_date TEXT NOT NULL,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL
  );
`);

// 预置分类（仅首次）
const existingCategories = db.prepare('SELECT COUNT(*) as cnt FROM categories').get();
if (existingCategories.cnt === 0) {
  const insertCategory = db.prepare(
    'INSERT INTO categories (name, icon, color, sort_order) VALUES (?, ?, ?, ?)'
  );
  const defaultCategories = [
    ['技术文章', '📝', '#4f46e5', 1],
    ['公司公告', '📢', '#dc2626', 2],
    ['工具推荐', '🛠️', '#059669', 3],
    ['学习资源', '📚', '#d97706', 4],
    ['会议纪要', '📋', '#7c3aed', 5],
    ['Bug经验', '🐛', '#db2777', 6],
  ];
  defaultCategories.forEach(c => insertCategory.run(...c));
}

// 兼容旧数据库：给 posts 表增加 star_count 列（如已存在则忽略）
try { db.exec('ALTER TABLE posts ADD COLUMN star_count INTEGER DEFAULT 0'); } catch(e) {}

// ─── 中间件 ────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));
app.use(express.static(path.join(__dirname, '../client/dist')));

const now = () => new Date().toISOString();

// ─── API: 图片上传 ─────────────────────────────────────────────
// 文件上传（multipart）
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: '未收到图片' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ success: true, url, filename: req.file.filename });
});

// Base64 上传（粘贴图片）
app.post('/api/upload/base64', (req, res) => {
  const { data, ext = 'png' } = req.body;
  if (!data) return res.status(400).json({ success: false, message: '缺少图片数据' });
  try {
    const base64Data = data.replace(/^data:image\/\w+;base64,/, '');
    const filename = uuidv4() + '.' + ext;
    const filepath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(filepath, Buffer.from(base64Data, 'base64'));
    res.json({ success: true, url: `/uploads/${filename}` });
  } catch (e) {
    res.status(500).json({ success: false, message: '上传失败: ' + e.message });
  }
});

// ─── API: 通用文件上传 ───────────────────────────────
app.post('/api/upload/file', uploadFile.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: '未收到文件' });
  const url = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    url,
    filename: req.file.filename,
    originalName: req.file.originalname
  });
});

// ─── API: 分类 ─────────────────────────────────────────────────
app.get('/api/categories', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order').all();
  res.json({ success: true, data: categories });
});

app.post('/api/categories', (req, res) => {
  const { name, icon = '📄', color = '#4f46e5' } = req.body;
  if (!name) return res.status(400).json({ success: false, message: '分类名称不能为空' });
  try {
    const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM categories').get();
    db.prepare('INSERT INTO categories (name, icon, color, sort_order) VALUES (?, ?, ?, ?)')
      .run(name, icon, color, (maxOrder.m || 0) + 1);
    res.json({ success: true, message: '分类创建成功' });
  } catch (e) {
    res.status(400).json({ success: false, message: '分类已存在' });
  }
});

app.delete('/api/categories/:id', (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ─── API: 文章 ─────────────────────────────────────────────────
app.get('/api/posts', (req, res) => {
  const { category, page = 1, pageSize = 10, search = '', featured = '' } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(pageSize);
  let where = '1=1';
  const params = [];
  if (category && category !== 'all') { where += ' AND p.category = ?'; params.push(category); }
  if (search) {
    where += ' AND (p.title LIKE ? OR p.content LIKE ? OR p.author LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (featured === '1') { where += ' AND p.star_count >= 3'; }

  const total = db.prepare(`SELECT COUNT(*) as cnt FROM posts p WHERE ${where}`).get(...params).cnt;
  const posts = db.prepare(
    `SELECT p.id, p.title, p.category, p.author, p.tags, p.views, p.star_count, p.created_at, p.updated_at,
            SUBSTR(p.content, 1, 200) as summary,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count
     FROM posts p WHERE ${where}
     ORDER BY p.created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, parseInt(pageSize), offset);
  res.json({ success: true, data: posts, total, page: parseInt(page), pageSize: parseInt(pageSize) });
});

app.get('/api/posts/latest', (req, res) => {
  const { since } = req.query;
  let posts;
  if (since) {
    posts = db.prepare(
      "SELECT id, title, category, author, created_at FROM posts WHERE created_at > ? ORDER BY created_at DESC LIMIT 5"
    ).all(since);
  } else {
    posts = db.prepare(
      "SELECT id, title, category, author, created_at FROM posts ORDER BY created_at DESC LIMIT 5"
    ).all();
  }
  res.json({ success: true, data: posts });
});

app.get('/api/posts/:id', (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: '文章不存在' });
  db.prepare('UPDATE posts SET views = views + 1 WHERE id = ?').run(req.params.id);
  post.views += 1;
  res.json({ success: true, data: post });
});

app.post('/api/posts', (req, res) => {
  const { title, content, category, author = '匿名', tags = '' } = req.body;
  if (!title || !content || !category) {
    return res.status(400).json({ success: false, message: '标题、内容、分类不能为空' });
  }
  const id = uuidv4();
  const timestamp = now();
  db.prepare(
    'INSERT INTO posts (id, title, content, category, author, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, title, content, category, author, tags, timestamp, timestamp);
  res.json({ success: true, data: { id }, message: '发布成功' });
});

app.put('/api/posts/:id', (req, res) => {
  const { title, content, category, author, tags } = req.body;
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: '文章不存在' });
  db.prepare(
    'UPDATE posts SET title=?, content=?, category=?, author=?, tags=?, updated_at=? WHERE id=?'
  ).run(title, content, category, author, tags, now(), req.params.id);
  res.json({ success: true, message: '更新成功' });
});

app.delete('/api/posts/:id', (req, res) => {
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

// ─── API: Star ─────────────────────────────────────────────────
// 查询当前用户是否已 star 某篇文章，以及总 star 数
app.get('/api/posts/:id/star', (req, res) => {
  const { userKey } = req.query;
  const post = db.prepare('SELECT star_count FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: '文章不存在' });
  const starred = userKey
    ? !!db.prepare('SELECT 1 FROM stars WHERE post_id = ? AND user_key = ?').get(req.params.id, userKey)
    : false;
  res.json({ success: true, data: { starCount: post.star_count || 0, starred } });
});

// Star / 取消 Star
app.post('/api/posts/:id/star', (req, res) => {
  const { userKey } = req.body;
  if (!userKey) return res.status(400).json({ success: false, message: '缺少 userKey' });
  const post = db.prepare('SELECT id, star_count FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: '文章不存在' });

  const existing = db.prepare('SELECT id FROM stars WHERE post_id = ? AND user_key = ?').get(req.params.id, userKey);
  if (existing) {
    // 取消 star
    db.prepare('DELETE FROM stars WHERE post_id = ? AND user_key = ?').run(req.params.id, userKey);
    const newCount = Math.max(0, (post.star_count || 0) - 1);
    db.prepare('UPDATE posts SET star_count = ? WHERE id = ?').run(newCount, req.params.id);
    res.json({ success: true, data: { starCount: newCount, starred: false }, message: '已取消 Star' });
  } else {
    // 添加 star
    db.prepare('INSERT INTO stars (post_id, user_key, created_at) VALUES (?, ?, ?)').run(req.params.id, userKey, now());
    const newCount = (post.star_count || 0) + 1;
    db.prepare('UPDATE posts SET star_count = ? WHERE id = ?').run(newCount, req.params.id);
    res.json({ success: true, data: { starCount: newCount, starred: true }, message: 'Star 成功' });
  }
});

// ─── API: 评论 ─────────────────────────────────────────────────
app.get('/api/posts/:id/comments', (req, res) => {
  const comments = db.prepare(
    'SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC'
  ).all(req.params.id);
  res.json({ success: true, data: comments });
});

app.post('/api/posts/:id/comments', (req, res) => {
  const { author = '匿名', content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, message: '评论内容不能为空' });
  }
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: '文章不存在' });
  const result = db.prepare(
    'INSERT INTO comments (post_id, author, content, created_at) VALUES (?, ?, ?, ?)'
  ).run(req.params.id, author.trim() || '匿名', content.trim(), now());
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid);
  res.json({ success: true, data: comment, message: '评论成功' });
});

app.delete('/api/comments/:id', (req, res) => {
  db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ─── API: 统计 ─────────────────────────────────────────────────
app.get('/api/stats', (req, res) => {
  const totalPosts = db.prepare('SELECT COUNT(*) as cnt FROM posts').get().cnt;
  const totalViews = db.prepare('SELECT SUM(views) as s FROM posts').get().s || 0;
  const totalComments = db.prepare('SELECT COUNT(*) as cnt FROM comments').get().cnt;
  const totalFeatured = db.prepare('SELECT COUNT(*) as cnt FROM posts WHERE star_count >= 3').get().cnt;
  const byCategory = db.prepare('SELECT category, COUNT(*) as count FROM posts GROUP BY category').all();
  res.json({ success: true, data: { totalPosts, totalViews, totalComments, totalFeatured, byCategory } });
});

// ─── API: 采购入库 ─────────────────────────────────────────────
// 获取列表（支持搜索、分类、状态、日期范围、分页）
app.get('/api/procurement', (req, res) => {
  const { page = 1, pageSize = 15, search = '', category = '', status = '', dateFrom = '', dateTo = '' } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(pageSize);
  const wheres = ['1=1'];
  const params = [];

  if (search) {
    wheres.push('(item_name LIKE ? OR supplier LIKE ? OR purchaser LIKE ? OR order_no LIKE ? OR remark LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (category) { wheres.push('category = ?'); params.push(category); }
  if (status) { wheres.push('status = ?'); params.push(status); }
  if (dateFrom) { wheres.push('purchase_date >= ?'); params.push(dateFrom); }
  if (dateTo) { wheres.push('purchase_date <= ?'); params.push(dateTo); }

  const where = wheres.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) as cnt FROM procurement WHERE ${where}`).get(...params).cnt;
  const totalAmount = db.prepare(`SELECT SUM(total_price) as s FROM procurement WHERE ${where}`).get(...params).s || 0;
  const rows = db.prepare(
    `SELECT * FROM procurement WHERE ${where} ORDER BY purchase_date DESC, created_at DESC LIMIT ? OFFSET ?`
  ).all(...params, parseInt(pageSize), offset);

  res.json({ success: true, data: rows, total, totalAmount, page: parseInt(page), pageSize: parseInt(pageSize) });
});

// 获取单条
app.get('/api/procurement/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM procurement WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ success: false, message: '记录不存在' });
  res.json({ success: true, data: row });
});

// 新增
app.post('/api/procurement', (req, res) => {
  const { item_name, category = '其他', spec = '', quantity, unit = '个', unit_price = 0,
    supplier = '', purchaser = '', warehouse = '', remark = '', status = '已入库',
    order_no = '', purchase_date } = req.body;

  if (!item_name || quantity === undefined || quantity === null || !purchase_date) {
    return res.status(400).json({ success: false, message: '物品名称、数量、日期为必填项' });
  }
  const total_price = parseFloat(quantity) * parseFloat(unit_price);
  const timestamp = now();
  const result = db.prepare(
    `INSERT INTO procurement (item_name, category, spec, quantity, unit, unit_price, total_price,
      supplier, purchaser, warehouse, remark, status, order_no, purchase_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(item_name, category, spec, parseFloat(quantity), unit, parseFloat(unit_price), total_price,
    supplier, purchaser, warehouse, remark, status, order_no, purchase_date, timestamp, timestamp);
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '入库成功' });
});

// 更新
app.put('/api/procurement/:id', (req, res) => {
  const { item_name, category, spec, quantity, unit, unit_price, supplier, purchaser,
    warehouse, remark, status, order_no, purchase_date } = req.body;
  const total_price = parseFloat(quantity) * parseFloat(unit_price);
  db.prepare(
    `UPDATE procurement SET item_name=?, category=?, spec=?, quantity=?, unit=?, unit_price=?,
      total_price=?, supplier=?, purchaser=?, warehouse=?, remark=?, status=?, order_no=?,
      purchase_date=?, updated_at=? WHERE id=?`
  ).run(item_name, category, spec, parseFloat(quantity), unit, parseFloat(unit_price), total_price,
    supplier, purchaser, warehouse, remark, status, order_no, purchase_date, now(), req.params.id);
  res.json({ success: true, message: '更新成功' });
});

// 删除
app.delete('/api/procurement/:id', (req, res) => {
  db.prepare('DELETE FROM procurement WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// 获取采购分类列表（去重）
app.get('/api/procurement/meta/categories', (req, res) => {
  const cats = db.prepare('SELECT DISTINCT category FROM procurement ORDER BY category').all();
  res.json({ success: true, data: cats.map(c => c.category) });
});

// 统计汇总
app.get('/api/procurement/meta/stats', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) as cnt FROM procurement').get().cnt;
  const totalAmount = db.prepare('SELECT SUM(total_price) as s FROM procurement').get().s || 0;
  const byCategory = db.prepare('SELECT category, COUNT(*) as count, SUM(total_price) as amount FROM procurement GROUP BY category').all();
  const byStatus = db.prepare('SELECT status, COUNT(*) as count FROM procurement GROUP BY status').all();
  res.json({ success: true, data: { total, totalAmount, byCategory, byStatus } });
});

// ─── SPA Fallback ─────────────────────────────────────────────
app.get('*', (req, res) => {
  const distIndex = path.join(__dirname, '../client/dist/index.html');
  if (fs.existsSync(distIndex)) {
    res.sendFile(distIndex);
  } else {
    res.json({ message: 'ShareTool API Server is running', version: '1.1.0' });
  }
});

// ─── 启动 ──────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 ShareTool 服务已启动 v1.1.0`);
  console.log(`   本地访问: http://localhost:${PORT}`);
  console.log(`   内网访问: http://<本机IP>:${PORT}`);
  console.log(`   数据库  : ${path.join(__dirname, 'sharetool.db')}`);
  console.log(`   图片目录: ${UPLOADS_DIR}\n`);
});
