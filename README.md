# ImageDiff - Visual Regression Testing Tool

A Next.js-based visual regression testing dashboard that automatically captures screenshots and detects visual changes in web applications.

## Features

- 📸 Automated screenshot capture using Playwright
- 🔍 Pixel-perfect visual comparison with pixelmatch
- 📊 Web dashboard for reviewing changes
- ✅ One-click approval system for visual updates
- 💾 SQLite database for tracking test history

## Setup

1. Install dependencies:

```bash
npm install
```

2. Initialize the database:

```bash
npm run init-db
```

3. Install Playwright browsers (required for screenshots):

```bash
npx playwright install chromium
```

4. Start the development server:

```bash
npm run dev
```

## Configuration

The project includes a `next.config.js` file that:

- Sets the proper output file tracing root to avoid workspace warnings
- Configures caching headers for screenshot images
- Optimizes performance with SWC minification
- Handles static file serving for screenshots

## Usage

### Configure Sites and Pages

Edit the `scripts/init-db.js` file to add your sites and pages, or manually insert into the database:

```sql
INSERT INTO sites (name, baseUrl) VALUES ('mysite', 'https://mysite.com');
INSERT INTO pages (siteId, path) VALUES (1, '/');
INSERT INTO pages (siteId, path) VALUES (1, '/about');
```

### Run Visual Tests

- **Via Dashboard**: Visit `http://localhost:3000` and click "Run Tests Again"
- **Via CLI**: `npm run screenshot`

### Review and Approve Changes

1. Open the dashboard at `http://localhost:3000`
2. Review the current, previous, and diff images
3. Click "Approve" to accept visual changes as the new baseline

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run init-db` - Initialize database with sample data
- `npm run screenshot` - Take screenshots of all configured pages
- `npm run diff` - Generate diff images for existing screenshots

## Project Structure

```
├── db/
│   └── init.js          # Database schema
├── lib/
│   └── visual.js        # Screenshot and comparison logic
├── pages/
│   ├── api/
│   │   ├── approve.js   # API for approving changes
│   │   └── run-tests.js # API for running visual tests
│   └── index.js         # Dashboard UI
├── scripts/
│   ├── diff.js          # CLI diff generation
│   ├── init-db.js       # Database initialization
│   └── screenshot.js    # CLI screenshot capture
└── public/
    └── screenshots/     # Generated screenshots and diffs
```

## Database Schema

- **sites**: Site configurations (name, baseUrl)
- **pages**: Page paths for each site
- **test_results**: Test execution history with diff pixel counts

## Dependencies

- **Next.js**: React framework for the web interface
- **Playwright**: Browser automation for screenshots
- **pixelmatch**: Pixel-level image comparison
- **better-sqlite3**: SQLite database driver
- **pngjs**: PNG image processing
