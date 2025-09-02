import Database from 'better-sqlite3';
import fs from 'fs-extra';
import path from 'path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const db = new Database('./db/database.sqlite');
const SCREENSHOT_DIR = path.join(process.cwd(), 'public/screenshots');

async function runDiffAnalysis() {
    const sites = db.prepare('SELECT * FROM sites').all();

    for (const site of sites) {
        const pages = db.prepare('SELECT * FROM pages WHERE siteId = ?').all(site.id);

        for (const page of pages) {
            const pageName = page.path === '/' ? 'home' : page.path.replace(/\//g, '_');
            const siteDir = path.join(SCREENSHOT_DIR, site.name);

            const currentPath = path.join(siteDir, `${pageName}_current.png`);
            const previousPath = path.join(siteDir, `${pageName}_previous.png`);
            const diffPath = path.join(siteDir, `${pageName}_diff.png`);

            if (await fs.pathExists(currentPath) && await fs.pathExists(previousPath)) {
                console.log(`Analyzing diff for: ${site.name}${page.path}`);

                try {
                    const img1 = PNG.sync.read(await fs.readFile(previousPath));
                    const img2 = PNG.sync.read(await fs.readFile(currentPath));
                    const { width, height } = img1;
                    const diff = new PNG({ width, height });

                    const diffPixels = pixelmatch(img1.data, img2.data, diff.data, width, height, { threshold: 0.1 });

                    if (diffPixels > 0) {
                        await fs.writeFile(diffPath, PNG.sync.write(diff));
                        console.log(`Diff found: ${diffPixels} pixels different`);
                    } else {
                        console.log('No differences found');
                    }
                } catch (error) {
                    console.error(`Error analyzing diff for ${site.name}${page.path}:`, error);
                }
            } else {
                console.log(`Missing screenshots for comparison: ${site.name}${page.path}`);
            }
        }
    }

    db.close();
}

runDiffAnalysis().catch(console.error);