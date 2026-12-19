import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/SOSDownloadSmart.jsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../src/app/download/page.tsx', import.meta.url), 'utf8');
const getPage = readFileSync(new URL('../src/app/get/page.tsx', import.meta.url), 'utf8');

// Pull detectDevice out of the component source and run it.
const fnSrc = src.match(/const IN_APP = [^\n]+\n\nexport function detectDevice[\s\S]+?\n}\n/)[0].replace('export ', '');
const detectDevice = new Function(fnSrc + '\nreturn detectDevice;')();

test('download page reads the phone and picks one next step', () => {
  const iphoneSafari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  const iphoneInsta = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0';
  const androidChrome = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
  const androidFb = 'Mozilla/5.0 (Linux; Android 14; SM-S918U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0]';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
  assert.equal(detectDevice(iphoneSafari, false), 'ios');
  assert.equal(detectDevice(iphoneInsta, false), 'ios-inapp');
  assert.equal(detectDevice(androidChrome, false), 'android');
  assert.equal(detectDevice(androidFb, false), 'android-inapp');
  assert.equal(detectDevice(mac, false), 'desktop');
  assert.equal(detectDevice(mac, true), 'ios');
});

test('in-app browsers get a one-tap escape, Android gets native install, computers get a QR', () => {
  assert.match(src, /x-safari-https:\/\//);
  assert.match(src, /package=com\.android\.chrome/);
  assert.match(src, /prompt\.prompt\(\)/);
  assert.match(src, /app-install-qr\?url=/);
  assert.ok(src.includes("provider?'/hero/get/':'/get/'"));
  assert.doesNotMatch(src, /install=1&coach=1/);
});

test('iPhones switch to the App Store by themselves once Apple approves', () => {
  assert.match(src, /itunes\.apple\.com\/lookup\?id='\+APP_STORE_ID/);
  assert.match(src, /APP_STORE_ID = '6761696210'/);
  assert.match(src, /Download on the App Store/);
});

test('download page keeps the logo, the Hero option and the 911 line; /get points to it', () => {
  assert.match(page, /SOSDownloadSmart/);
  assert.match(page, /\/brand\/sos-logo\.webp/);
  assert.match(page, /not an emergency service/);
  assert.match(src, /I’m a SUPERHERO \(service provider\)/);
  assert.match(getPage, /from "\.\.\/download\/page"/);
});

test('installation instructions are inline and the provider page uses its own route', () => {
  assert.match(src, /Add to Home Screen/);
  assert.match(src, /Open as Web App/);
  assert.match(src, /Copy link/);
  assert.match(src, /Install app or Add to Home screen/);
  assert.match(readFileSync(new URL('../src/app/hero/get/page.tsx', import.meta.url),'utf8'), /<SOSDownloadSmart provider/);
});
