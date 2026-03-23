-- Ajouter l'URL du CV (PDF ou .doc) au profil
ALTER TABLE users ADD COLUMN cv_url VARCHAR(512) DEFAULT NULL AFTER avatar_url;
