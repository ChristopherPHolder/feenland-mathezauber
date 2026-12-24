// Renders public/images/share/scoluna-share.jpg, the 1200 × 630 preview that chat apps and
// social sites show for a shared Scoluna link (og:image in index.html), from the logo, the
// Fredoka font and the start-screen painting.
// Run with playwright available: node scripts/build-share-image.cjs
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const file = (p) =>
  `data:${p.endsWith('.svg') ? 'image/svg+xml' : p.endsWith('.ttf') ? 'font/ttf' : 'image/webp'};base64,${fs.readFileSync(path.join(root, p)).toString('base64')}`;

const html = `<!doctype html><style>
@font-face { font-family: Fredoka; src: url(${file('public/fonts/fredoka-semibold.ttf')}); font-weight: 600; }
@font-face { font-family: Fredoka; src: url(${file('public/fonts/fredoka-regular.ttf')}); font-weight: 400; }
html, body { margin: 0; }
.card { position: relative; width: 1200px; height: 630px; overflow: hidden; font-family: Fredoka;
  background: #21094f url(${file('public/images/feenland.webp')}) center 35% / cover; color: #fff; }
.card::before { content: ''; position: absolute; inset: 0;
  background: linear-gradient(90deg, #21094ff2 0%, #21094fd9 48%, #21094f33 100%); }
.row { position: absolute; inset: 0 0 0 88px; display: flex; align-items: center; gap: 52px; }
img { width: 260px; height: 260px; border-radius: 50%; box-shadow: 0 0 0 6px #fff6d633, 0 18px 50px #0008; }
h1 { margin: 0; font-size: 128px; font-weight: 600; line-height: 1; letter-spacing: -0.01em; }
h1 span { color: #ffc400; }
p { margin: 18px 0 0; font-size: 38px; font-weight: 400; color: #fff6d6; max-width: 600px; line-height: 1.2; text-wrap: balance; }
</style><div class="card"><div class="row"><img src="${file('public/logo.svg')}" alt="" />
<div><h1>Sco<span>luna</span></h1><p>Learn through play, starting with maths</p></div></div></div>`;

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(root, 'public/images/share/scoluna-share.jpg'),
      type: 'jpeg',
      quality: 86,
    });
    console.log('wrote public/images/share/scoluna-share.jpg');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
