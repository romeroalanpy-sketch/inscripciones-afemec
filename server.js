const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { Client } = require('pg');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// ===== CONFIGURACIÓN DE BASE DE DATOS (Híbrida: SQLite local / Postgres nuble) =====
const isPostgres = !!process.env.DATABASE_URL;
let db;
let pgClient;

if (isPostgres) {
    console.log('🚀 Usando PostgreSQL (Nube detected)');
    pgClient = new Client({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
    });
    pgClient.connect()
        .then(() => console.log('📦 Base de datos Postgres conectada'))
        .catch(err => console.error('Error conectando Postgres:', err));

    // Inicializar tabla Postgres
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS players (
            id SERIAL PRIMARY KEY,
            fullName TEXT,
            dni TEXT,
            phone TEXT,
            email TEXT,
            playerType TEXT,
            teamName TEXT,
            category TEXT,
            jerseyNumber TEXT,
            socioName TEXT,
            socioDni TEXT,
            socioPhone TEXT,
            createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    pgClient.query(createTableQuery).catch(err => console.error(err));

} else {
    // SQLite (Local)
    const dbFile = path.join(__dirname, 'afemec.db');
    db = new sqlite3.Database(dbFile, (err) => {
        if (err) console.error('❌ Error al abrir la base de datos:', err.message);
        else console.log('📦 Base de datos Local (SQLite) conectada');
    });

    db.run(`CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fullName TEXT,
        dni TEXT,
        phone TEXT,
        email TEXT,
        playerType TEXT,
        teamName TEXT,
        category TEXT,
        jerseyNumber TEXT,
        socioName TEXT,
        socioDni TEXT,
        socioPhone TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
}

// Helper para consultas compatibles
async function dbRun(sql, params = []) {
    if (isPostgres) {
        // Convertir ? a $1, $2, etc.
        let i = 1;
        const pgSql = sql.replace(/\?/g, () => '$' + (i++));
        const res = await pgClient.query(pgSql, params);
        // Para INSERT, Postgres devuelve 'rows' si usamos RETURNING id. 
        // Si no, no tenemos ID fácil. Asumiremos que el frontend no muere sin ID.
        return { lastID: res.rows[0]?.id || 0 };
    } else {
        return new Promise((resolve, reject) => {
            db.run(sql, params, function (err) {
                if (err) reject(err);
                else resolve({ lastID: this.lastID });
            });
        });
    }
}

async function dbAll(sql, params = []) {
    if (isPostgres) {
        let i = 1;
        const pgSql = sql.replace(/\?/g, () => '$' + (i++));
        const res = await pgClient.query(pgSql, params);
        return res.rows;
    } else {
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }
}

async function dbGet(sql, params = []) {
    if (isPostgres) {
        const rows = await dbAll(sql, params);
        return rows[0];
    } else {
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    }
}

// ===== CONFIGURACIÓN DE EMAIL (Nodemailer) =====
// Email functionality removed as per user request

// ===== API: INSCRIPCIÓN =====
app.post('/api/inscripcion', async (req, res) => {
    console.log('📥 Recibida petición de inscripción:', req.body);
    try {
        const { fullName, dni, phone, email, playerType, teamName, category, jerseyNumber, socioName, socioDni, socioPhone } = req.body;

        const sql = `INSERT INTO players (fullName, dni, phone, email, playerType, teamName, category, jerseyNumber, socioName, socioDni, socioPhone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

        // Ejecutar query (compatible con SQLite y PG)
        const result = await dbRun(sql, [fullName, dni, phone, email, playerType, teamName, category, jerseyNumber, socioName, socioDni, socioPhone]);

        console.log('✅ Jugador inscrito exitosamente:', fullName);
        res.json({ success: true, message: 'Inscripción guardada exitosamente.', id: result.lastID });

    } catch (error) {
        console.error('Error servidor:', error);
        res.status(500).json({ success: false, message: 'Error interno del servidor' });
    }
});

// ===== API: ADMIN =====
// Middleware simple de seguridad (Hardcoded por ahora, idealmente usar tokens)
const adminAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (authHeader === 'Bearer admin123') { // CONTRASEÑA SIMPLE
        next();
    } else {
        res.status(401).json({ error: 'No autorizado' });
    }
};

app.post('/api/admin/login', (req, res) => {
    const { password } = req.body;
    if (password === 'admin123') {
        res.json({ success: true, token: 'admin123' });
    } else {
        res.status(401).json({ success: false, message: 'Contraseña incorrecta' });
    }
});

app.get('/api/admin/players', adminAuth, async (req, res) => {
    try {
        const rows = await dbAll("SELECT * FROM players ORDER BY createdAt DESC");
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/admin/stats', adminAuth, async (req, res) => {
    try {
        // Ejecutar consultas en paralelo
        const [byTeam, byCategory, totalRow] = await Promise.all([
            dbAll("SELECT teamName, COUNT(*) as count FROM players GROUP BY teamName"),
            dbAll("SELECT category, COUNT(*) as count FROM players GROUP BY category"),
            dbGet("SELECT COUNT(*) as total FROM players")
        ]);

        res.json({
            byTeam,
            byCategory,
            total: totalRow ? totalRow.total : 0
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error calculando estadísticas' });
    }
});

// Rutas Frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`\n🚀 Servidor AFEMEC corriendo en http://localhost:${PORT}`);
    console.log(`📊 Base de datos SQLite activa\n`);
});

