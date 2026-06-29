import fs from 'fs';
import path from 'path';

const ADMIN_PASSWORD = 'admin';
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'visitors.json');

// Ensure directory and file exist
function initDb() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
    }
}

// GET: Fetch all visitor logs (admin only)
export async function GET(request) {
    initDb();
    
    const authHeader = request.headers.get('authorization');
    const expectedToken = Buffer.from(ADMIN_PASSWORD).toString('base64');
    
    if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
        return new Response(JSON.stringify({ error: 'Unauthorized access.' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
        });
    }
    
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        const visitors = JSON.parse(data);
        return new Response(JSON.stringify(visitors), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: 'Failed to read logs.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

// POST: Log a new visitor
export async function POST(request) {
    initDb();
    
    try {
        const body = await request.json();
        const { name, relation } = body;
        
        if (!name || !relation) {
            return new Response(JSON.stringify({ error: 'Name and relationship are required.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        
        const ip = request.headers.get('x-forwarded-for') || 'Unknown';
        const userAgent = request.headers.get('user-agent') || 'Unknown';
        
        const newVisitor = {
            id: Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
            name: name.trim(),
            relation: relation.trim(),
            timestamp: new Date().toISOString(),
            ip: ip.split(',')[0].trim(), // Get client IP
            userAgent: userAgent
        };
        
        let visitors = [];
        try {
            const data = fs.readFileSync(DATA_FILE, 'utf8');
            visitors = JSON.parse(data);
        } catch (parseErr) {
            visitors = [];
        }
        
        visitors.unshift(newVisitor);
        fs.writeFileSync(DATA_FILE, JSON.stringify(visitors, null, 2), 'utf8');
        
        return new Response(JSON.stringify({ success: true, visitorId: newVisitor.id }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: 'Failed to record visitor.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
