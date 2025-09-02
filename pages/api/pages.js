import Database from 'better-sqlite3';

const db = new Database('./db/database.sqlite');

function validatePath(path) {
    // Ensure path starts with /
    if (!path.startsWith('/')) {
        path = '/' + path;
    }
    // Remove trailing slash unless it's root
    if (path !== '/' && path.endsWith('/')) {
        path = path.slice(0, -1);
    }
    return path;
}

export default async function handler(req, res) {
    if (req.method === 'POST') {
        // Add new page to a site
        const { siteId, path } = req.body;
        if (!siteId || !path) {
            return res.status(400).json({ error: 'SiteId and path are required' });
        }

        const cleanPath = validatePath(path);

        try {
            const result = db.prepare('INSERT INTO pages (siteId, path) VALUES (?, ?)').run(siteId, cleanPath);
            return res.json({ success: true, id: result.lastInsertRowid });
        } catch (error) {
            return res.status(500).json({ error: 'Database error' });
        }
    }

    if (req.method === 'PUT') {
        // Update page
        const { id, path } = req.body;
        if (!id || !path) {
            return res.status(400).json({ error: 'ID and path are required' });
        }

        const cleanPath = validatePath(path);

        try {
            db.prepare('UPDATE pages SET path = ? WHERE id = ?').run(cleanPath, id);
            return res.json({ success: true });
        } catch (error) {
            return res.status(500).json({ error: 'Database error' });
        }
    }

    if (req.method === 'DELETE') {
        // Delete page
        const { id } = req.query;
        if (!id) {
            return res.status(400).json({ error: 'Page ID is required' });
        }

        try {
            // Delete test results first
            db.prepare('DELETE FROM test_results WHERE pageId = ?').run(id);
            // Delete page
            db.prepare('DELETE FROM pages WHERE id = ?').run(id);
            return res.json({ success: true });
        } catch (error) {
            return res.status(500).json({ error: 'Database error' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
}