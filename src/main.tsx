import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

type Planet = { id?: number; name: string; type: string; fact: string; color: string; emoji: string; distance: string }
type Discovery = { id?: number; title: string; coverClass?: string; readingMinutes?: number; publishedLabel?: string }

const fallbackPlanets: Planet[] = [
  { name: 'Mars', type: 'Kızıl Gezegen', fact: 'Geçmişte su bulunmuş olabileceğine dair izler taşıyor.', color: 'mars', emoji: '♂', distance: '225 milyon km' },
  { name: 'Jüpiter', type: 'Gaz Devi', fact: 'Güneş Sistemi’nin en büyük gezegeni.', color: 'jupiter', emoji: '♃', distance: '778 milyon km' },
  { name: 'Satürn', type: 'Halkalı Gezegen', fact: 'Buz ve kaya parçalarından oluşan eşsiz halkaları var.', color: 'saturn', emoji: '♄', distance: '1,4 milyar km' },
]

const fallbackAnswers = ['Bir yıldız', 'Bir gezegen', 'Bir uydu', 'Bir galaksi']

type AdminColumn = { name: string; dataType: string; isNullable: string; columnDefault: string | null; extra: string }
type AdminSchema = { tables: string[]; schema: Record<string, AdminColumn[]> }
type AdminRecord = Record<string, string | number | boolean | null | undefined>

const legacyAdminLabels: Record<string, string> = {
  content_categories: 'İçerik kategorileri', navigation_items: 'Site menüsü', planets: 'Gezegenler',
  glossary_terms: 'Uzay sözlüğü', discoveries: 'Bilim & keşif', technologies: 'Teknolojiler',
  activities: 'Aktiviteler', quizzes: 'Quizler', quiz_questions: 'Quiz soruları',
  quiz_question_options: 'Quiz seçenekleri', quiz_attempts: 'Quiz sonuçları',
  newsletter_subscribers: 'Bülten aboneleri', contact_messages: 'İletişim mesajları'
}

const adminLabels: Record<string, string> = {
  content_categories: '\u0130\u00e7erik kategorileri', navigation_items: 'Site men\u00fcs\u00fc', planets: 'Gezegenler',
  glossary_terms: 'Uzay s\u00f6zl\u00fc\u011f\u00fc', discoveries: 'Bilim & ke\u015fif', technologies: 'Teknolojiler',
  activities: 'Aktiviteler', quizzes: 'Quizler', quiz_questions: 'Quiz sorular\u0131',
  quiz_question_options: 'Quiz se\u00e7enekleri', quiz_attempts: 'Quiz sonu\u00e7lar\u0131',
  newsletter_subscribers: 'B\u00fclten aboneleri', contact_messages: '\u0130leti\u015fim mesajlar\u0131'
}

function AdminPanel({ onBack }: { onBack: () => void }) {
  const apiUrl = import.meta.env.VITE_API_URL || '/api'
  const [schema, setSchema] = useState<AdminSchema | null>(null)
  const [overview, setOverview] = useState<{ counts: Record<string, number>; metrics: Record<string, number> } | null>(null)
  const [activeTable, setActiveTable] = useState('overview')
  const [records, setRecords] = useState<AdminRecord[]>([])
  const [editing, setEditing] = useState<AdminRecord | null>(null)
  const [form, setForm] = useState<AdminRecord>({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [adminKey, setAdminKey] = useState(() => import.meta.env.VITE_ADMIN_KEY || sessionStorage.getItem('kozmos-admin-key') || 'kozmos-admin')
  const headers = adminKey ? { 'x-admin-key': adminKey } : undefined

  const load = async (table = activeTable) => {
    setError('')
    try {
      const response = await fetch(`${apiUrl}/admin/${table}`, { headers })
      if (!response.ok) throw new Error((await response.json()).message || 'Kayıtlar alınamadı.')
      setRecords(await response.json())
    } catch (e) { setError(e instanceof Error ? e.message : 'API bağlantısı kurulamadı.') }
  }
  useEffect(() => {
    Promise.all([
      fetch(`${apiUrl}/admin/schema`, { headers }).then((r) => r.json()),
      fetch(`${apiUrl}/admin/overview`, { headers }).then((r) => r.json())
    ]).then(([schemaData, overviewData]) => { setSchema(schemaData); setOverview(overviewData) }).catch(() => setError('Admin API bağlantısı kurulamadı.'))
  }, [adminKey])
  useEffect(() => { if (schema && activeTable !== 'overview') load() }, [schema, activeTable])

  const columns = schema?.schema[activeTable] || []
  const startNew = () => { setEditing(null); setForm({ __new: true }) }
  const startEdit = (record: AdminRecord) => { setEditing(record); setForm({ ...record }) }
  const save = async () => {
    const id = editing?.id
    const response = await fetch(`${apiUrl}/admin/${activeTable}${id ? `/${id}` : ''}`, {
      method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json', ...(headers || {}) }, body: JSON.stringify(form)
    })
    const data = await response.json()
    if (!response.ok) { setError(data.message || 'Kayıt kaydedilemedi.'); return }
    setNotice(data.message); setEditing(null); setForm({}); await load();
    const next = await fetch(`${apiUrl}/admin/overview`, { headers }); if (next.ok) setOverview(await next.json())
  }
  const remove = async (record: AdminRecord) => {
    if (!record.id || !window.confirm('Bu kayıt silinsin mi?')) return
    const response = await fetch(`${apiUrl}/admin/${activeTable}/${record.id}`, { method: 'DELETE', headers })
    const data = await response.json(); if (!response.ok) { setError(data.message); return }
    setNotice(data.message); await load()
  }
  const field = (column: AdminColumn) => {
    if (column.name === 'id' || column.name === 'created_at' || column.name === 'updated_at') return null
    const value = form[column.name] ?? ''
    const multi = ['text', 'json'].includes(column.dataType) || String(column.name).includes('description') || column.name === 'content' || column.name === 'message'
    return multi
      ? <textarea placeholder={column.name} value={String(value)} onChange={(e) => setForm({ ...form, [column.name]: e.target.value })} />
      : <input placeholder={column.name} type={['tinyint', 'boolean', 'int', 'integer', 'smallint', 'bigint', 'decimal', 'numeric'].includes(column.dataType) ? 'text' : column.dataType.includes('date') ? 'datetime-local' : 'text'} value={String(value)} onChange={(e) => setForm({ ...form, [column.name]: e.target.value })} />
  }

  return <div className="admin-shell">
    <aside className="admin-sidebar"><button className="admin-logo" onClick={onBack}>✦ KOZMOS <small>ADMIN STUDIO</small></button><div className="admin-side-kicker">YÖNETİM MENÜSÜ</div><button className={activeTable === 'overview' ? 'admin-side-link active' : 'admin-side-link'} onClick={() => setActiveTable('overview')}>⌂ Genel bakış</button>{schema?.tables.map((table) => <button key={table} className={activeTable === table ? 'admin-side-link active' : 'admin-side-link'} onClick={() => setActiveTable(table)}>{adminLabels[table] || table}</button>)}<button className="admin-back" onClick={onBack}>← Siteye dön</button></aside>
    <main className="admin-main"><div className="admin-topbar"><div><span className="section-kicker">KOZMOS / ADMIN</span><h1>{activeTable === 'overview' ? 'Kontrol merkezi' : adminLabels[activeTable]}</h1></div><div className="admin-key"><input placeholder="ADMIN_KEY (opsiyonel)" value={adminKey} onChange={(e) => { setAdminKey(e.target.value); sessionStorage.setItem('kozmos-admin-key', e.target.value) }} /><button onClick={onBack}>Siteyi görüntüle ↗</button></div></div>
      {error && <div className="admin-alert error">{error}</div>}{notice && <div className="admin-alert">{notice}</div>}
      {activeTable === 'overview' ? <section className="admin-overview"><div className="admin-stat-grid"><div className="admin-stat"><small>AKTİF GEZEGEN</small><strong>{overview?.metrics.activePlanets ?? '—'}</strong></div><div className="admin-stat"><small>YAYINDAKİ KEŞİF</small><strong>{overview?.metrics.publishedDiscoveries ?? '—'}</strong></div><div className="admin-stat"><small>AKTİF ABONE</small><strong>{overview?.metrics.activeSubscribers ?? '—'}</strong></div><div className="admin-stat orange"><small>YENİ MESAJ</small><strong>{overview?.metrics.newMessages ?? '—'}</strong></div></div><div className="admin-report"><div><span className="section-kicker">RAPORLAMA & ANALİZ</span><h2>İçerik ekosisteminin anlık özeti.</h2><p>Model bazındaki kayıt hacmini ve etkileşim sinyallerini tek ekrandan izleyin.</p></div><div className="report-list">{schema?.tables.map((table) => <div key={table}><span>{adminLabels[table]}</span><b>{overview?.counts[table] ?? 0}</b><i style={{ width: `${Math.min(100, (overview?.counts[table] || 0) * 7 + 4)}%` }} /></div>)}</div></div></section> : <section className="admin-table-card"><div className="admin-table-head"><div><p>{columns.length} alan · {records.length} kayıt</p><span>API üzerinden canlı veritabanı görünümü</span></div><button className="admin-primary" onClick={startNew}>+ Yeni kayıt</button></div><div className="admin-table-wrap"><table><thead><tr>{columns.map((column) => <th key={column.name}>{column.name}</th>)}<th>İŞLEM</th></tr></thead><tbody>{records.map((record) => <tr key={String(record.id)}>{columns.map((column) => <td key={column.name}>{String(record[column.name] ?? '—').slice(0, 70)}</td>)}<td className="row-actions"><button onClick={() => startEdit(record)}>Düzenle</button><button onClick={() => remove(record)}>Sil</button></td></tr>)}</tbody></table>{!records.length && <div className="empty-state">Bu modelde henüz kayıt yok.</div>}</div></section>}
    </main>
    {(editing || Object.keys(form).length > 0) && <div className="admin-modal-backdrop" onClick={() => setForm({})}><div className="admin-modal" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="section-kicker">{editing ? 'KAYDI DÜZENLE' : 'YENİ KAYIT'}</span><h2>{adminLabels[activeTable]}</h2></div><button onClick={() => setForm({})}>×</button></div><div className="admin-form">{columns.map(field)}</div><div className="modal-actions"><button onClick={() => setForm({})}>Vazgeç</button><button className="admin-primary" onClick={save}>Kaydet</button></div></div></div>}
  </div>
}

function App() {
  const [activeNav, setActiveNav] = useState('Ana Sayfa')
  const [planets, setPlanets] = useState<Planet[]>(fallbackPlanets)
  const [discoveries, setDiscoveries] = useState<Discovery[]>([])
  const [answers, setAnswers] = useState<string[]>(fallbackAnswers)
  const [quizQuestion, setQuizQuestion] = useState('Güneş Sistemi’mizin merkezinde ne bulunur?')
  const [apiReady, setApiReady] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedPlanet, setSelectedPlanet] = useState('Mars')
  const [answer, setAnswer] = useState<number | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || '/api'
    fetch(`${apiUrl}/bootstrap`)
      .then((response) => { if (!response.ok) throw new Error('API bağlantısı kurulamadı'); return response.json() })
      .then((data) => {
        if (Array.isArray(data.planets) && data.planets.length) setPlanets(data.planets)
        if (Array.isArray(data.discoveries)) setDiscoveries(data.discoveries)
        if (data.quiz?.question) setQuizQuestion(data.quiz.question)
        if (Array.isArray(data.quiz?.options) && data.quiz.options.length) setAnswers(data.quiz.options)
        setApiReady(true)
      })
      .catch(() => setApiReady(false))
  }, [])

  if (activeNav === 'Admin') return <AdminPanel onBack={() => setActiveNav('Ana Sayfa')} />

  const navigate = (label: string, id?: string) => {
    setActiveNav(label)
    setMenuOpen(false)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return <div className="app-shell">
    <div className="top-strip"><span className="live-dot" /> <span>KOZMOS GÜNDEMİ</span><span className="top-message">Astronotlar Ay’a geri dönmeye hazırlanıyor — keşfetmeye devam et!</span><button>Günün keşfi <span>↗</span></button></div>
    <header className="navbar">
      <button className="brand" onClick={() => navigate('Ana Sayfa', 'top')}><span className="brand-mark">✦</span><span>KOZ<span>MOS</span><small>EVRENİ KEŞFET</small></span></button>
      <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
        {['Ana Sayfa', 'Eğitim', 'Bilim & Keşif', 'Gezegenler', 'Teknoloji', 'Eğlence'].map((item) => <button key={item} className={activeNav === item ? 'active' : ''} onClick={() => navigate(item, item === 'Gezegenler' ? 'planets' : item === 'Eğitim' ? 'learn' : 'top')}>{item}</button>)}
      </nav>
      <div className="nav-actions"><button className="search-btn" aria-label="Ara">⌕</button><button className="admin-nav-btn" onClick={() => setActiveNav('Admin')}>Admin paneli</button><button className="join-btn" onClick={() => navigate('İletişim', 'footer')}>Bize katıl <span>↗</span></button></div>
      <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
    </header>

    <main id="top">
      <section className="hero">
        <div className="stars stars-a" /><div className="stars stars-b" />
        <div className="hero-copy"><div className="eyebrow"><span /> MERAK ET. KEŞFET. ÖĞREN.</div><h1>Evren,<br /><em>seninle</em> başlar<span className="orange-dot">.</span></h1><p>Gecenin karanlığında saklı olanı birlikte keşfedelim. Uzay artık çok daha yakın.</p><div className="hero-buttons"><button className="primary-btn" onClick={() => navigate('Eğitim', 'learn')}>Keşfetmeye başla <span>↗</span></button><button className="play-link" onClick={() => navigate('Eğlence', 'quiz')}><span className="play">▶</span> 02:14 — Kısa bir uzay molası</button></div></div>
        <div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="planet-earth"><div className="earth-glow" /></div><div className="orbit-label label-top">Dünya’dan<br /><b>400 km</b></div><div className="orbit-label label-right"><span>✦</span> Kozmik<br />komşumuz</div><div className="scroll-cue">↓ <span>kaydırarak keşfet</span></div></div>
      </section>

      <section className="discovery-bar"><div><span className="section-kicker">BUGÜNÜN KOZMİK KEŞFİ</span><h3>Bir kara delik gerçekten ne kadar büyük olabilir?</h3></div><button onClick={() => navigate('Bilim & Keşif', 'discoveries')}>Hikâyeyi oku <span>↗</span></button></section>

      <section className="learn-section content-wrap" id="learn"><div className="section-heading"><div><span className="section-kicker">MERAKIN İZİNDE</span><h2>Uzayı anlamak<br /><i>bir adımla</i> başlar.</h2></div><p>Basitten karmaşığa, evreni kendi hızında öğren. Her keşif yeni bir sorunun kapısını aralar.</p></div><div className="learn-grid"><article className="feature-card glossary"><div className="card-number">01</div><div className="card-icon">✦</div><h3>Uzay sözlüğü</h3><p>Kara delikten kuasara, en çok duyduğun uzay terimlerini sade anlatımlarla öğren.</p><button onClick={() => setQuery('kara delik')}>Terimleri keşfet <span>↗</span></button><div className="card-orb" /></article><article className="feature-card tour"><div className="card-number">02</div><div className="tour-visual">◒<span>∞</span></div><div className="tour-text"><h3>360° sanal tur</h3><p>Uluslararası Uzay İstasyonu’nda gezintiye çık.</p><button onClick={() => alert('Sanal tur yakında seninle!')}>Tura çık <span>↗</span></button></div></article><article className="feature-card quiz-card" id="quiz"><div className="card-number">03</div><span className="quiz-badge">HIZLI QUIZ</span><h3>Bilgini<br />sına!</h3><p>5 soruda ne kadar uzay kaşifi olduğunu gör.</p><div className="question">{quizQuestion}</div><div className="answers">{answers.map((item, index) => <button key={item} className={answer === index ? (index === 0 ? 'correct' : 'wrong') : ''} onClick={() => setAnswer(index)}><span>{String.fromCharCode(65 + index)}</span>{item}</button>)}</div>{answer !== null && <div className="result">{answer === 0 ? 'Doğru! Harika bir başlangıç. ✦' : 'Yaklaştın! Doğru cevap: Bir yıldız.'}</div>}</article></div></section>

      <section className="planets-section" id="planets"><div className="content-wrap"><div className="section-heading planets-heading"><div><span className="section-kicker">GÜNEŞ SİSTEMİ</span><h2>Komşularımızla<br /><i>tanış.</i></h2></div><div className="planet-tabs">{planets.map(p => <button key={p.name} className={selectedPlanet === p.name ? 'selected' : ''} onClick={() => setSelectedPlanet(p.name)}>{p.name}</button>)}</div></div><div className="planet-showcase">{planets.filter(p => p.name === selectedPlanet).map(p => <div className="planet-info" key={p.name}><div className={`planet-orb ${p.color}`}><span>{p.emoji}</span></div><div className="planet-copy"><span className="section-kicker">{p.type}</span><h2>{p.name}<sup>●</sup></h2><p>{p.fact}</p><div className="planet-data"><span><b>Güneş’e uzaklık</b>{p.distance}</span><span><b>Merak notu</b>Bir gün {p.name}’de öğren</span></div></div></div>)}</div></div></section>

      <section className="discoveries content-wrap" id="discoveries"><div className="section-heading compact"><div><span className="section-kicker">BİLİM & KEŞİF</span><h2>Ufuktan <i>haberler.</i></h2></div><button className="outline-btn">Tüm keşifler <span>↗</span></button></div><div className="news-grid">{discoveries.length ? discoveries.slice(0, 2).map((item, index) => <article key={item.id || item.title}><div className={`news-art ${item.coverClass || (index ? 'moon' : 'nebula')}`}>{index ? '◐' : '✦'}</div><div className="news-meta">{item.publishedLabel || 'YENİ KEŞİF'} · {item.readingMinutes || 3} DK OKUMA</div><h3>{item.title}</h3><button>Devamını oku →</button></article>) : <><article><div className="news-art nebula">✦</div><div className="news-meta">15 KASIM 2024 · 4 DK OKUMA</div><h3>James Webb, yıldızların doğum anını gözlemledi</h3><button>Devamını oku →</button></article><article><div className="news-art moon">◐</div><div className="news-meta">08 KASIM 2024 · 3 DK OKUMA</div><h3>Ay’ın karanlık yüzünden gelen yeni sinyaller</h3><button>Devamını oku →</button></article></>}<article className="newsletter"><span className="section-kicker">KOZMOS POSTASI</span><h3>Gökyüzündeki gelişmeler<br />kutuna gelsin.</h3><div className="subscribe"><input placeholder="e-posta adresin" /><button>→</button></div></article></div></section>
    </main>
    <footer id="footer"><div className="footer-brand"><span className="brand-mark">✦</span><span>KOZMOS<small>EVRENİ KEŞFET</small></span></div><p>Merak eden herkes için evreni<br />daha anlaşılır kılıyoruz.</p><div className="footer-links"><span>© 2024 Kozmos</span><span>Instagram</span><span>İletişim</span></div></footer>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
