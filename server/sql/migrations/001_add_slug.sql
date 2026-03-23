-- Si la table users existe déjà sans slug, exécuter :
ALTER TABLE users ADD COLUMN slug VARCHAR(100) UNIQUE DEFAULT NULL AFTER name;
