import fs from 'node:fs';
import path from 'node:path';

const HOST = 'df-script.js.org';
const KEY = '9d425fab0fd94b62b276ada15286317e';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_PATH = path.resolve(import.meta.dirname, '..', 'public', 'sitemap.xml');

async function _main() {
  if (!fs.existsSync(SITEMAP_PATH)) {
    console.error(`Sitemap not found at ${SITEMAP_PATH}. Run "npm run generate-sitemap" first.`);
    process.exit(1);
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const urlList = [];
  const locRegex = /<loc>(.*?)<\/loc>/g;
  let match;
  while ((match = locRegex.exec(xml)) !== null) {
    urlList.push(match[1].trim());
  }

  if (urlList.length === 0) {
    console.error('No URLs found in sitemap.xml.');
    process.exit(1);
  }

  const response = await fetch('https://api.indexnow.org/IndexNow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`IndexNow submission failed (${response.status}): ${body}`);
    process.exit(1);
  }

  console.log(`IndexNow: submitted ${urlList.length} URLs (HTTP ${response.status}).`);
}

_main();
