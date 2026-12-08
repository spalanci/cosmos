-- KOZMOS | MariaDB veritabanı modeli
-- MariaDB 10.6+ / InnoDB / utf8mb4 uyumludur.
-- Çalıştırma: mariadb -u <kullanici> -p <veritabani> < db.sql

SET NAMES utf8mb4;
SET time_zone = '+03:00';
SET default_storage_engine = InnoDB;
SET FOREIGN_KEY_CHECKS = 0;
START TRANSACTION;

DROP TABLE IF EXISTS contact_messages, newsletter_subscribers, quiz_attempts,
  quiz_question_options, quiz_questions, quizzes, activities, discoveries,
  technologies, glossary_terms, planets, navigation_items, content_categories;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE content_categories (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug            VARCHAR(80) NOT NULL UNIQUE,
    name            VARCHAR(120) NOT NULL,
    description     TEXT,
    icon            VARCHAR(50),
    sort_order      SMALLINT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE navigation_items (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id     BIGINT UNSIGNED REFERENCES content_categories(id) ON DELETE SET NULL,
    label           VARCHAR(100) NOT NULL,
    href            VARCHAR(160) NOT NULL,
    sort_order      SMALLINT NOT NULL DEFAULT 0,
    is_highlighted  BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE planets (
    id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug                VARCHAR(80) NOT NULL UNIQUE,
    name                VARCHAR(80) NOT NULL,
    subtitle            VARCHAR(120),
    description         TEXT NOT NULL,
    type                VARCHAR(80),
    emoji               VARCHAR(10),
    visual_class        VARCHAR(40),
    distance_from_sun   VARCHAR(80),
    orbital_period_days NUMERIC(12,2),
    radius_km           NUMERIC(12,2),
    temperature_c       VARCHAR(80),
    moons_count         INTEGER NOT NULL DEFAULT 0 CHECK (moons_count >= 0),
    curiosity_note      TEXT,
    image_url           TEXT,
    sort_order          SMALLINT NOT NULL DEFAULT 0,
    is_featured         BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE glossary_terms (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id     BIGINT UNSIGNED REFERENCES content_categories(id) ON DELETE SET NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    term            VARCHAR(120) NOT NULL,
    short_definition VARCHAR(280) NOT NULL,
    full_definition TEXT NOT NULL,
    difficulty      VARCHAR(20) NOT NULL DEFAULT 'baslangic'
                    CHECK (difficulty IN ('baslangic', 'orta', 'ileri')),
    example_text    TEXT,
    image_url       TEXT,
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE discoveries (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id     BIGINT UNSIGNED REFERENCES content_categories(id) ON DELETE SET NULL,
    slug            VARCHAR(140) NOT NULL UNIQUE,
    title           VARCHAR(220) NOT NULL,
    summary         VARCHAR(400) NOT NULL,
    content         TEXT NOT NULL,
    cover_class     VARCHAR(60),
    image_url       TEXT,
    author_name     VARCHAR(120),
    source_name     VARCHAR(160),
    source_url      TEXT,
    reading_minutes SMALLINT NOT NULL DEFAULT 3 CHECK (reading_minutes > 0),
    published_at    DATETIME NOT NULL,
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE technologies (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id     BIGINT UNSIGNED REFERENCES content_categories(id) ON DELETE SET NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    name            VARCHAR(160) NOT NULL,
    short_description VARCHAR(300) NOT NULL,
    description     TEXT NOT NULL,
    technology_type VARCHAR(80),
    image_url       TEXT,
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE activities (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id     BIGINT UNSIGNED REFERENCES content_categories(id) ON DELETE SET NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    title           VARCHAR(160) NOT NULL,
    description     TEXT NOT NULL,
    activity_type   VARCHAR(30) NOT NULL CHECK (activity_type IN ('oyun', 'bulmaca', 'sanal-tur', 'simulasyon')),
    duration_minutes SMALLINT,
    difficulty      VARCHAR(20) CHECK (difficulty IN ('kolay', 'orta', 'zor')),
    launch_url      TEXT,
    cover_url       TEXT,
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE quizzes (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    category_id     BIGINT UNSIGNED REFERENCES content_categories(id) ON DELETE SET NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    title           VARCHAR(180) NOT NULL,
    description     TEXT,
    time_limit_seconds INTEGER CHECK (time_limit_seconds IS NULL OR time_limit_seconds > 0),
    is_published    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE quiz_questions (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    quiz_id         BIGINT UNSIGNED NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question_text   TEXT NOT NULL,
    explanation     TEXT,
    sort_order      SMALLINT NOT NULL DEFAULT 0,
    points          SMALLINT NOT NULL DEFAULT 1 CHECK (points > 0)
);

CREATE TABLE quiz_question_options (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    question_id     BIGINT UNSIGNED NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    option_key      CHAR(1) NOT NULL CHECK (option_key IN ('A', 'B', 'C', 'D')),
    option_text     VARCHAR(240) NOT NULL,
    is_correct      BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (question_id, option_key)
);

CREATE TABLE quiz_attempts (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    quiz_id         BIGINT UNSIGNED NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    nickname        VARCHAR(80),
    score           INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
    total_points    INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0),
    completed_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE newsletter_subscribers (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(254) NOT NULL UNIQUE,
    name            VARCHAR(100),
    is_confirmed    BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    subscribed_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    unsubscribed_at DATETIME
);

CREATE TABLE contact_messages (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(254) NOT NULL,
    subject         VARCHAR(180) NOT NULL,
    message         TEXT NOT NULL,
    status          VARCHAR(20) NOT NULL DEFAULT 'yeni'
                    CHECK (status IN ('yeni', 'okundu', 'yanitlandi', 'arsivlendi')),
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    answered_at     DATETIME
);

-- İçerik listeleme ve filtreleme indeksleri
CREATE INDEX idx_navigation_active_order ON navigation_items (is_active, sort_order);
CREATE INDEX idx_planets_active_order ON planets (is_active, sort_order);
CREATE INDEX idx_planets_featured ON planets (is_featured, is_active);
CREATE INDEX idx_terms_category_published ON glossary_terms (category_id, is_published);
CREATE INDEX idx_terms_difficulty ON glossary_terms (difficulty);
CREATE INDEX idx_discoveries_published_date ON discoveries (is_published, published_at DESC);
CREATE INDEX idx_discoveries_featured ON discoveries (is_featured, is_published);
CREATE INDEX idx_technologies_category_published ON technologies (category_id, is_published);
CREATE INDEX idx_activities_type_published ON activities (activity_type, is_published);
CREATE INDEX idx_quiz_questions_quiz_order ON quiz_questions (quiz_id, sort_order);
CREATE INDEX idx_quiz_options_question ON quiz_question_options (question_id);
CREATE INDEX idx_quiz_attempts_quiz_date ON quiz_attempts (quiz_id, completed_at DESC);
CREATE INDEX idx_contact_status_date ON contact_messages (status, created_at DESC);
CREATE INDEX idx_subscribers_active ON newsletter_subscribers (is_active);

-- Türkçe içerik araması için MariaDB FULLTEXT indeksleri
ALTER TABLE glossary_terms ADD FULLTEXT KEY ft_glossary_search (term, short_definition, full_definition);
ALTER TABLE discoveries ADD FULLTEXT KEY ft_discoveries_search (title, summary, content);

-- Ana menü ve içerik kategorileri
INSERT INTO content_categories (slug, name, description, icon, sort_order) VALUES
('egitim-etkilesim', 'Eğitim & Etkileşim', 'Uzay terimleri, quizler ve sanal turlar.', '✦', 1),
('bilim-kesif', 'Bilim & Keşif', 'Yeni keşifler ve gökyüzünden güncel haberler.', '◎', 2),
('gezegenler', 'Gezegenler', 'Güneş Sistemi komşularımızı tanı.', '◉', 3),
('teknoloji-muhendislik', 'Teknoloji & Mühendislik', 'Uzaya ulaşmamızı sağlayan araçlar.', '⌁', 4),
('eglence', 'Eğlence', 'Oyunlar, bulmacalar ve eğlenceli deneyimler.', '✹', 5);

INSERT INTO navigation_items (category_id, label, href, sort_order)
SELECT id, 'Eğitim', '#learn', 1 FROM content_categories WHERE slug = 'egitim-etkilesim';
INSERT INTO navigation_items (category_id, label, href, sort_order)
SELECT id, 'Bilim & Keşif', '#discoveries', 2 FROM content_categories WHERE slug = 'bilim-kesif';
INSERT INTO navigation_items (category_id, label, href, sort_order)
SELECT id, 'Gezegenler', '#planets', 3 FROM content_categories WHERE slug = 'gezegenler';
INSERT INTO navigation_items (category_id, label, href, sort_order)
SELECT id, 'Teknoloji', '#technology', 4 FROM content_categories WHERE slug = 'teknoloji-muhendislik';
INSERT INTO navigation_items (category_id, label, href, sort_order)
SELECT id, 'Eğlence', '#fun', 5 FROM content_categories WHERE slug = 'eglence';
INSERT INTO navigation_items (label, href, sort_order) VALUES ('Hakkında', '#about', 6), ('İletişim', '#footer', 7);

INSERT INTO planets (slug, name, subtitle, description, type, emoji, visual_class, distance_from_sun, orbital_period_days, radius_km, temperature_c, moons_count, curiosity_note, sort_order, is_featured) VALUES
('mars', 'Mars', 'Kızıl Gezegen', 'Geçmişte su bulunmuş olabileceğine dair izler taşıyan, insanlığın gelecekteki komşusu.', 'Karasal Gezegen', '♂', 'mars', '225 milyon km', 687, 3389.5, '-125°C ile 20°C', 2, 'Mars’ta bir gün, Dünya’dakinden yalnızca 37 dakika daha uzun.', 1, TRUE),
('jupiter', 'Jüpiter', 'Gaz Devi', 'Güneş Sistemi’nin en büyük gezegeni ve güçlü manyetik alanıyla dev bir kozmik koruyucu.', 'Gaz Devi', '♃', 'jupiter', '778 milyon km', 4333, 69911, '-110°C', 95, 'Büyük Kırmızı Leke, yüzyıllardır devam eden dev bir fırtınadır.', 2, TRUE),
('saturn', 'Satürn', 'Halkalı Gezegen', 'Buz ve kaya parçalarından oluşan eşsiz halkalarıyla gökyüzünün en tanınan gezegeni.', 'Gaz Devi', '♄', 'saturn', '1,4 milyar km', 10759, 58232, '-140°C', 146, 'Satürn’ün yoğunluğu sudan daha azdır; dev bir küvette yüzebilirdi.', 3, TRUE),
('venus', 'Venüs', 'Bulutların Altında', 'Kalın atmosferi ve yoğun sera etkisiyle Güneş Sistemi’nin en sıcak gezegeni.', 'Karasal Gezegen', '♀', 'venus', '108 milyon km', 224.7, 6051.8, '465°C', 0, 'Venüs’te bir gün, bir yıldan daha uzun sürer.', 4, FALSE),
('mercury', 'Merkür', 'Güneşe En Yakın', 'Küçük, hızlı ve sıcaklık farkları en yüksek olan gezegen.', 'Karasal Gezegen', '☿', 'mercury', '58 milyon km', 88, 2439.7, '-180°C ile 430°C', 0, 'Merkür’de Güneş doğudan doğar ama gökyüzünde bazen geri dönüyor gibi görünür.', 5, FALSE);

INSERT INTO glossary_terms (category_id, slug, term, short_definition, full_definition, difficulty, example_text, is_featured)
SELECT id, 'kara-delik', 'Kara delik', 'Işığın bile kaçamadığı, uzay-zamanda çok güçlü çekim alanına sahip bölge.', 'Çok büyük bir yıldızın yakıtını tüketip kendi içine çökmesiyle oluşabilen kara deliklerin çekim gücü olağanüstüdür. Olay ufku adı verilen sınırın içinden ışık bile geri dönemez.', 'orta', 'Bir kara deliği doğrudan göremeyiz; çevresindeki maddenin hareketinden varlığını anlayabiliriz.', TRUE FROM content_categories WHERE slug = 'egitim-etkilesim';
INSERT INTO glossary_terms (category_id, slug, term, short_definition, full_definition, difficulty, example_text, is_featured)
SELECT id, 'isik-yili', 'Işık yılı', 'Işığın bir yılda aldığı mesafeyi ifade eden uzaklık ölçüsü.', 'Işık yılı zaman değil, mesafe birimidir. Işık bir saniyede yaklaşık 300 bin kilometre yol alır ve bir yılda yaklaşık 9,46 trilyon kilometreye ulaşır.', 'baslangic', 'Proxima Centauri yaklaşık 4,24 ışık yılı uzaklıktadır.', TRUE FROM content_categories WHERE slug = 'egitim-etkilesim';
INSERT INTO glossary_terms (category_id, slug, term, short_definition, full_definition, difficulty, example_text, is_featured)
SELECT id, 'bulutsu', 'Bulutsu', 'Uzayda gaz ve tozdan oluşan devasa bulut.', 'Bulutsular, yeni yıldızların doğduğu bölgeler olabilir. Bazıları ise ömrünü tamamlayan yıldızların geride bıraktığı gaz ve tozdan oluşur.', 'baslangic', 'Orion Bulutsusu, yıldız oluşumunu gözlemlemek için en bilinen bölgelerden biridir.', TRUE FROM content_categories WHERE slug = 'egitim-etkilesim';
INSERT INTO glossary_terms (category_id, slug, term, short_definition, full_definition, difficulty, example_text)
SELECT id, 'exoplanet', 'Ötegezegen', 'Güneş Sistemi’nin dışında, başka bir yıldızın etrafında dönen gezegen.', 'Ötegezegenler, başka yıldız sistemlerinde bulunan gezegenlerdir. Bazıları kayalık, bazıları gaz devi olabilir; yaşam arayışında önemli hedeflerdir.', 'orta', 'Bilim insanları, yıldızının önünden geçen ötegezegenleri ışık değişimlerinden tespit edebilir.' FROM content_categories WHERE slug = 'egitim-etkilesim';

INSERT INTO discoveries (category_id, slug, title, summary, content, cover_class, author_name, source_name, reading_minutes, published_at, is_featured)
SELECT id, 'james-webb-yildiz-dogumu', 'James Webb, yıldızların doğum anını gözlemledi', 'Yeni görüntüler, yıldızların doğduğu gaz ve toz bulutlarının ayrıntılarını ortaya çıkardı.', 'James Webb Uzay Teleskobu’nun kızılötesi gözlemleri, yoğun gaz ve toz bulutlarının ardındaki genç yıldızları incelememizi sağlıyor. Bu veriler, yıldız sistemlerinin nasıl oluştuğunu anlamamıza yardımcı oluyor.', 'nebula', 'Kozmos Bilim Ekibi', 'NASA / ESA / CSA', 4, '2024-11-15 10:00:00+03', TRUE FROM content_categories WHERE slug = 'bilim-kesif';
INSERT INTO discoveries (category_id, slug, title, summary, content, cover_class, author_name, source_name, reading_minutes, published_at, is_featured)
SELECT id, 'ayin-karanlik-yuzu', 'Ay’ın karanlık yüzünden gelen yeni sinyaller', 'Ay’ın Dünya’dan görünmeyen yüzü, geçmişi hakkında yeni ipuçları taşıyor.', 'Ay’ın uzak yüzü, Dünya’dan doğrudan görülmediği için bilim insanları için özel bir araştırma alanıdır. Yeni görevler bu bölgedeki kayaçların ve kraterlerin geçmişini daha iyi anlamamızı sağlıyor.', 'moon', 'Kozmos Bilim Ekibi', 'Uzay Ajansları Ortaklığı', 3, '2024-11-08 10:00:00+03', FALSE FROM content_categories WHERE slug = 'bilim-kesif';
INSERT INTO discoveries (category_id, slug, title, summary, content, cover_class, author_name, source_name, reading_minutes, published_at, is_featured)
SELECT id, 'kara-delik-ne-kadar-buyuk', 'Bir kara delik gerçekten ne kadar büyük olabilir?', 'Kozmik devlerin boyutlarını anlamak için olay ufkuna ve çevresindeki diske bakıyoruz.', 'Kara deliklerin gerçek boyutunu anlamak için genellikle olay ufkunun çapı ve çevresindeki sıcak madde diski incelenir. Süper kütleli kara delikler, Güneş’in milyonlarca hatta milyarlarca katı kütleye sahip olabilir.', 'black-hole', 'Kozmos Bilim Ekibi', 'Kozmos Editörlüğü', 4, '2024-11-20 10:00:00+03', TRUE FROM content_categories WHERE slug = 'bilim-kesif';

INSERT INTO technologies (category_id, slug, name, short_description, description, technology_type, is_featured)
SELECT id, 'uzay-teleskoplari', 'Uzay teleskopları', 'Atmosferin dışından evreni gözlemleyen dev gözler.', 'Uzay teleskopları, Dünya atmosferinin bulanıklığından etkilenmeden uzak galaksileri ve yıldızları gözlemlememizi sağlar.', 'Gözlem', TRUE FROM content_categories WHERE slug = 'teknoloji-muhendislik';
INSERT INTO technologies (category_id, slug, name, short_description, description, technology_type, is_featured)
SELECT id, 'yeniden-kullanilabilir-roket', 'Yeniden kullanılabilir roketler', 'Uzay yolculuğunun maliyetini azaltan mühendislik harikası.', 'Roketlerin bazı bölümlerinin Dünya’ya geri dönüp yeniden kullanılması, uzay görevlerini daha sürdürülebilir ve ekonomik hale getirir.', 'Ulaşım', TRUE FROM content_categories WHERE slug = 'teknoloji-muhendislik';
INSERT INTO technologies (category_id, slug, name, short_description, description, technology_type)
SELECT id, 'mars-gezgini', 'Mars gezginleri', 'Başka bir gezegenin yüzeyinde bilim yapan robot kaşifler.', 'Mars gezginleri, kayaçları analiz eder, fotoğraflar çeker ve gelecekteki insanlı görevler için önemli veriler toplar.', 'Robotik' FROM content_categories WHERE slug = 'teknoloji-muhendislik';

INSERT INTO activities (category_id, slug, title, description, activity_type, duration_minutes, difficulty, is_featured)
SELECT id, 'roket-firlatma', 'Roket fırlatma oyunu', 'Yakıtını ve yörüngeni doğru ayarla, roketini güvenle uzaya gönder.', 'oyun', 8, 'orta', TRUE FROM content_categories WHERE slug = 'eglence';
INSERT INTO activities (category_id, slug, title, description, activity_type, duration_minutes, difficulty, is_featured)
SELECT id, 'kozmik-bulmaca', 'Kozmik kelime bulmacası', 'Uzay terimlerini eşleştirerek gizli mesajı ortaya çıkar.', 'bulmaca', 5, 'kolay', TRUE FROM content_categories WHERE slug = 'eglence';
INSERT INTO activities (category_id, slug, title, description, activity_type, duration_minutes, difficulty, is_featured)
SELECT id, 'iss-sanal-tur', 'ISS 360° sanal turu', 'Uluslararası Uzay İstasyonu’nun modüllerini keşfet.', 'sanal-tur', 12, 'kolay', TRUE FROM content_categories WHERE slug = 'eglence';

INSERT INTO quizzes (category_id, slug, title, description, time_limit_seconds)
SELECT id, 'uzay-kasifi-mini-quiz', 'Uzay Kaşifi Mini Quiz', '5 soruda uzay bilginin ne kadar güçlü olduğunu test et.', 120 FROM content_categories WHERE slug = 'egitim-etkilesim';

INSERT INTO quiz_questions (quiz_id, question_text, explanation, sort_order)
SELECT id, 'Güneş Sistemi’mizin merkezinde ne bulunur?', 'Güneş, sistemimizdeki tüm gezegenlerin etrafında dolandığı bir yıldızdır.', 1 FROM quizzes WHERE slug = 'uzay-kasifi-mini-quiz';
INSERT INTO quiz_questions (quiz_id, question_text, explanation, sort_order)
SELECT id, 'Kızıl Gezegen olarak bilinen gezegen hangisidir?', 'Mars yüzeyindeki demir oksit nedeniyle kırmızımsı görünür.', 2 FROM quizzes WHERE slug = 'uzay-kasifi-mini-quiz';
INSERT INTO quiz_questions (quiz_id, question_text, explanation, sort_order)
SELECT id, 'Işık yılı neyi ölçmek için kullanılır?', 'Işık yılı bir zaman değil, ışığın bir yılda aldığı mesafedir.', 3 FROM quizzes WHERE slug = 'uzay-kasifi-mini-quiz';

INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'A', 'Bir yıldız', TRUE FROM quiz_questions WHERE sort_order = 1;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'B', 'Bir gezegen', FALSE FROM quiz_questions WHERE sort_order = 1;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'C', 'Bir uydu', FALSE FROM quiz_questions WHERE sort_order = 1;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'D', 'Bir galaksi', FALSE FROM quiz_questions WHERE sort_order = 1;

INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'A', 'Venüs', FALSE FROM quiz_questions WHERE sort_order = 2;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'B', 'Mars', TRUE FROM quiz_questions WHERE sort_order = 2;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'C', 'Merkür', FALSE FROM quiz_questions WHERE sort_order = 2;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'D', 'Satürn', FALSE FROM quiz_questions WHERE sort_order = 2;

INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'A', 'Sıcaklık', FALSE FROM quiz_questions WHERE sort_order = 3;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'B', 'Zaman', FALSE FROM quiz_questions WHERE sort_order = 3;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'C', 'Uzaklık', TRUE FROM quiz_questions WHERE sort_order = 3;
INSERT INTO quiz_question_options (question_id, option_key, option_text, is_correct)
SELECT id, 'D', 'Hız', FALSE FROM quiz_questions WHERE sort_order = 3;

COMMIT;
SET FOREIGN_KEY_CHECKS = 1;

-- Sık kullanılacak örnek sorgular:
-- SELECT * FROM planets WHERE is_active = TRUE ORDER BY sort_order;
-- SELECT * FROM discoveries WHERE is_published = TRUE ORDER BY published_at DESC LIMIT 10;
-- SELECT * FROM glossary_terms
--   WHERE MATCH(term, short_definition, full_definition)
--   AGAINST ('kara delik' IN NATURAL LANGUAGE MODE);
-- SELECT q.question_text, o.option_key, o.option_text, o.is_correct
--   FROM quiz_questions q JOIN quiz_question_options o ON o.question_id = q.id
--   WHERE q.quiz_id = 1 ORDER BY q.sort_order, o.option_key;
