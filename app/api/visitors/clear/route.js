import fs from 'fs';
import path from 'path';

const ADMIN_PASSWORD = 'admin';
const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'visitors.json');

export async function POST(request) {
    const authHeader = request.headers.get('authorization');
    const expectedToken = Buffer.from(ADMIN_PASSWORD).toString('base64');
    
    if (!authHeader || authHeader !== `Bearer ${expectedToken}`) {
        return new Response(JSON.stringify({ error: 'Unauthorized access.' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
        });
    }
    
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf8');
        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: 'Failed to clear logs.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
