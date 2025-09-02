import Database from 'better-sqlite3';

const db = new Database('./db/database.sqlite');

export default async function handler(req, res) {
    const { siteId, siteName } = req.query;

    if (!siteId && !siteName) {
        return res.status(400).json({ error: 'Site ID or site name is required' });
    }

    try {
        let query;
        let params;

        if (siteId) {
            query = `
                SELECT 
                    s.name as site,
                    p.path as page,
                    tr.diffPixels,
                    tr.timestamp
                FROM test_results tr
                JOIN pages p ON tr.pageId = p.id
                JOIN sites s ON p.siteId = s.id
                WHERE s.id = ? AND tr.id IN (
                    SELECT MAX(id) 
                    FROM test_results 
                    GROUP BY pageId
                )
                ORDER BY p.path
            `;
            params = [siteId];
        } else {
            query = `
                SELECT 
                    s.name as site,
                    p.path as page,
                    tr.diffPixels,
                    tr.timestamp
                FROM test_results tr
                JOIN pages p ON tr.pageId = p.id
                JOIN sites s ON p.siteId = s.id
                WHERE s.name = ? AND tr.id IN (
                    SELECT MAX(id) 
                    FROM test_results 
                    GROUP BY pageId
                )
                ORDER BY p.path
            `;
            params = [siteName];
        }

        const results = db.prepare(query).all(...params);
        res.json({ results });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
}