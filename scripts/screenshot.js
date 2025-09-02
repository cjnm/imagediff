import Database from 'better-sqlite3';
import { takeScreenshot } from '../lib/visual.js';

const db = new Database('./db/database.sqlite');

async function runScreenshots() {
    const sites = db.prepare('SELECT * FROM sites').all();

    for (const site of sites) {
        const pages = db.prepare('SELECT * FROM pages WHERE siteId = ?').all(site.id);

        for (const page of pages) {
            const url = site.baseUrl + page.path;
            console.log(`Taking screenshot for: ${url}`);

            try {
                const { diffPixels } = await takeScreenshot(site.name, url);
                console.log(`Screenshot completed. Diff pixels: ${diffPixels}`);
            } catch (error) {
                console.error(`Error taking screenshot for ${url}:`, error);
            }
        }
    }

    db.close();
}

runScreenshots().catch(console.error);