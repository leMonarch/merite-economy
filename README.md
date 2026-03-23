# Mérite Economy

Stack **PWA** : **Vue 3** (Vite) + **Express** + **MySQL**.

## Structure

```
merite-economy-custom/
├── client/          # Vue 3 + Vite + PWA
│   ├── src/
│   ├── public/
│   └── vite.config.js
├── server/          # Express + MySQL
│   └── src/
│       ├── index.js
│       ├── db.js
│       └── routes/api.js
└── README.md
```

## Prérequis

- Node.js 18+
- MySQL 8 (ou MariaDB)

## Base de données

Créer la base puis les tables :

```sql
CREATE DATABASE merite_economy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Puis exécuter `server/sql/schema.sql` (tables `users`, `user_skills`).

## Démarrage

### 1. Backend (Express + MySQL)

```bash
cd server
cp .env.example .env
# Éditer .env avec vos identifiants MySQL
npm install
npm run dev
```

API : **http://localhost:3000**  
- `GET /api/ping` → `{ "message": "pong" }`  
- `GET /api/health` → `{ "ok": true, "db": true/false }`  
- `GET /api/example` → requête MySQL de test  

### 2. Frontend (Vue 3 PWA)

```bash
cd client
npm install
npm run dev
```

App : **http://localhost:5173**  
Le proxy Vite envoie `/api` vers `http://localhost:3000`.

### 3. Build production

```bash
# Client
cd client && npm run build

# Server
cd server && npm start
```

Servir le dossier `client/dist` avec Express en prod (ou un reverse proxy Nginx).

## Mobile-first et Chrome DevTools

- Le frontend est **mobile-first** : les styles de base ciblent le mobile (320px+), les media queries utilisent `min-width` pour tablette (768px) et desktop (1024px+).
- Les breakpoints sont alignés sur les appareils de l’**inspecteur Chrome** (Device Toolbar) : iPhone SE (320), iPhone 12/14 (375–390), Pixel 5 (412), iPad (768), etc.
- Zones de sécurité (encoches) gérées via `env(safe-area-inset-*)` ; cibles tactiles min. 44px.
- **Tester** : F12 > Toggle device toolbar (Ctrl+Shift+M), puis vérifier plusieurs presets (iPhone SE, iPhone 14, Pixel 5, iPad).

## PWA

- **vite-plugin-pwa** génère le manifest et le service worker au build.
- En dev, la PWA n’est pas forcément installable ; tester avec `npm run build && npm run preview`.
- Ajouter dans `client/public/` :
  - `pwa-192x192.png`
  - `pwa-512x512.png`  
  Sinon le plugin peut utiliser des icônes par défaut selon la config.

## Variables d’environnement (server)

| Variable           | Description        | Défaut        |
|--------------------|--------------------|---------------|
| `PORT`             | Port du serveur   | `3000`        |
| `CLIENT_URL`       | Origine CORS      | `http://localhost:5173` |
| `MYSQL_HOST`       | Hôte MySQL        | `localhost`   |
| `MYSQL_PORT`       | Port MySQL        | `3306`        |
| `MYSQL_USER`       | Utilisateur       | `root`        |
| `MYSQL_PASSWORD`   | Mot de passe      | *(vide)*      |
| `MYSQL_DATABASE`   | Nom de la base    | `merite_economy` |
| `JWT_SECRET`       | Secret pour les JWT (auth) | *(à définir en prod)* |
