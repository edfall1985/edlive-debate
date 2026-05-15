-- edLive Debate Platform - MySQL Schema
-- Run this in your MySQL database (153.92.15.62)

-- ===================
-- CREATE DATABASE
-- ===================
CREATE DATABASE IF NOT EXISTS edlive_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE edlive_db;

-- ===================
-- USERS TABLE (SSO Integrated)
-- ===================
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255),
    sso_token VARCHAR(255),
    sso_id VARCHAR(100),
    role ENUM('admin', 'host', 'speaker', 'viewer') DEFAULT 'viewer',
    avatar VARCHAR(10) DEFAULT 'U',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_sso_id (sso_id)
) ENGINE=InnoDB;

-- ===================
-- DEBATES TABLE
-- ===================
CREATE TABLE IF NOT EXISTS debates (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    mosi TEXT NOT NULL,
    status ENUM('scheduled', 'live', 'ended') DEFAULT 'scheduled',
    session ENUM('viewer', 'education', 'enjoy') DEFAULT 'viewer',
    phase ENUM('opening', 'statement', 'crossfire', 'challenge', 'final', 'voting') DEFAULT 'opening',
    scheduled_at DATETIME NOT NULL,
    started_at DATETIME,
    ended_at DATETIME,
    current_speaker_id INT,
    viewer_count INT DEFAULT 0,
    created_by INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_scheduled (scheduled_at),
    INDEX idx_created_by (created_by)
) ENGINE=InnoDB;

-- ===================
-- SPEAKERS TABLE
-- ===================
CREATE TABLE IF NOT EXISTS speakers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(100),
    position ENUM('pro', 'kontra') NOT NULL,
    avatar VARCHAR(10),
    is_active BOOLEAN DEFAULT TRUE,
    is_speaking BOOLEAN DEFAULT FALSE,
    logical_score INT DEFAULT 0,
    display_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_debate (debate_id),
    INDEX idx_position (position)
) ENGINE=InnoDB;

-- ===================
-- VOTES TABLE
-- ===================
CREATE TABLE IF NOT EXISTS votes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    session_id VARCHAR(50),
    choice ENUM('pro', 'kontra') NOT NULL,
    category ENUM('main', 'logical', 'emotional', 'convincing', 'data') DEFAULT 'main',
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_debate (debate_id),
    INDEX idx_user (user_id),
    INDEX idx_category (category)
) ENGINE=InnoDB;

-- ===================
-- COMMENTS TABLE
-- ===================
CREATE TABLE IF NOT EXISTS comments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    username VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    likes INT DEFAULT 0,
    is_moderated BOOLEAN DEFAULT FALSE,
    is_edited BOOLEAN DEFAULT FALSE,
    position ENUM('pro', 'kontra', 'neutral'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_debate (debate_id),
    INDEX idx_moderated (is_moderated),
    INDEX idx_created (created_at)
) ENGINE=InnoDB;

-- ===================
-- MEDIA TABLE (Evidence Board)
-- ===================
CREATE TABLE IF NOT EXISTS media (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    type ENUM('image', 'video', 'pdf', 'article', 'graph', 'document') NOT NULL,
    title VARCHAR(255) NOT NULL,
    url VARCHAR(500) NOT NULL,
    thumbnail_url VARCHAR(500),
    description TEXT,
    uploaded_by VARCHAR(100),
    is_visible BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_debate (debate_id),
    INDEX idx_type (type)
) ENGINE=InnoDB;

-- ===================
-- TIMERS TABLE
-- ===================
CREATE TABLE IF NOT EXISTS timers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT UNIQUE NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    seconds_remaining INT DEFAULT 300,
    total_seconds INT DEFAULT 300,
    is_paused BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ===================
-- AI ANALYSIS TABLE
-- ===================
CREATE TABLE IF NOT EXISTS ai_analysis (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT UNIQUE NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    pro_summary TEXT,
    kontra_summary TEXT,
    conclusion TEXT,
    fallacies JSON,
    key_data JSON,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ===================
-- PARTICIPANT SUBMISSIONS TABLE
-- ===================
CREATE TABLE IF NOT EXISTS participant_submissions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    type ENUM('question', 'challenge', 'evidence') NOT NULL,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    username VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    target_speaker_id INT REFERENCES speakers(id) ON DELETE SET NULL,
    status ENUM('pending', 'approved', 'rejected', 'answered') DEFAULT 'pending',
    answer TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_debate (debate_id),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- ===================
-- TYPINGER CHALLENGES TABLE
-- ===================
CREATE TABLE IF NOT EXISTS typinger_challenges (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    challenge_type ENUM('spam_emoji', 'pro_vs_kontra', 'quickest_typing', 'data_spam', 'opponent_spam') NOT NULL,
    prompt TEXT NOT NULL,
    target_emoji VARCHAR(10),
    is_active BOOLEAN DEFAULT FALSE,
    start_time DATETIME,
    end_time DATETIME,
    participant_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_debate (debate_id),
    INDEX idx_active (is_active)
) ENGINE=InnoDB;

-- ===================
-- DEBATE SESSIONS TABLE
-- ===================
CREATE TABLE IF NOT EXISTS debate_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    debate_id INT NOT NULL REFERENCES debates(id) ON DELETE CASCADE,
    session_type ENUM('viewer', 'education', 'enjoy') NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    duration_seconds INT DEFAULT 0,
    status ENUM('active', 'paused', 'completed') DEFAULT 'active',
    INDEX idx_debate (debate_id)
) ENGINE=InnoDB;

-- ===================
-- VIEWS FOR QUERIES
-- ===================

-- View: Active Live Debates
CREATE OR REPLACE VIEW v_live_debates AS
SELECT d.*, 
       (SELECT COUNT(*) FROM votes WHERE debate_id = d.id) as vote_count,
       (SELECT COUNT(*) FROM comments WHERE debate_id = d.id AND is_moderated = 1) as comment_count
FROM debates d
WHERE d.status = 'live';

-- View: Vote Summary
CREATE OR REPLACE VIEW v_vote_summary AS
SELECT 
    debate_id,
    SUM(CASE WHEN choice = 'pro' THEN 1 ELSE 0 END) as pro_votes,
    SUM(CASE WHEN choice = 'kontra' THEN 1 ELSE 0 END) as kontra_votes,
    COUNT(*) as total_votes,
    SUM(CASE WHEN category = 'logical' AND choice = 'pro' THEN 1 ELSE 0 END) as logical_pro,
    SUM(CASE WHEN category = 'logical' AND choice = 'kontra' THEN 1 ELSE 0 END) as logical_kontra,
    SUM(CASE WHEN category = 'emotional' AND choice = 'pro' THEN 1 ELSE 0 END) as emotional_pro,
    SUM(CASE WHEN category = 'emotional' AND choice = 'kontra' THEN 1 ELSE 0 END) as emotional_kontra,
    SUM(CASE WHEN category = 'convincing' AND choice = 'pro' THEN 1 ELSE 0 END) as convincing_pro,
    SUM(CASE WHEN category = 'convincing' AND choice = 'kontra' THEN 1 ELSE 0 END) as convincing_kontra,
    SUM(CASE WHEN category = 'data' AND choice = 'pro' THEN 1 ELSE 0 END) as data_pro,
    SUM(CASE WHEN category = 'data' AND choice = 'kontra' THEN 1 ELSE 0 END) as data_kontra
FROM votes
GROUP BY debate_id;

-- ===================
-- SAMPLE DATA (For Testing)
-- ===================

INSERT INTO users (username, email, role) VALUES 
('admin', 'admin@edlive.com', 'admin'),
('host1', 'host@edlive.com', 'host');

INSERT INTO debates (title, mosi, status, scheduled_at) VALUES 
('Apakah Indonesia Perlu Keluar dari WTO?', 'Keanggotaan WTO memberikan lebih banyak manfaat daripada kerugian bagi Indonesia', 'live', NOW()),
('Pilpres 2024: Stabilitas vs Perubahan', 'Pemimpin yang stabil lebih baik daripada pemimpin yang melakukan perubahan radikal', 'scheduled', DATE_ADD(NOW(), INTERVAL 1 DAY)),
('Nuclear Energy untuk Indonesia', 'Indonesia perlu mengembangkan energi nuklir untuk memenuhi kebutuhan energi nasional', 'scheduled', DATE_ADD(NOW(), INTERVAL 3 DAY));

INSERT INTO speakers (debate_id, name, role, position, avatar, display_order) VALUES 
(1, 'Andi Pratama', 'Ekonom & Peneliti', 'pro', 'A', 1),
(1, 'Sarah Wijaya', 'Dosen FEUI', 'pro', 'S', 2),
(1, 'Budi Santoso', 'Aktivis Perdagangan', 'kontra', 'B', 3),
(1, 'Dewi Kartika', 'Petani & Aktivis', 'kontra', 'D', 4);

INSERT INTO timers (debate_id, seconds_remaining, total_seconds, is_paused) VALUES 
(1, 180, 300, FALSE),
(2, 300, 300, TRUE),
(3, 300, 300, TRUE);

INSERT INTO media (debate_id, type, title, url, uploaded_by) VALUES 
(1, 'graph', 'Pertumbuhan Ekspor Indonesia', 'https://example.com/graph1.png', 'admin'),
(1, 'article', 'Laporan WTO 2023', 'https://example.com/wto-report.pdf', 'admin'),
(1, 'image', 'Data GDP Indonesia', 'https://example.com/gdp.png', 'host1');

-- Done!
SELECT 'Database schema created successfully!' as message;