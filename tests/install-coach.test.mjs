import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const coach = readFileSync(new URL('../src/components/SOSInstallCoach.jsx', import.meta.url), 'utf8');
const prompt = readFileSync(new URL('../src/components/SOSInstallAppPrompt.jsx', import.meta.url), 'utf8');

test('install coach has a pointed, step-by-step flow per browser', () => {
  for (const flow of ['ios_safari_26', 'ios_safari_classic', 'ipad_safari', 'ios_chrome', 'ios_other', 'android']) assert.match(coach, new RegExp(`${flow}:`));
  assert.match(coach, /Tap the ••• button/);
  assert.match(coach, /Open as Web App/);
  assert.match(coach, /View More/);
  // iPhone share sheets hide "Add to Home Screen" behind View More: it must be its own step.
  for (const flow of ['ios_safari_26', 'ios_chrome']) {
    const block = coach.slice(coach.indexOf(`${flow}: [`), coach.indexOf('],', coach.indexOf(`${flow}: [`)));
    assert.match(block, /title: 'Tap “View More”'[^\n]*scene: 'share_more'[^\n]*sheet: true/, `${flow} has a View More step (the share-sheet step)`);
    assert.match(block, /title: 'Scroll down, tap “Add to Home Screen”'/, `${flow} has a scroll-down step`);
    assert.ok(block.indexOf('View More”\'') < block.indexOf('Scroll down, tap'), `${flow}: View More comes before scrolling`);
  }
  assert.match(coach, /version >= 26 \? 'ios_safari_26' : 'ios_safari_classic'/);
});

test('card moves and points at each tap target', () => {
  assert.match(coach, /className=\{`sos-coach place-\$\{step\.place\} target-\$\{step\.target\}`\}/);
  assert.match(coach, /transition:top \.45s/);
  for (const target of ['bottom-right', 'bottom-center', 'top-right', 'sheet']) assert.match(coach, new RegExp(`\\.target-${target} \\.arrow`));
  assert.match(coach, /addEventListener\('blur'/);
});

test('on iPhone the install button points at Safari\'s own Share button, never a page-opened share sheet', () => {
  // A share sheet opened by the page has no Add to Home Screen. The guide must start at Safari's Share.
  assert.doesNotMatch(prompt, /navigator\.share/);
  assert.doesNotMatch(coach, /Open Share for me/);
  assert.match(prompt, /setCoachStart\(0\);\n\s+setCoach\(flow\);/);
  const ios26 = coach.slice(coach.indexOf('ios_safari_26: ['), coach.indexOf('],', coach.indexOf('ios_safari_26: [')));
  assert.ok(ios26.indexOf("title: 'Tap Share'") < ios26.indexOf('View More'), 'Share comes before View More');
  // The Home Screen icon opens the clean page, not the install link.
  assert.match(prompt, /u\.searchParams\.delete\('install'\); u\.searchParams\.delete\('coach'\);/);
});

test('View More has its own phone picture and tap chip', () => {
  const mock = readFileSync(new URL('../src/components/SOSPhoneMock.jsx', import.meta.url), 'utf8');
  const demo = readFileSync(new URL('../src/components/SOSTapDemo.jsx', import.meta.url), 'utf8');
  assert.match(mock, /share_more: \(\) => <><Page dim\/><ShareSheetMore\/><\/>/);
  assert.match(mock, /className="circ t" data-arrow="down">\{ic\.more\}<\/i><b>View More<\/b>/);
  assert.match(demo, /share_more: \['row', 'more', 'View More'\]/);
});

test('install prompt uses native install when available, otherwise the coach', () => {
  assert.match(prompt, /if \(promptEvent\) \{/);
  assert.match(prompt, /setCoach\(flow\)/);
  assert.match(prompt, /<SOSInstallCoach flow=\{coach\}/);
});

test('install guide runs for customers as well as providers, never on internal tools or email conversion', () => {
  assert.match(prompt, /const audienceFor = path => routeMatch\(path, excludedRoutes\) \? null : routeMatch\(path, providerRoutes\) \? 'provider' : 'customer'/);
  assert.match(prompt, /excludedRoutes = \['\/ops', '\/admin', '\/download', '\/get', '\/get-sos'\]/);
  assert.match(prompt, /ATLANTA ROADSIDE HELP/);
  assert.match(prompt, /if \(!show && !provider && signedIn\(\)\) return null;/);
});

test('no fluff: coverage banner only appears when coverage cannot be checked; no browse-all launcher', () => {
  const cov = readFileSync(new URL('../src/components/SOSCustomerCoverageStatusHost.jsx', import.meta.url), 'utf8');
  const sub = readFileSync(new URL('../src/components/SOSSubcategoryRestoreHost.jsx', import.meta.url), 'utf8');
  assert.match(cov, /if\(!loaded\)return null;/);
  assert.match(cov, /covered===0&&rows\.length===0&&inSlot\(/);
  assert.doesNotMatch(sub, /Browse all \{services\.length\} services/);
});

test('every guide step shows an animated close-up of the exact button and where it is', () => {
  const demo = readFileSync(new URL('../src/components/SOSTapDemo.jsx', import.meta.url), 'utf8');
  const flowsSrc = coach.slice(coach.indexOf('export const FLOWS'), coach.indexOf('export function safariFlowFor'));
  const steps = flowsSrc.match(/\{ icon: [^\n]+\}/g);
  assert.ok(steps.length >= 15);
  for (const step of steps) {
    const scene = (step.match(/scene: '([a-z0-9_]+)'/) || [])[1];
    const where = (step.match(/where: '([a-z-]+)'/) || [])[1];
    assert.ok(scene, 'step without a close-up: ' + step);
    assert.ok(where, 'step without a location: ' + step);
    assert.match(demo, new RegExp(`case '${scene}':`), 'missing scene ' + scene);
    assert.match(demo, new RegExp(`'${where}': \\{|  ${where}: \\{`), 'missing spot ' + where);
  }
  assert.match(coach, /<span>Tap<\/span><TargetChip scene=\{step\.scene\}\/>/);
  assert.match(demo, /export function TargetChip/);
  for (const step of steps) assert.match(step, /hint: '[^']{4,70}'/, 'every step has a short where-hint: ' + step);
  assert.match(demo, /data-arrow='down'/);
  assert.match(demo, /@keyframes tap/);
});


test('every phone step is drawn on a real iPhone or Android screen with the button marked', () => {
  const mock = readFileSync(new URL('../src/components/SOSPhoneMock.jsx', import.meta.url), 'utf8');
  const flowsSrc = coach.slice(coach.indexOf('export const FLOWS'), coach.indexOf('export function safariFlowFor'));
  for (const scene of new Set(flowsSrc.match(/scene: '([a-z0-9_]+)'/g).map(x => x.slice(8, -1)))) {
    assert.match(mock, new RegExp(`  ${scene}: \\(\\) =>`), 'no phone screen for ' + scene);
  }
  assert.match(mock, /className="island"/, 'iPhone has the Dynamic Island');
  assert.match(mock, /className="punch"/, 'Android has a camera hole');
  assert.match(mock, /data-arrow="down">•••/, 'iOS 26: arrow on ••• in the bottom bar');
  assert.match(mock, /className=\{`sh\$\{tapShare/, 'older iPhones: arrow on Share in the bottom toolbar');
  assert.match(coach, /<SOSPhoneMock key=\{flow \+ index\} scene=\{step\.scene\}/);
});

test('guide follows along: share sheet jumps to its step, coming back finishes, install finishes', () => {
  assert.match(coach, /addEventListener\('focus', comeBack\)/);
  assert.match(coach, /addEventListener\('visibilitychange'/);
  assert.match(coach, /addEventListener\('appinstalled'/);
  assert.match(coach, /if \(sheetAt > current\) return sheetAt;/);
  assert.match(coach, /S\.O\.S\. is on your Home Screen/);
  assert.match(coach, /S\.O\.S\. is installed/);
  assert.match(coach, /Show me again/);
  assert.match(coach, /Then: \{next\.title\}/);
  const flowsSrc = coach.slice(coach.indexOf('export const FLOWS'), coach.indexOf('export function safariFlowFor'));
  for (const flow of ['ios_safari_26', 'ios_safari_classic', 'ipad_safari', 'ios_chrome', 'android']) {
    const block = flowsSrc.slice(flowsSrc.indexOf(`${flow}: [`), flowsSrc.indexOf('],', flowsSrc.indexOf(`${flow}: [`)));
    assert.equal((block.match(/sheet: true/g) || []).length, 1, flow + ' has one sheet step');
  }
});

test('download page and app both show the install pop-up, and its QR goes to the download page', () => {
  // Coming from the download page: the pop-up shows (its button opens the share sheet); no auto-start that skips it.
  assert.match(prompt, /if \(forced\) timer = window\.setTimeout\(\(\) => \{ setShow\(true\);/);
  assert.doesNotMatch(prompt, /forceCoach\(\) && isApple\) timer = window\.setTimeout\(\(\) => \{ setCoach/);
  assert.match(prompt, /app-install-qr\?url='\+encodeURIComponent\(location\.origin\+'\/download\/'\)/);
});

test('install pop-up never covers Hero uploads', async () => {
  const { readFileSync } = await import('node:fs')
  const prompt = readFileSync(new URL('../src/components/SOSInstallAppPrompt.jsx', import.meta.url), 'utf8')
  const apply = readFileSync(new URL('../src/app/hero/apply/page.jsx', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../src/components/sos-ui-v3.css', import.meta.url), 'utf8')
  const assert = (await import('node:assert/strict')).default
  assert.match(prompt, /contains\('sos-hero-setup-open'\)/, 'auto pop-up skips the Hero setup and upload screens')
  assert.match(prompt, /audienceFor\(path\) === 'provider' && signedIn\(\)\) return;/, 'no auto pop-up for signed-in providers')
  assert.match(prompt, /MutationObserver/, 'an open pop-up closes when a work sheet opens')
  assert.match(apply, /root\.classList\.add\('sos-hero-setup-open'\)/, 'upload-and-sign step marks the page busy')
  assert.match(css, /html\.sos-hero-setup-open \[aria-label="Get S\.O\.S\. provider app"\]/, 'floating button steps aside on every page')
})
