import fs from 'fs-extra';
import path from 'path';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const SCREENSHOT_DIR = path.join(process.cwd(), 'public/screenshots');

// Screenshot configuration for better quality and consistency
const SCREENSHOT_CONFIG = {
    // Browser launch options
    browserOptions: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-first-run',
            '--disable-extensions',
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding'
        ]
    },

    // Page configuration
    pageOptions: {
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 1,
        hasTouch: false,
        isMobile: false,
        locale: 'en-US',
        timezoneId: 'America/New_York'
    },

    // Navigation options
    navigationOptions: {
        waitUntil: 'networkidle',
        timeout: 30000
    },

    // Screenshot options
    screenshotOptions: {
        fullPage: true,
        type: 'png',
        animations: 'disabled'
    },

    // Comparison options
    comparisonOptions: {
        threshold: 0.1,
        includeAA: false,
        alpha: 0.1,
        aaColor: [255, 255, 0],
        diffColor: [255, 0, 255]
    }
};

async function takeScreenshot(siteName, pageUrl) {
    let browser = null;
    let page = null;

    try {
        console.log(`Starting screenshot capture for: ${pageUrl}`);

        // Launch browser with optimized settings
        browser = await chromium.launch(SCREENSHOT_CONFIG.browserOptions);

        // Create new page with consistent settings
        page = await browser.newPage();

        // Set viewport and other page options
        await page.setViewportSize(SCREENSHOT_CONFIG.pageOptions.viewport);
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9'
        });

        // Block unnecessary resources for faster loading
        await page.route('**/*', (route) => {
            const resourceType = route.request().resourceType();
            if (['font', 'media'].includes(resourceType)) {
                route.abort();
            } else {
                route.continue();
            }
        });

        // Disable animations and transitions for consistent screenshots
        await page.addInitScript(() => {
            // Disable CSS animations and transitions
            const style = document.createElement('style');
            style.textContent = `
                *, *::before, *::after {
                    animation-duration: 0s !important;
                    animation-delay: 0s !important;
                    transition-duration: 0s !important;
                    transition-delay: 0s !important;
                    scroll-behavior: auto !important;
                }
            `;
            document.head.appendChild(style);
        });

        // Navigate to the page
        console.log(`Navigating to: ${pageUrl}`);
        await page.goto(pageUrl, SCREENSHOT_CONFIG.navigationOptions);

        // Wait for additional stability
        await page.waitForTimeout(2000);

        // Wait for any lazy-loaded content
        await page.evaluate(() => {
            return new Promise((resolve) => {
                let totalHeight = 0;
                const distance = 100;
                const timer = setInterval(() => {
                    const scrollHeight = document.body.scrollHeight;
                    window.scrollBy(0, distance);
                    totalHeight += distance;

                    if (totalHeight >= scrollHeight) {
                        clearInterval(timer);
                        window.scrollTo(0, 0);
                        setTimeout(resolve, 1000);
                    }
                }, 100);
            });
        });

        // Prepare file paths
        const siteDir = path.join(SCREENSHOT_DIR, siteName);
        await fs.ensureDir(siteDir);

        const url = new URL(pageUrl);
        const pageName = url.pathname === '/' ? 'home' : url.pathname.replace(/[\/\?#]/g, '_');
        const currentPath = path.join(siteDir, `${pageName}_current.png`);
        const previousPath = path.join(siteDir, `${pageName}_previous.png`);
        const diffPath = path.join(siteDir, `${pageName}_diff.png`);

        // Move current to previous if it exists
        if (await fs.pathExists(currentPath)) {
            await fs.move(currentPath, previousPath, { overwrite: true });
        }

        // Take screenshot
        console.log(`Taking screenshot: ${currentPath}`);
        await page.screenshot({
            ...SCREENSHOT_CONFIG.screenshotOptions,
            path: currentPath
        });

        console.log(`Screenshot saved: ${currentPath}`);

        // Compare images if previous exists
        let diffPixels = 0;
        if (await fs.pathExists(previousPath)) {
            console.log(`Comparing images for differences`);
            diffPixels = await compareImages(previousPath, currentPath, diffPath);
            console.log(`Difference: ${diffPixels} pixels`);
        } else {
            console.log(`No previous image found for comparison - this is the first screenshot`);
            // For first screenshot, copy current to previous to establish baseline
            await fs.copy(currentPath, previousPath);
            console.log(`Baseline screenshot established: ${previousPath}`);
        }

        return {
            diffPixels,
            currentPath,
            previousPath,
            success: true,
            error: null,
            isFirstScreenshot: !await fs.pathExists(previousPath)
        };

    } catch (error) {
        console.error(`Error taking screenshot for ${pageUrl}:`, error);
        return {
            diffPixels: -1,
            currentPath: null,
            previousPath: null,
            success: false,
            error: error.message
        };
    } finally {
        // Ensure browser is closed
        if (page) {
            try {
                await page.close();
            } catch (e) {
                console.warn('Error closing page:', e.message);
            }
        }
        if (browser) {
            try {
                await browser.close();
            } catch (e) {
                console.warn('Error closing browser:', e.message);
            }
        }
    }
}

async function compareImages(previousPath, currentPath, diffPath) {
    try {
        const img1 = PNG.sync.read(await fs.readFile(previousPath));
        const img2 = PNG.sync.read(await fs.readFile(currentPath));

        // Handle different image dimensions
        const maxWidth = Math.max(img1.width, img2.width);
        const maxHeight = Math.max(img1.height, img2.height);

        // Resize images if dimensions don't match
        let resizedImg1 = img1;
        let resizedImg2 = img2;

        if (img1.width !== maxWidth || img1.height !== maxHeight ||
            img2.width !== maxWidth || img2.height !== maxHeight) {

            console.log(`Resizing images for comparison: ${img1.width}x${img1.height} vs ${img2.width}x${img2.height}`);

            resizedImg1 = new PNG({ width: maxWidth, height: maxHeight });
            resizedImg2 = new PNG({ width: maxWidth, height: maxHeight });

            // Fill with white background
            resizedImg1.data.fill(255);
            resizedImg2.data.fill(255);

            // Copy original images
            PNG.bitblt(img1, resizedImg1, 0, 0, img1.width, img1.height, 0, 0);
            PNG.bitblt(img2, resizedImg2, 0, 0, img2.width, img2.height, 0, 0);
        }

        const diff = new PNG({ width: maxWidth, height: maxHeight });
        const diffPixels = pixelmatch(
            resizedImg1.data,
            resizedImg2.data,
            diff.data,
            maxWidth,
            maxHeight,
            SCREENSHOT_CONFIG.comparisonOptions
        );

        // Only save diff image if there are differences
        if (diffPixels > 0) {
            await fs.writeFile(diffPath, PNG.sync.write(diff));
            console.log(`Diff image saved: ${diffPath}`);
        } else {
            // Remove diff image if no differences
            if (await fs.pathExists(diffPath)) {
                await fs.remove(diffPath);
            }
        }

        return diffPixels;

    } catch (error) {
        console.error('Error comparing images:', error);
        return -1;
    }
}

// Browser instance management for better performance
let sharedBrowser = null;
let browserUsageCount = 0;
const MAX_BROWSER_USAGE = 10; // Restart browser after 10 screenshots

async function getSharedBrowser() {
    if (!sharedBrowser || browserUsageCount >= MAX_BROWSER_USAGE) {
        if (sharedBrowser) {
            try {
                await sharedBrowser.close();
            } catch (e) {
                console.warn('Error closing shared browser:', e.message);
            }
        }

        console.log('Launching new shared browser instance');
        sharedBrowser = await chromium.launch(SCREENSHOT_CONFIG.browserOptions);
        browserUsageCount = 0;
    }

    browserUsageCount++;
    return sharedBrowser;
}

async function closeSharedBrowser() {
    if (sharedBrowser) {
        try {
            await sharedBrowser.close();
            sharedBrowser = null;
            browserUsageCount = 0;
            console.log('Shared browser closed');
        } catch (e) {
            console.warn('Error closing shared browser:', e.message);
        }
    }
}

// Optimized version for batch operations
// Robust batch processing using individual screenshots for stability
async function takeScreenshotBatch(sites) {
    const results = [];

    console.log('Starting batch screenshot processing...');

    for (const site of sites) {
        for (const page of site.pages) {
            const url = site.baseUrl + page.path;
            console.log(`Processing: ${site.name} - ${page.path}`);

            try {
                // Use individual screenshot function for maximum stability
                const result = await takeScreenshot(site.name, url);
                results.push({
                    site: site.name,
                    page: page.path,
                    ...result
                });
                console.log(`✓ Successfully processed: ${site.name} - ${page.path}`);
            } catch (error) {
                console.error(`✗ Error processing ${url}:`, error);
                results.push({
                    site: site.name,
                    page: page.path,
                    diffPixels: -1,
                    success: false,
                    error: error.message
                });
            }

            // Delay between screenshots to prevent overwhelming the system
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }

    console.log(`Batch processing completed. ${results.length} results processed.`);
    return results;
}

async function takeScreenshotWithBrowser(browser, siteName, pageUrl) {
    let page = null;

    try {
        // Simplified approach without complex timeout handling
        page = await browser.newPage();

        // Set page timeout
        page.setDefaultTimeout(30000);
        page.setDefaultNavigationTimeout(30000);

        // Apply same optimizations as single screenshot
        await page.setViewportSize(SCREENSHOT_CONFIG.pageOptions.viewport);
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9'
        });

        await page.route('**/*', (route) => {
            const resourceType = route.request().resourceType();
            if (['font', 'media'].includes(resourceType)) {
                route.abort();
            } else {
                route.continue();
            }
        });

        await page.addInitScript(() => {
            const style = document.createElement('style');
            style.textContent = `
                    *, *::before, *::after {
                        animation-duration: 0s !important;
                        animation-delay: 0s !important;
                        transition-duration: 0s !important;
                        transition-delay: 0s !important;
                        scroll-behavior: auto !important;
                    }
                `;
            document.head.appendChild(style);
        });

        await page.goto(pageUrl, {
            ...SCREENSHOT_CONFIG.navigationOptions,
            timeout: 25000
        });
        await page.waitForTimeout(2000);

        // Prepare file paths
        const siteDir = path.join(SCREENSHOT_DIR, siteName);
        await fs.ensureDir(siteDir);

        const url = new URL(pageUrl);
        const pageName = url.pathname === '/' ? 'home' : url.pathname.replace(/[\/\?#]/g, '_');
        const currentPath = path.join(siteDir, `${pageName}_current.png`);
        const previousPath = path.join(siteDir, `${pageName}_previous.png`);
        const diffPath = path.join(siteDir, `${pageName}_diff.png`);

        if (await fs.pathExists(currentPath)) {
            await fs.move(currentPath, previousPath, { overwrite: true });
        }

        await page.screenshot({
            ...SCREENSHOT_CONFIG.screenshotOptions,
            path: currentPath
        });

        let diffPixels = 0;
        const hadPrevious = await fs.pathExists(previousPath);

        if (hadPrevious) {
            diffPixels = await compareImages(previousPath, currentPath, diffPath);
        } else {
            // For first screenshot, copy current to previous to establish baseline
            await fs.copy(currentPath, previousPath);
            console.log(`Baseline screenshot established: ${previousPath}`);
        }

        return {
            diffPixels,
            currentPath,
            previousPath,
            success: true,
            error: null,
            isFirstScreenshot: !hadPrevious
        };

    } catch (error) {
        console.error(`Error in takeScreenshotWithBrowser for ${pageUrl}:`, error);
        throw error;
    } finally {
        if (page) {
            try {
                await page.close();
            } catch (e) {
                console.warn('Error closing page:', e.message);
            }
        }
    }
}

export { takeScreenshot, takeScreenshotBatch, closeSharedBrowser };
