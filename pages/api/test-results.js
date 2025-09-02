import Database from 'better-sqlite3';

const db = new Database('./db/database.sqlite');

export default async function handler(_req, res) {
    try {
        const results = db.prepare(`
            SELECT 
                s.name as site,
                p.path as page,
                tr.diffPixels,
                tr.timestamp
            FROM test_results tr
            JOIN pages p ON tr.pageId = p.id
            JOIN sites s ON p.siteId = s.id
            WHERE tr.id IN (
                SELECT MAX(id) 
                FROM test_results 
                GROUP BY pageId
            )
            ORDER BY s.name, p.path
        `).all();

        res.json({ results });
    } catch (error) {
        res.json({ results: [] });
    }
}