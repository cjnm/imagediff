import Database from 'better-sqlite3';
import fs from 'fs-extra';
import path from 'path';

const db = new Database('./db/database.sqlite');
const SCREENSHOT_DIR = path.join(process.cwd(), 'public/screenshots');

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { site, page } = req.body;
  if (!site || !page) return res.status(400).json({ error: 'Missing site or page' });

  const pageName = page === '/' ? 'home' : page.replace(/[\/\?#]/g, '_');
  const siteDir = path.join(SCREENSHOT_DIR, site);

  const currentPath = path.join(siteDir, `${pageName}_current.png`);
  const previousPath = path.join(siteDir, `${pageName}_previous.png`);
  const diffPath = path.join(siteDir, `${pageName}_diff.png`);

  if (!(await fs.pathExists(currentPath))) {
    return res.status(404).json({ error: 'Current screenshot not found' });
  }

  // Move current to previous (baseline update)
  await fs.move(currentPath, previousPath, { overwrite: true });

  // Remove diff if exists
  if (await fs.pathExists(diffPath)) {
    await fs.remove(diffPath);
  }

  // Update DB -> mark last result for this page as approved
  const pageRow = db.prepare('SELECT id FROM pages WHERE path = ?').get(page);
  if (pageRow) {
    db.prepare(`
      UPDATE test_results
      SET approved = 1
      WHERE pageId = ? AND id = (
        SELECT id FROM test_results WHERE pageId = ? ORDER BY id DESC LIMIT 1
      )
    `).run(pageRow.id, pageRow.id);
  }

  return res.json({ success: true });
}
