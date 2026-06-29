const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Admin Password (Change this to personalize access)
const ADMIN_PASSWORD = 'admin'; 

// Database File Path
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'visitors.json');

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// Ensure local database directory and file exist
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR);
}
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
}

// ─── API: LOG A NEW VISITOR ──────────────────────────────────
app.post('/api/visitors', (e, res) => {
    const { name, relation } = e.body;

    if (!name || !relation) {
        return res.status(400).json({ error: 'Name and relationship are required.' });
    }

    // Capture visitor details
    const newVisitor = {
        id: Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
        name: name.trim(),
        relation: relation.trim(),
        timestamp: new Date().toISOString(),
        ip: e.headers['x-forwarded-for'] || e.socket.remoteAddress || 'Unknown',
        userAgent: e.headers['user-agent'] || 'Unknown'
    };

    // Read existing database
    fs.readFile(DATA_FILE, 'utf8', (err, data) => {
        let visitors = [];
        if (!err) {
            try {
                visitors = JSON.parse(data);
            } catch (parseErr) {
                visitors = [];
            }
        }

        visitors.unshift(newVisitor); // Add to the top of logs (latest first)

        // Write back to JSON file
        fs.writeFile(DATA_FILE, JSON.stringify(visitors, null, 2), 'utf8', (writeErr) => {
            if (writeErr) {
                console.error('Database write error:', writeErr);
                return res.status(500).json({ error: 'Failed to record visitor.' });
            }
            res.status(201).json({ success: true, visitorId: newVisitor.id });
        });
    });
});

// ─── API: ADMIN LOGIN ──────────────────────────────────────
app.post('/api/admin/login', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        return res.json({ success: true, token: Buffer.from(ADMIN_PASSWORD).toString('base64') });
    }
    res.status(401).json({ error: 'Incorrect credentials.' });
});

// ─── API: FETCH ALL VISITOR LOGS (ADMIN ONLY) ──────────────
app.get('/api/visitors', (req, res) => {
    const authHeader = req.headers.authorization;
    const expectedToken = Buffer.from(ADMIN_PASSWORD).toString('base64');

    if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
        return res.status(403).json({ error: 'Unauthorized access.' });
    }

    fs.readFile(DATA_FILE, 'utf8', (err, data) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to read logs.' });
        }
        try {
            const visitors = JSON.parse(data);
            res.json(visitors);
        } catch (parseErr) {
            res.status(500).json({ error: 'Corrupt logs file.' });
        }
    });
});

// ─── API: CLEAR ALL LOGS (ADMIN ONLY) ───────────────────────
app.post('/api/visitors/clear', (req, res) => {
    const authHeader = req.headers.authorization;
    const expectedToken = Buffer.from(ADMIN_PASSWORD).toString('base64');

    if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
        return res.status(403).json({ error: 'Unauthorized access.' });
    }

    fs.writeFile(DATA_FILE, JSON.stringify([], null, 2), 'utf8', (writeErr) => {
        if (writeErr) {
            return res.status(500).json({ error: 'Failed to clear logs.' });
        }
        res.json({ success: true });
    });
});

// Fallback to serve index.html for undefined routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`===================================================`);
    console.log(`PORTFOLIO SERVER STARTED SUCCESSFULLY`);
    console.log(`Running locally at: http://localhost:${PORT}`);
    console.log(`Visitor database located at: ${DATA_FILE}`);
    console.log(`===================================================`);
});
