import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const base = new URL(process.argv[2]);
if (!base.pathname.endsWith('/')) throw new Error('Expected a directory URL ending in /.');

const browser = await chromium.launch({channel: 'chrome', headless: true});
try {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'reduce'});
  page.setDefaultTimeout(10_000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && new URL(response.url()).origin === base.origin) {
      failures.push(response.status() + ' ' + response.url());
    }
  });

  async function visit(file) {
    const url = new URL(file, base);
    const response = await page.goto(url.href);
    assert.equal(response.status(), 200, url.pathname);
    assert.ok(await page.title(), 'Missing title on ' + file);
    const images = page.locator('img');
    await images.evaluateAll(items => Promise.all(items.filter(image => image.getAttribute('src'))
      .map(async image => {
        image.loading = 'eager';
        await image.decode();
      })));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Mobile page overflows: ' + file);
  }

  // Keep the recruitment brief readable when images, scripts and further network requests fail.
  const reader = await browser.newContext({javaScriptEnabled: false, viewport: {width: 360, height: 780}});
  const brief = await reader.newPage();
  const briefURL = new URL('brief.html', base).href;
  const extraRequests = [];
  await brief.route('**/*', route => {
    if (route.request().url() === briefURL) return route.continue();
    extraRequests.push(route.request().url());
    return route.abort();
  });
  const briefResponse = await brief.goto(briefURL);
  assert.equal(briefResponse.status(), 200);
  assert.equal(await brief.locator('h1').innerText(), '谭诚');
  assert.ok(await brief.getByRole('heading', {name: '美味的同事'}).isVisible());
  assert.equal(await brief.locator('a[download]').getAttribute('href'), 'cheng-tan-portfolio.pdf');
  assert.deepEqual(extraRequests, [], 'The brief should display with a single request.');
  await reader.close();

  await visit('index.html');
  assert.ok(await page.locator('nav a[href="brief.html"]').isVisible());
  const editions = ['workshop', 'cabinet', 'arcade', 'lighttable', 'press'];
  for (const edition of editions) {
    const link = page.locator('a[href="' + edition + '.html"]').first();
    assert.equal(await link.getAttribute('href'), edition + '.html');
  }

  await visit('workshop.html');
  await page.locator('#obstruct').click();
  await page.locator('#portal').click();
  assert.match(await page.locator('#state').innerText(), /阻止/);

  await visit('cabinet.html');
  await page.locator('[data-model="original"]').click();
  await page.locator('#print').click();
  assert.equal(await page.locator('#prints figure').count(), 1);

  await visit('arcade.html?project=research');
  await page.locator('[data-target-card]').first().click();
  assert.ok(await page.locator('#targetCard').isVisible());
  await page.locator('#samplePos').click();
  await page.locator('#sampleEat').click();
  assert.match(await page.locator('#targetResult').innerText(), /选中/);

  await visit('lighttable.html?project=research');
  assert.equal(await page.locator('#hero-img').evaluate(image => getComputedStyle(image).objectFit), 'contain');
  await page.locator('[data-take="1"]').click();
  await page.waitForFunction(() => document.querySelector('#cutVideo').readyState >= 2);

  await visit('press.html');
  await page.locator('[data-ed="1"]').click();
  await page.locator('#issue').click();
  assert.match(await page.locator('#status').innerText(), /已出刊/);

  await visit('mechanisms.html');
  await page.locator('[data-actor="npc"]').click();
  await page.locator('#advance').click();
  assert.match(await page.locator('#step').innerText(), /2 of 4/);

  await visit('studies.html#research');
  await page.locator('#stages button').last().click();
  assert.match(await page.locator('#pipelineImage').getAttribute('src'), /pipeline-output/);

  await visit('english.html');
  assert.deepEqual(failures, [], 'Browser exceptions or missing assets');
  console.log('All five editions, technical studies, research media and the English profile passed.');
} finally {
  await browser.close();
}
