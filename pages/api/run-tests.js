import Database from 'better-sqlite3';
import { takeScreenshotBatch, closeSharedBrowser } from '../../lib/visual';
const db = new Database('./db/database.sqlite');

export default async function handler(_req, res) {
    try {
        const sites = db.prepare('SELECT * FROM sites').all();

        // Prepare sites data for batch processing
        const sitesWithPages = sites.map(site => {
            const pages = db.prepare('SELECT * FROM pages WHERE siteId = ?').all(site.id);
            return { ...site, pages };
        });

        console.log(`Starting batch screenshot process for ${sitesWithPages.length} sites`);

        // Use batch processing for better performance
        const batchResults = await takeScreenshotBatch(sitesWithPages);

        // Process results and save to database
        const results = [];
        for (const result of batchResults) {
            try {
                // Find the page ID for database insertion
                const site = sites.find(s => s.name === result.site);
                if (site) {
                    const page = db.prepare('SELECT * FROM pages WHERE siteId = ? AND path = ?')
                        .get(site.id, result.page);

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
                }
            } catch (dbError) {
                console.error(`Database error for ${result.site}${result.page}:`, dbError);
            }
        }

        console.log(`Batch screenshot process completed. ${results.length} results processed`);

        // Clean up shared browser resources
        await closeSharedBrowser();

        res.json({ results });

    } catch (error) {
        console.error('Error in run-tests handler:', error);

        // Clean up on error
        try {
            await closeSharedBrowser();
        } catch (cleanupError) {
            console.warn('Error during cleanup:', cleanupError);
        }

        res.status(500).json({
            error: 'Failed to run tests',
            details: error.message
        });
    }
}
