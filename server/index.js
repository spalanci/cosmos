import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mysql from 'mysql2/promise'

const app = express()
const port = Number(process.env.API_PORT || 3001)

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_DATABASE,
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
})

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '100kb' }))

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)

// Admin işlemleri yalnızca bu açıkça izin verilen modeller üzerinden çalışır.
// ADMIN_KEY tanımlıysa tüm admin istekleri x-admin-key başlığıyla doğrulanır.
const adminTables = [
  'content_categories', 'navigation_items', 'planets', 'glossary_terms', 'discoveries',
  'technologies', 'activities', 'quizzes', 'quiz_questions', 'quiz_question_options',
  'quiz_attempts', 'newsletter_subscribers', 'contact_messages'
]
const adminKey = process.env.ADMIN_KEY || 'kozmos-admin'
const adminAuth = (req, res, next) => {
  if (req.header('x-admin-key') !== adminKey) {
    return res.status(401).json({ message: 'Admin anahtarı geçersiz.' })
  }
  next()
}
const validTable = (name) => adminTables.includes(name)

app.use('/api/admin', adminAuth)

app.get('/api/admin/schema', asyncRoute(async (_req, res) => {
  const [columns] = await pool.query(`
    SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName, DATA_TYPE AS dataType,
      IS_NULLABLE AS isNullable, COLUMN_DEFAULT AS columnDefault, EXTRA AS extra,
      ORDINAL_POSITION AS ordinalPosition
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN (?)
    ORDER BY TABLE_NAME, ORDINAL_POSITION
  `, [adminTables])
  const schema = Object.fromEntries(adminTables.map((table) => [table, columns.filter((column) => column.tableName === table)]))
  res.json({ tables: adminTables, schema })
}))

app.get('/api/admin/overview', asyncRoute(async (_req, res) => {
  const counts = {}
  for (const table of adminTables) {
    const [[row]] = await pool.query(`SELECT COUNT(*) AS total FROM \`${table}\``)
    counts[table] = Number(row.total)
  }
  const [[published]] = await pool.query(`SELECT
    (SELECT COUNT(*) FROM planets WHERE is_active = 1) AS activePlanets,
    (SELECT COUNT(*) FROM discoveries WHERE is_published = 1) AS publishedDiscoveries,
    (SELECT COUNT(*) FROM newsletter_subscribers WHERE is_active = 1) AS activeSubscribers,
    (SELECT COUNT(*) FROM contact_messages WHERE status = 'yeni') AS newMessages,
    (SELECT COUNT(*) FROM quiz_attempts WHERE completed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) AS recentQuizAttempts`)
  res.json({ counts, metrics: published })
}))

app.get('/api/admin/:table', asyncRoute(async (req, res) => {
  if (!validTable(req.params.table)) return res.status(404).json({ message: 'Model bulunamadı.' })
  const limit = Math.min(Math.max(Number(req.query.limit || 100), 1), 500)
  const [rows] = await pool.query(`SELECT * FROM \`${req.params.table}\` ORDER BY 1 DESC LIMIT ?`, [limit])
  res.json(rows)
}))

const getEditableColumns = async (table) => {
  const [columns] = await pool.query(`SELECT COLUMN_NAME AS name, DATA_TYPE AS dataType, IS_NULLABLE AS isNullable, COLUMN_DEFAULT AS columnDefault, EXTRA AS extra
    FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`, [table])
  return columns.filter((column) => column.extra !== 'auto_increment' && !column.extra.includes('GENERATED') && column.name !== 'created_at' && column.name !== 'updated_at')
}

app.post('/api/admin/:table', asyncRoute(async (req, res) => {
  if (!validTable(req.params.table)) return res.status(404).json({ message: 'Model bulunamadı.' })
  const columns = await getEditableColumns(req.params.table)
  const names = columns.map((column) => column.name).filter((name) => Object.prototype.hasOwnProperty.call(req.body, name))
  if (!names.length) return res.status(400).json({ message: 'En az bir alan gönderilmeli.' })
  const values = names.map((name) => req.body[name] === '' ? null : req.body[name])
  const placeholders = names.map(() => '?').join(', ')
  const [result] = await pool.query(`INSERT INTO \`${req.params.table}\` (\`${names.join('`,`')}\`) VALUES (${placeholders})`, values)
  res.status(201).json({ id: result.insertId, message: 'Kayıt oluşturuldu.' })
}))

app.put('/api/admin/:table/:id', asyncRoute(async (req, res) => {
  if (!validTable(req.params.table)) return res.status(404).json({ message: 'Model bulunamadı.' })
  const columns = await getEditableColumns(req.params.table)
  const names = columns.map((column) => column.name).filter((name) => Object.prototype.hasOwnProperty.call(req.body, name))
  if (!names.length) return res.status(400).json({ message: 'Güncellenecek alan gönderilmeli.' })
  const values = names.map((name) => req.body[name] === '' ? null : req.body[name])
  const [result] = await pool.query(`UPDATE \`${req.params.table}\` SET ${names.map((name) => `\`${name}\` = ?`).join(', ')} WHERE id = ?`, [...values, req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Kayıt bulunamadı.' })
  res.json({ message: 'Kayıt güncellendi.' })
}))

app.delete('/api/admin/:table/:id', asyncRoute(async (req, res) => {
  if (!validTable(req.params.table)) return res.status(404).json({ message: 'Model bulunamadı.' })
  const [result] = await pool.query(`DELETE FROM \`${req.params.table}\` WHERE id = ?`, [req.params.id])
  if (!result.affectedRows) return res.status(404).json({ message: 'Kayıt bulunamadı.' })
  res.json({ message: 'Kayıt silindi.' })
}))

app.get('/api/health', asyncRoute(async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true, service: 'kozmos-api', database: 'connected' })
}))

app.get('/api/categories', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT id, slug, name, description, icon, sort_order AS sortOrder FROM content_categories WHERE is_active = 1 ORDER BY sort_order'
  )
  res.json(rows)
}))

app.get('/api/planets', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(`
    SELECT id, slug, name, COALESCE(subtitle, type) AS type, description AS fact,
      visual_class AS color, emoji, distance_from_sun AS distance, curiosity_note AS curiosityNote,
      orbital_period_days AS orbitalPeriodDays, radius_km AS radiusKm, moons_count AS moonsCount
    FROM planets WHERE is_active = 1 ORDER BY sort_order
  `)
  res.json(rows)
}))

app.get('/api/discoveries', asyncRoute(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50)
  const [rows] = await pool.query(`
    SELECT id, slug, title, summary, content, cover_class AS coverClass,
      author_name AS authorName, source_name AS sourceName, reading_minutes AS readingMinutes,
      DATE_FORMAT(published_at, '%d %M %Y') AS publishedLabel, published_at AS publishedAt, is_featured AS isFeatured
    FROM discoveries WHERE is_published = 1 ORDER BY published_at DESC LIMIT ?
  `, [limit])
  res.json(rows)
}))

app.get('/api/glossary', asyncRoute(async (req, res) => {
  const search = String(req.query.search || '').trim()
  const like = `%${search}%`
  const [rows] = search
    ? await pool.query(`SELECT id, slug, term, short_definition AS shortDefinition, full_definition AS fullDefinition, difficulty, example_text AS exampleText
      FROM glossary_terms WHERE is_published = 1 AND (term LIKE ? OR short_definition LIKE ? OR full_definition LIKE ?) ORDER BY is_featured DESC, term`, [like, like, like])
    : await pool.query(`SELECT id, slug, term, short_definition AS shortDefinition, full_definition AS fullDefinition, difficulty, example_text AS exampleText
      FROM glossary_terms WHERE is_published = 1 ORDER BY is_featured DESC, term`)
  res.json(rows)
}))

app.get('/api/technologies', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(`SELECT id, slug, name, short_description AS shortDescription, description, technology_type AS technologyType, image_url AS imageUrl
    FROM technologies WHERE is_published = 1 ORDER BY is_featured DESC, name`)
  res.json(rows)
}))

app.get('/api/activities', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query(`SELECT id, slug, title, description, activity_type AS activityType, duration_minutes AS durationMinutes, difficulty, launch_url AS launchUrl, cover_url AS coverUrl
    FROM activities WHERE is_published = 1 ORDER BY is_featured DESC, title`)
  res.json(rows)
}))

app.get('/api/quizzes/:slug', asyncRoute(async (req, res) => {
  const [[quiz]] = await pool.query('SELECT id, slug, title, description, time_limit_seconds AS timeLimitSeconds FROM quizzes WHERE slug = ? AND is_published = 1 LIMIT 1', [req.params.slug])
  if (!quiz) return res.status(404).json({ message: 'Quiz bulunamadı.' })
  const [questions] = await pool.query(`SELECT id, question_text AS questionText, explanation, sort_order AS sortOrder, points
    FROM quiz_questions WHERE quiz_id = ? ORDER BY sort_order`, [quiz.id])
  for (const question of questions) {
    const [options] = await pool.query(`SELECT id, option_key AS optionKey, option_text AS optionText
      FROM quiz_question_options WHERE question_id = ? ORDER BY option_key`, [question.id])
    question.options = options
  }
  res.json({ ...quiz, questions })
}))

app.post('/api/newsletter', asyncRoute(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const name = req.body.name ? String(req.body.name).trim() : null
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ message: 'Geçerli bir e-posta adresi girin.' })
  await pool.query(`INSERT INTO newsletter_subscribers (email, name, is_confirmed) VALUES (?, ?, 1)
    ON DUPLICATE KEY UPDATE name = COALESCE(VALUES(name), name), is_active = 1, unsubscribed_at = NULL`, [email, name])
  res.status(201).json({ message: 'Kozmos postasına hoş geldin.' })
}))

app.post('/api/contact', asyncRoute(async (req, res) => {
  const { name, email, subject, message } = req.body
  if (![name, email, subject, message].every((value) => String(value || '').trim())) return res.status(400).json({ message: 'Tüm alanları doldurun.' })
  const [result] = await pool.query('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)', [name.trim(), email.trim(), subject.trim(), message.trim()])
  res.status(201).json({ id: result.insertId, message: 'Mesajınız alındı.' })
}))

app.get('/api/bootstrap', asyncRoute(async (_req, res) => {
  const [planets] = await pool.query(`SELECT id, slug, name, COALESCE(subtitle, type) AS type, description AS fact, visual_class AS color, emoji, distance_from_sun AS distance
    FROM planets WHERE is_active = 1 ORDER BY sort_order`)
  const [discoveries] = await pool.query(`SELECT id, slug, title, summary, cover_class AS coverClass, reading_minutes AS readingMinutes,
    DATE_FORMAT(published_at, '%d %M %Y') AS publishedLabel FROM discoveries WHERE is_published = 1 ORDER BY published_at DESC LIMIT 3`)
  const [[quiz]] = await pool.query('SELECT id, title FROM quizzes WHERE slug = ? AND is_published = 1 LIMIT 1', ['uzay-kasifi-mini-quiz'])
  let questions = []
  if (quiz) {
    ;[questions] = await pool.query(`SELECT q.id, q.question_text AS questionText, o.option_key AS optionKey, o.option_text AS optionText
      FROM quiz_questions q JOIN quiz_question_options o ON o.question_id = q.id WHERE q.quiz_id = ? ORDER BY q.sort_order, o.option_key`, [quiz.id])
  }
  const firstQuestion = questions.filter((item) => item.id === questions[0]?.id)
  res.json({ planets, discoveries, quiz: { title: quiz?.title || 'Uzay Kaşifi Mini Quiz', question: firstQuestion[0]?.questionText || 'Güneş Sistemi’mizin merkezinde ne bulunur?', options: firstQuestion.map((item) => item.optionText) } })
}))

app.use((err, _req, res, _next) => {
  console.error('[kozmos-api]', err.message)
  res.status(500).json({ message: 'Sunucu veya veritabanı bağlantısı sırasında hata oluştu.' })
})

app.listen(port, () => console.log(`Kozmos API http://localhost:${port} adresinde çalışıyor.`))
