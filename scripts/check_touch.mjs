import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require('playwright-core');
const base = new URL(process.argv[2]);
const engine = process.argv[3];
const profiles = {
  chromium: [
    ['compact-phone', 'Pixel 7', 320, 568],
    ['android-phone', 'Pixel 7', 412, 915],
  ],
  webkit: [
    ['iphone', 'iPhone 13', 390, 844],
    ['ipad', 'iPad Mini', 768, 1024],
    ['ipad-air', 'iPad Pro 11', 820, 1180],
  ],
};
assert.ok(profiles[engine], 'Expected chromium or webkit.');
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({channel:'chrome'});

async function checkLayout(page, width) {
  const layout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
    touch: navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches,
  }));
  assert.ok(layout.touch, 'Touch inputs must be enabled.');
  assert.equal(layout.viewport, width, 'Unexpected layout viewport on ' + page.url());
  assert.ok(layout.content <= width + 1, 'Page overflows horizontally on ' + page.url());
}

async function visit(page, route, width) {
  const response = await page.goto(new URL(route, base).href);
  // A repeated navigation can validate its cached document with HTTP 304 in WebKit.
  assert.ok([200, 304].includes(response.status()), 'Unexpected HTTP status ' + response.status());
  await page.locator('main').waitFor({state:'visible'});
  await checkLayout(page, width);
}

async function checkTouchTargets(page, selector) {
  const controls = await page.locator(selector).all();
  assert.ok(controls.length, 'Missing touch targets: ' + selector);
  for (const control of controls) {
    const box = await control.boundingBox();
    assert.ok(box && box.height >= 43.9 && box.width >= 43.9,
      'Small touch target on ' + page.url() + ': ' + (await control.getAttribute('id') || await control.textContent()));
  }
}

// Chromium exposes native touch sequences through CDP. Both engines also exercise
// the accessible project buttons, which do not require a swipe.
async function swipeToSecondProject(page) {
  await page.locator('#strip button').first().tap();
  const frame = page.locator('#frame');
  await frame.scrollIntoViewIfNeeded();
  const box = await frame.boundingBox();
  const y = Math.min(page.viewportSize().height - 4, Math.max(4, box.y + box.height / 2));
  const session = await page.context().newCDPSession(page);
  try {
    for (const [index, fraction] of [0.8, 0.65, 0.5, 0.3].entries()) {
      await session.send('Input.dispatchTouchEvent', {
        type: index === 0 ? 'touchStart' : 'touchMove',
        touchPoints: [{x: box.x + box.width * fraction, y}],
      });
    }
    await session.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    await waitForProject(page, 'fps');
  } finally {
    await session.detach();
  }
}

async function waitForProject(page, image) {
  try {
    await page.waitForFunction(name => document.querySelector('#hero-img').src.endsWith('/' + name + '.jpg'), image);
  } catch (error) {
    throw new Error('Expected ' + image + ' after touch input, showing ' +
      await page.locator('#hero-img').getAttribute('src') + '; recent input: ' +
      await page.evaluate(() => window.recentTouches.join(', ')), {cause:error});
  }
}

async function selectResearch(page) {
  const project = page.locator('#strip button').last();
  await project.scrollIntoViewIfNeeded();
  await project.tap();
  await waitForProject(page, 'research');
}

async function checkRoom(page, width) {
  await checkLayout(page, width);
  assert.equal(await page.locator('#project-section').evaluate(section => section.open), false);
  await checkTouchTargets(page, '.lobby-primary, .lobby-actions a[href="#about"], #projects, #cutArea, #about');
  await page.locator('.lobby-primary').tap();
  await page.locator('#strip button').first().tap();
  await waitForProject(page, 'office');
  await selectResearch(page);
  await page.locator('#inspect').tap();
  await page.locator('#note[open]').waitFor();
  await page.locator('#note [data-close]').tap();

  await checkTouchTargets(page, '#inspect');
  await page.locator('#cutArea').tap();
  await checkTouchTargets(page, '#cutPlay, [data-take]');
  await page.locator('[data-take="2"]').tap();
  await page.locator('#cutPlay').tap();
  await page.waitForFunction(() => {
    const clip = document.querySelector('#cutVideo');
    return clip.loop && !clip.paused && clip.currentTime > 0;
  });
  await page.locator('#cutCues button').nth(1).tap();
  assert.ok(await page.locator('#cutVideo').evaluate(clip => clip.paused));
  const stills = page.locator('#cutStills');
  if (await stills.getAttribute('aria-pressed') !== 'true') await stills.tap();
  await page.locator('#cutCues button').nth(1).tap();
  assert.match(await page.locator('#cutStill').getAttribute('src'), /fps-hit/);
  await checkLayout(page, width);
}

async function checkDetails(page, width) {
  await visit(page, 'mechanisms.html', width);
  await checkTouchTargets(page, '#pan, [data-actor]');
  await page.locator('[data-actor="npc"]').tap();
  await page.locator('#advance').tap();
  assert.match(await page.locator('#step').innerText(), /2 of 4/);

  await visit(page, 'studies.html#bronze', width);
  await checkTouchTargets(page, '#boardSlider');
  await page.locator('.rail a[href="#research"]').tap();
  await page.locator('#model-view summary').tap();
  await page.locator('#rear').tap();
  assert.match(await page.locator('#angle').innerText(), /180/);
  await checkLayout(page, width);

  await visit(page, 'brief.html', width);
  await checkTouchTargets(page, 'a[download]');
  await visit(page, 'english.html', width);
  const detail = page.locator('details').last();
  await detail.locator('summary').tap();
  await page.locator('details[open]').last().waitFor();
  assert.ok(await detail.evaluate(el => el.open));
  await checkLayout(page, width);
}

try {
  for (const [label, device, short, long] of profiles[engine]) {
    for (const [width, height] of [[short, long], [long, short]]) {
      const viewport = {width, height};
      const context = await browser.newContext({...devices[device], viewport, screen:viewport,
        reducedMotion:'reduce'});
      await context.addInitScript(() => {
        window.recentTouches = [];
        for (const type of ['pointerdown','pointerup','pointercancel','click']) {
          document.addEventListener(type, event => {
            const button = event.target.closest?.('button, a');
            window.recentTouches.push(type + ' ' + (button?.getAttribute('aria-label') || button?.id || event.target.tagName));
            if (window.recentTouches.length > 6) window.recentTouches.shift();
          }, true);
        }
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(10000);
      const test = engine + '-' + label + '-' + width + 'x' + height;
      console.log(test);
      try {
        await visit(page, 'index.html', width);
        await checkRoom(page, width);
        await checkDetails(page, width);
        await visit(page, 'index.html#projects', width);
        await selectResearch(page);
        // Keep the selected project on screen during an actual viewport rotation.
        await page.setViewportSize({width:height, height:width});
        await checkLayout(page, height);
        await waitForProject(page, 'research');
        if (engine === 'chromium') {
          // Keep protocol-driven swipes in a separate tab from Playwright's tap
          // sequence. Both input drivers maintain state for active touch contacts.
          const gesture = await context.newPage();
          try {
            await gesture.setViewportSize({width, height});
            await visit(gesture, 'index.html#projects', width);
            await swipeToSecondProject(gesture);
          } finally {
            await gesture.close();
          }
        }
        assert.deepEqual(errors, []);
      } catch (error) {
        if (process.env.GITHUB_ACTIONS) {
          const reason = String(error.message).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
          console.error('::error title=' + test + '::' + page.url() + ' — ' + reason);
        }
        const output = process.env.TOUCH_SCREENSHOTS;
        if (output) {
          await mkdir(output, {recursive:true});
          await page.screenshot({path:path.join(output, test + '.png')}).catch(() => {});
        }
        throw new Error(test + ' failed at ' + page.url(), {cause:error});
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
