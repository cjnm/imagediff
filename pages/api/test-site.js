import Database from 'better-sqlite3';
import { takeScreenshotBatch, closeSharedBrowser } from '../../lib/visual';

const db = new Database('./db/database.sqlite');

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { siteId } = req.body;
    if (!siteId) {
        return res.status(400).json({ error: 'Site ID is required' });
    }

    try {
        const site = db.prepare('SELECT * FROM sites WHERE id = ?').get(siteId);
        if (!site) {
            return res.status(404).json({ error: 'Site not found' });
        }

        const pages = db.prepare('SELECT * FROM pages WHERE siteId = ?').all(siteId);
        if (pages.length === 0) {
            return res.json({ results: [] });
        }

        console.log(`Starting screenshot process for site: ${site.name} (${pages.length} pages)`);

        // Prepare site data for batch processing
        const siteWithPages = { ...site, pages };

        // Use batch processing for better performance
        const batchResults = await takeScreenshotBatch([siteWithPages]);

        // Process results and save to database
        const results = [];
        for (const result of batchResults) {
            try {
                const page = pages.find(p => p.path === result.page);

                if (page && result.success) {
                    db.prepare(`
                        INSERT INTO test_results(pageId, timestamp, diffPixels, approved)
                        VALUES(?,?,?,0)
                    `).run(page.id, new Date().toISOString(), result.diffPixels);

                    results.push({
                        site: result.site,
                        page: result.page,
                        diffPixels: result.diffPixels
                    });
                } else if (page) {
                    // Record failed test
                    db.prepare(`
                        INSERT INTO test_results(pageId, timestamp, diffPixels, approved)
                        VALUES(?,?,?,0)
                    `).run(page.id, new Date().toISOString(), -1);

                    results.push({
                        site: result.site,
                        page: result.page,
                        diffPixels: -1,
                        error: result.error
                    });
                }
            } catch (dbError) {
                console.error(`Database error for ${result.site}${result.page}:`, dbError);
            }
        }

        console.log(`Site screenshot process completed for ${site.name}. ${results.length} results processed`);

        // Clean up shared browser resources
        await closeSharedBrowser();

        res.json({ results });

    } catch (error) {
        console.error('Error in test-site handler:', error);

        // Clean up on error
        try {
            await closeSharedBrowser();
        } catch (cleanupError) {
            console.warn('Error during cleanup:', cleanupError);
        }

        res.status(500).json({
            error: 'Failed to test site',
            details: error.message
        });
    }
}