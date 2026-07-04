const ADMIN_PASSWORD = 'admin';
console.log(ADMIN_PASSWORD);
export async function POST(request) {
    try {
        const body = await request.json();
        const { password } = body;

        if (password === ADMIN_PASSWORD) {
            const token = Buffer.from(ADMIN_PASSWORD).toString('base64');
            return new Response(JSON.stringify({ success: true, token }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        return new Response(JSON.stringify({ error: 'Incorrect credentials.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: 'Invalid request body.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
