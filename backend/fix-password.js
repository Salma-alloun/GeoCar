const bcrypt = require('bcrypt');
const { Client } = require('pg');
require('dotenv').config(); // Pour lire ton fichier .env

// On se connecte à ta base de données en utilisant tes identifiants .env
const client = new Client({
  user: process.env.DB_USERNAME || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_DATABASE || 'geocar', // Vérifie le nom de ta base ici
  password: process.env.DB_PASSWORD,             // Ton mot de passe pgAdmin
  port: parseInt(process.env.DB_PORT || '5432', 10),
});

async function run() {
  try {
    await client.connect();
    console.log('Connecté à PostgreSQL.');

    // 1. Générer un hash BCRYPT PARFAIT pour "admin123"
    const hash = await bcrypt.hash('admin123', 10);
    console.log('Hash parfait généré :', hash);

    // 2. Mettre à jour l'Admin
    const resAdmin = await client.query(
      `UPDATE admin_accounts SET password_hash = $1 WHERE email = 'admin@geocar.com'`,
      [hash]
    );
    console.log(`✅ Admin mis à jour (${resAdmin.rowCount} ligne).`);

    // 3. Mettre à jour TOUS les clients (pour être sûr qu'ils aient tous admin123)
    const resUsers = await client.query(
      `UPDATE users SET password_hash = $1`,
      [hash]
    );
    console.log(`✅ Tous les clients mis à jour (${resUsers.rowCount} lignes).`);

    console.log('🎉 Opération terminée avec succès !');
  } catch (err) {
    console.error('❌ Erreur :', err);
  } finally {
    await client.end();
  }
}

run();