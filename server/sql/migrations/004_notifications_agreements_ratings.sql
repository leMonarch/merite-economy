-- Migration fusionnée 004+005+006 : notifications, accords de service, satisfaction

-- Notifications : l'initiateur (offre/demande) reçoit une notification à l'acceptation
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
  INDEX idx_notif_user (user_id),
  INDEX idx_notif_read (user_id, read_at)
);

-- Accord de service : créé à l'acceptation d'une offre ou demande. Calendrier + horodateur.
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
  INDEX idx_agreements_client (client_user_id),
  INDEX idx_agreements_status (status)
);

-- Satisfaction (confiance) : note après réalisation du travail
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
  UNIQUE KEY uq_agreement_rater (agreement_id, rater_user_id),
  INDEX idx_ratings_rated (rated_user_id)
);
