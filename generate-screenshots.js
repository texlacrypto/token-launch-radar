import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function capture() {
  const screenshotsDir = path.join(__dirname, 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const indexPath = 'file://' + path.join(__dirname, 'dashboard', 'index.html');
  await page.goto(indexPath, { waitUntil: 'networkidle0' });

  // 1. Board
  await page.screenshot({ path: path.join(screenshotsDir, 'board.png') });

  // 2. Detail
  await page.click('.btn-farm');
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: path.join(screenshotsDir, 'detail.png') });

  // 3. Filtered
  await page.click('#close-drawer');
  await page.click('[data-category="Dexes"]');
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(screenshotsDir, 'filtered.png') });

  await browser.close();
  console.log('[Screenshots] 3 screenshots generated successfully in ./screenshots/');
}

capture().catch(err => {
  console.error('Screenshot error:', err);
  process.exit(1);
});
