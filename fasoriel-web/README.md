# FASO RIEL – Plateforme Web

## Comment lancer le projet

### Prérequis
- Node.js installé (https://nodejs.org)
- Un terminal (CMD, PowerShell ou Terminal)

### Installation

1. Décompressez le fichier ZIP
2. Ouvrez le terminal dans le dossier `fasoriel-platform`
3. Tapez ces commandes :

```bash
npm install
npm start
```

4. Le site s'ouvre automatiquement sur http://localhost:3000

## Comptes de test

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | admin@fasoriel.com | admin123 |
| Technicien | tech1@fasoriel.com | tech123 |
| Client | client1@fasoriel.com | client123 |

## Structure des fichiers

```
fasoriel-platform/
├── public/
│   └── index.html
├── src/
│   ├── index.js              ← Point d'entrée
│   ├── App.jsx               ← Application principale
│   ├── context/
│   │   └── AuthContext.jsx   ← Gestion authentification
│   ├── data/
│   │   └── mockData.js       ← Données de test
│   └── pages/
│       ├── LoginPage.jsx     ← Page de connexion
│       ├── AdminPages.jsx    ← Pages administrateur
│       ├── TechnicienPages.jsx ← Pages technicien
│       └── ClientPages.jsx   ← Pages client
└── package.json
```
