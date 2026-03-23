-- Mérite Economy : utilisateurs (travailleurs) et compétences
USE merite_economy;

CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(191) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE DEFAULT NULL,
  avatar_url VARCHAR(512) DEFAULT NULL,
  cv_url VARCHAR(512) DEFAULT NULL,
  address_line VARCHAR(255) DEFAULT NULL,
  city VARCHAR(100) DEFAULT NULL,
  postal_code VARCHAR(20) DEFAULT NULL,
  country VARCHAR(100) DEFAULT NULL,
  phone VARCHAR(50) DEFAULT NULL,
  plan ENUM('free', 'paid') DEFAULT 'free',
  role ENUM('worker', 'moderator') DEFAULT 'worker',
  hours_balance DECIMAL(10,2) DEFAULT 1.00,
  moderator_hours_balance DECIMAL(10,2) DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_skills (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_skills_user (user_id)
);

-- Offre de service : A propose une de ses compétences à B (B reçoit dans "Offres de services")
CREATE TABLE IF NOT EXISTS service_offers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  from_user_id INT NOT NULL,
  to_user_id INT NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_offers_to (to_user_id),
  INDEX idx_offers_from (from_user_id)
);

-- Demande de service : A demande un service (compétence) à B (B reçoit dans "Demandes de services")
CREATE TABLE IF NOT EXISTS service_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  from_user_id INT NOT NULL,
  to_user_id INT NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_requests_to (to_user_id),
  INDEX idx_requests_from (from_user_id)
);

-- Notifications (acceptation offre/demande)
CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  link VARCHAR(512),
  read_at DATETIME DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user (user_id)
);

-- Accords de service (créés à l'acceptation), calendrier + horodateur
CREATE TABLE IF NOT EXISTS service_agreements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  offer_id INT DEFAULT NULL,
  request_id INT DEFAULT NULL,
  provider_user_id INT NOT NULL,
  client_user_id INT NOT NULL,
  skill_name VARCHAR(120) NOT NULL,
  estimated_hours DECIMAL(6,2) NOT NULL,
  status ENUM('agreed', 'in_progress', 'completed') DEFAULT 'agreed',
  scheduled_at DATETIME DEFAULT NULL,
  started_at DATETIME DEFAULT NULL,
  ended_at DATETIME DEFAULT NULL,
  hours_actual DECIMAL(6,2) DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (offer_id) REFERENCES service_offers(id) ON DELETE SET NULL,
  FOREIGN KEY (request_id) REFERENCES service_requests(id) ON DELETE SET NULL,
  FOREIGN KEY (provider_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (client_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_agreements_provider (provider_user_id),
  INDEX idx_agreements_client (client_user_id)
);

-- Satisfaction (confiance) après réalisation
CREATE TABLE IF NOT EXISTS satisfaction_ratings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  agreement_id INT NOT NULL,
  rater_user_id INT NOT NULL,
  rated_user_id INT NOT NULL,
  rating TINYINT NOT NULL,
  comment TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (agreement_id) REFERENCES service_agreements(id) ON DELETE CASCADE,
  FOREIGN KEY (rater_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (rated_user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_agreement_rater (agreement_id, rater_user_id)
);
