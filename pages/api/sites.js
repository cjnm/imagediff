import Database from 'better-sqlite3';

const db = new Database('./db/database.sqlite');

function validateUrl(url) {
    try {
        const urlObj = new URL(url);
        // Ensure it's http or https
        if (!['http:', 'https:'].includes(urlObj.protocol)) {
            return false;
        }
        // Remove trailing slash for consistency
        return urlObj.toString().replace(/\/$/, '');
    } catch {
        return false;
    }
}

export default async function handler(req, res) {
    if (req.method === 'GET') {
        // Get all sites with their pages
        const sites = db.prepare('SELECT * FROM sites').all();
        const sitesWithPages = sites.map(site => {
            const pages = db.prepare('SELECT * FROM pages WHERE siteId = ?').all(site.id);
            return { ...site, pages };
        });
        return res.json({ sites: sitesWithPages });
    }

    if (req.method === 'POST') {
        // Add new site
        const { name, baseUrl } = req.body;
        if (!name || !baseUrl) {
            return res.status(400).json({ error: 'Name and baseUrl are required' });
        }

        const cleanUrl = validateUrl(baseUrl);
        if (!cleanUrl) {
            return res.status(400).json({ error: 'Invalid URL format. Please use http:// or https://' });
        }

        try {
            const result = db.prepare('INSERT INTO sites (name, baseUrl) VALUES (?, ?)').run(name, cleanUrl);
            return res.json({ success: true, id: result.lastInsertRowid });
        } catch (error) {
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                return res.status(400).json({ error: 'Site name already exists' });
            }
            return res.status(500).json({ error: 'Database error' });
        }
    }

    if (req.method === 'PUT') {
        // Update site
        const { id, name, baseUrl } = req.body;
        if (!id || !name || !baseUrl) {
            return res.status(400).json({ error: 'ID, name and baseUrl are required' });
        }

        const cleanUrl = validateUrl(baseUrl);
        if (!cleanUrl) {
            return res.status(400).json({ error: 'Invalid URL format. Please use http:// or https://' });
        }

        try {
            db.prepare('UPDATE sites SET name = ?, baseUrl = ? WHERE id = ?').run(name, cleanUrl, id);
            return res.json({ success: true });
        } catch (error) {
            if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                return res.status(400).json({ error: 'Site name already exists' });
            }
            return res.status(500).json({ error: 'Database error' });
        }
    }

    if (req.method === 'DELETE') {
        // Delete site and its pages
        const { id } = req.query;
        if (!id) {
            return res.status(400).json({ error: 'Site ID is required' });
        }

        try {
            // Delete test results first
            db.prepare(`
                DELETE FROM test_results 
                WHERE pageId IN (SELECT id FROM pages WHERE siteId = ?)
            `).run(id);
            // Delete pages
            db.prepare('DELETE FROM pages WHERE siteId = ?').run(id);
            // Delete site
            db.prepare('DELETE FROM sites WHERE id = ?').run(id);
            return res.json({ success: true });
        } catch (error) {
            return res.status(500).json({ error: 'Database error' });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
}