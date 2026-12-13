import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const base = new URL(process.argv[2]);
if (!base.pathname.endsWith('/')) throw new Error('Expected a directory URL ending in /.');
const resumeFile = 'cheng-tan-resume.pdf';
const resume = await readFile(new URL('../dist/' + resumeFile, import.meta.url));
assert.equal(resume.toString('ascii', 0, 5), '%PDF-', 'The published résumé must be a PDF.');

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
  assert.ok(await brief.locator('a[download][href="cheng-tan-portfolio.pdf"]').isVisible());
  assert.ok(await brief.locator('a[download][href="cheng-tan-resume.pdf"]').isVisible());
  assert.deepEqual(extraRequests, [], 'The brief should display with a single request.');
  const staticHome = await reader.newPage();
  await staticHome.goto(new URL('index.html', base).href);
  await staticHome.locator('#projects').click();
  assert.ok(await staticHome.locator('#project-section a[href="studies.html#fps"]').first().isVisible(),
    'Projects remain reachable without JavaScript.');
  await staticHome.locator('#cutArea').click();
  assert.ok(await staticHome.locator('#film-section a[href$=".mp4"]').first().isVisible());
  await staticHome.locator('#about').click();
  assert.ok(await staticHome.getByRole('heading', {name:'教育背景'}).isVisible());
  await reader.close();

  for (const entry of ['index.html', 'brief.html', 'english.html']) {
    await page.goto(new URL(entry, base).href);
    const link = page.locator('a[download][href="' + resumeFile + '"]');
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    assert.match(download.suggestedFilename(), /\.pdf$/i);
    assert.equal(await download.failure(), null);
    const downloaded = await readFile(await download.path());
    assert.ok(downloaded.equals(resume), entry + ' should download the complete résumé.');
  }

  await page.emulateMedia({reducedMotion:'no-preference'});
  const mediaRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('.mp4')) mediaRequests.push(request.url());
  });
  await page.goto(new URL('index.html', base).href);
  for (const id of ['project-section', 'film-section', 'about-section']) {
    assert.equal(await page.locator('#' + id).evaluate(section => section.open), false, id + ' initially closed');
  }
  await page.locator('.lobby-primary').click();
  await page.locator('#strip button').first().waitFor({state:'visible'});
  await page.locator('.lobby-actions a[href="#about"]').click();
  await page.getByRole('heading', {name:'教育背景'}).waitFor({state:'visible'});
  assert.equal(await page.locator('#project-section').evaluate(section => section.open), false,
    'Switching sections keeps just the selected topic on screen.');
  await page.goBack();
  await page.locator('#strip button').first().waitFor({state:'visible'});
  await page.goForward();
  await page.getByRole('heading', {name:'教育背景'}).waitFor({state:'visible'});
  await page.reload();
  await page.getByRole('heading', {name:'教育背景'}).waitFor({state:'visible'});

  await visit('index.html?project=research');
  assert.ok(await page.locator('#hero-img').isVisible());
  assert.ok(await page.locator('a[href="brief.html"]').first().isVisible());
  assert.equal(await page.locator('#hero-img').evaluate(image => getComputedStyle(image).objectFit), 'contain');
  for (const oldPage of ['arcade', 'workshop', 'cabinet', 'press', 'lighttable']) {
    await page.goto(new URL(oldPage + '.html?project=research', base).href);
    await page.waitForURL('**/index.html?project=research');
    assert.match(await page.locator('#hero-img').getAttribute('src'), /research/);
  }

  const video = page.locator('#cutVideo');
  await page.locator('#cutArea').press('Enter');
  await page.locator('#cutPlay').waitFor({state:'visible'});
  assert.equal(await video.getAttribute('src'), null, 'Films load only on demand.');
  assert.deepEqual(mediaRequests, [], 'No video downloaded before the first play request.');
  for (const [i, file] of ['takeover', 'portal', 'fps-play', 'board-play'].entries()) {
    await page.locator('[data-take="' + i + '"]').click();
    await page.locator('#cutPlay').click();
    await page.waitForFunction(() => !document.querySelector('#cutVideo').paused && document.querySelector('#cutVideo').currentTime > 0);
    assert.ok(await video.evaluate(el => el.loop && el.muted));
    assert.match(await video.getAttribute('src'), new RegExp(file + '\\.mp4$'));
    await page.locator('#cutCues .cue').nth(1).click();
    await page.waitForFunction(() => document.querySelector('#cutVideo').paused);
    const detail = await page.locator('#cutCase').getAttribute('href');
    const target = new URL(detail, base);
    const inspector = await browser.newPage();
    await inspector.goto(target.href);
    assert.ok(await inspector.locator(target.hash).count(), 'Missing film detail: ' + detail);
    await inspector.close();
  }
  await page.locator('#cutStills').click();
  await page.locator('#cutCues .cue').last().click();
  assert.match(await page.locator('#cutStill').getAttribute('src'), /board-06/);
  await page.locator('#cutPlay').click();
  await page.waitForFunction(() => !document.querySelector('#cutVideo').paused);
  await page.locator('#cutArea').click();
  await page.waitForFunction(() => document.querySelector('#cutVideo').paused && !document.querySelector('#film-section').open);

  // Project selection survives a reload, a case study and a return to the screening room.
  await page.locator('.lobby-primary').click();
  await page.getByRole('button', {name:'放映个人 FPS 原型'}).click();
  assert.equal(new URL(page.url()).searchParams.get('project'), 'fps');
  await page.locator('#editJump').click();
  await page.locator('#film-section[open]').waitFor();
  assert.equal(await page.locator('[data-take="2"]').getAttribute('aria-pressed'), 'true',
    'The project clip link selects the matching film.');
  await page.goBack();
  await page.locator('#project-section[open]').waitFor();
  await page.reload();
  await page.locator('#inspect').click();
  assert.equal(await page.locator('#note-title').innerText(), '个人 FPS 原型');
  assert.equal(await page.locator('#note-detail').evaluate(a => a.href), await page.locator('#dive').evaluate(a => a.href));
  await page.locator('#note-detail').click();
  await page.waitForURL('**/studies.html#fps');
  assert.ok(await page.locator('#fps h1').isVisible());
  assert.ok(await page.locator('#research').isHidden());
  await page.locator('.rail a[href="#research"]').click();
  await page.locator('#research h1').waitFor({state:'visible'});
  assert.equal(await page.locator('.rail a[aria-current="page"]').getAttribute('href'), '#research');
  await page.goBack();
  await page.locator('#fps h1').waitFor({state:'visible'});
  await page.locator('#back').click();
  await page.waitForURL('**/index.html?project=fps#desk');
  assert.match(await page.locator('#hero-img').getAttribute('src'), /fps/);
  await page.locator('.lobby-actions a[href="#about"]').click();
  await page.getByRole('heading', {name:'教育背景'}).waitFor({state:'visible'});
  await page.locator('#about-section a[href="mechanisms.html#architecture"]').click();
  await page.waitForURL('**/mechanisms.html#architecture');
  assert.ok(await page.locator('#architecture').isVisible());

  await visit('mechanisms.html');
  await page.locator('[data-actor="npc"]').click();
  await page.locator('#advance').click();
  assert.match(await page.locator('#step').innerText(), /2 of 4/);

  await visit('studies.html#research');
  await page.locator('#stages button').last().click();
  assert.match(await page.locator('#pipelineImage').getAttribute('src'), /pipeline-output/);

  await page.locator('#model-view summary').click();
  await page.locator('#rear').click();
  await page.locator('[data-model="original"]').click();
  assert.match(await page.locator('#angle').innerText(), /180/);
  await visit('english.html');
  assert.deepEqual(failures, [], 'Browser exceptions or missing assets');
  console.log('Screening room, project studies, profiles and legacy links passed.');
} finally {
  await browser.close();
}
