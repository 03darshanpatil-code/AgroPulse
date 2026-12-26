import fs from 'node:fs';

const BASE = 'https://agropulse-02lh94.freebuff.site';
const vars = fs.readFileSync('.dev.vars', 'utf8');
const adminEmail = /^ADMIN_EMAIL=(.*)$/m.exec(vars)?.[1]?.trim();
const adminPassword = /^ADMIN_PASSWORD=(.*)$/m.exec(vars)?.[1]?.trim();

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
  if (cond) {
    pass += 1;
    console.log('PASS', name);
  } else {
    fail += 1;
    console.log('FAIL', name, extra);
  }
}

class Client {
  constructor() {
    this.cookie = '';
  }
  async req(method, path, body) {
    const headers = {};
    if (this.cookie) headers.Cookie = this.cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(BASE + '/api' + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const pair = setCookie.split(';')[0];
      this.cookie = pair.endsWith('=') ? '' : pair;
    }
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { status: res.status, data, headers: res.headers };
  }
}

const anon = new Client();
const admin = new Client();
const demo = new Client();
const inactive = new Client();

const page = await fetch(BASE + '/');
const html = await page.text();
check('production frontend serves HTML', page.status === 200 && html.includes('AgroPulse'));
check('production SPA deep link works', (await fetch(BASE + '/admin/settings')).status === 200);

const health = await anon.req('GET', '/health');
check('health endpoint ok', health.status === 200 && health.data.ok === true);

const adminLogin = await admin.req('POST', '/auth/admin/login', {
  email: adminEmail,
  password: adminPassword,
});
check('admin login with rotated credential', adminLogin.status === 200 && adminLogin.data.session?.role === 'admin');
const cookieHeader = adminLogin.headers.get('set-cookie') || '';
check(
  'session cookie flags',
  cookieHeader.includes('HttpOnly') && cookieHeader.includes('Secure') && cookieHeader.includes('SameSite=Lax'),
);

const badAdmin = await anon.req('POST', '/auth/admin/login', { email: adminEmail, password: 'wrong-password' });
check('admin wrong password rejected', badAdmin.status === 401);

const demoLogin = await demo.req('POST', '/auth/farmer/login', {
  identifier: 'farmer@agropulse.in',
  password: 'farmer123',
});
check('demo farmer login works', demoLogin.status === 200 && demoLogin.data.farmer?.id === 'farmer-demo');
check(
  'farmer login response has no password fields',
  demoLogin.data.farmer && !('password' in demoLogin.data.farmer) && !('password_hash' in demoLogin.data.farmer),
);

const inactiveLogin = await inactive.req('POST', '/auth/farmer/login', {
  identifier: 'manjunath@example.com',
  password: 'farmer123',
});
check('inactive seeded farmer cannot log in', inactiveLogin.status === 403 && inactiveLogin.data.error?.code === 'accountInactive');

const adminFarmers = await admin.req('GET', '/admin/farmers');
const farmers = adminFarmers.data.farmers || [];
check('production farmers readable by admin', adminFarmers.status === 200 && farmers.length >= 4);
check('farmer list hides passwords', farmers.every((f) => !('password' in f) && !('passwordHash' in f) && !('password_hash' in f)));
check('seed farmer accounts intact', ['farmer-demo', 'farmer-2', 'farmer-3', 'farmer-4'].every((id) => farmers.some((f) => f.id === id)));

const seen = new Set();
let distinct = 0;
const allCrops = await admin.req('GET', '/crops');
for (const c of allCrops.data.crops || []) seen.add(c.farmerId);
for (const id of seen) if (farmers.some((f) => f.id === id)) distinct += 1;
check('production crops readable by admin', allCrops.status === 200 && (allCrops.data.crops || []).length > 0);

const buyersRes = await demo.req('GET', '/buyers');
const buyers = buyersRes.data.buyers || [];
check('production buyer directory readable', buyersRes.status === 200 && buyers.length >= 11);
check('buyers have isSample flag', buyers.every((b) => typeof b.isSample === 'boolean' && typeof b.source === 'string'));
check(
  'sample buyers carry the sample flag and valid source',
  buyers.filter((b) => b.isSample).length >= 11 &&
    buyers.every((b) => ['sample', 'admin', 'suggestion'].includes(b.source)),
);
check(
  'sample flag is separate from verification status',
  buyers.every((b) => ['verified', 'pending', 'unverified'].includes(b.verificationStatus)) &&
    buyers.some((b) => b.verificationStatus === 'verified') &&
    buyers.some((b) => b.isSample === true),
);
check('no buyer price is zero', buyers.every((b) => b.expectedPrice === null || b.expectedPrice > 0));
const nullPrice = buyers.filter((b) => b.expectedPrice === null);
console.log('INFO buyers with missing price (null):', nullPrice.length, '| sample:', buyers.filter((b) => b.isSample).length, '| non-sample:', buyers.filter((b) => !b.isSample).length);

const market = await anon.req('GET', '/market-prices');
const prices = market.data.prices || [];
check('sample market prices present and labelled', market.status === 200 && prices.length > 0 && prices.every((p) => p.isSample === true && /sample/i.test(p.source)));

const cats = await demo.req('GET', '/categories');
check('categories intact', cats.status === 200 && (cats.data.categories || []).length >= 8);

const suggestions = await admin.req('GET', '/suggestions');
check('suggestions intact', suggestions.status === 200 && Array.isArray(suggestions.data.suggestions));
check('no new unapproved sample suggestions', suggestions.data.suggestions.filter((s) => s.status === 'pending').length >= 1);

// access control (read-only)
check('anonymous cannot list crops', (await anon.req('GET', '/crops')).status === 401);
check('anonymous cannot list buyers', (await anon.req('GET', '/buyers')).status === 401);
check('farmer cannot call admin farmers endpoint', (await demo.req('GET', '/admin/farmers')).status === 403);
check('farmer cannot call admin password requests', (await demo.req('GET', '/admin/password-requests')).status === 403);
const otherCrop = (allCrops.data.crops || []).find((c) => c.farmerId !== 'farmer-demo');
check('farmer cannot read another farmer crop by id', Boolean(otherCrop) && (await demo.req('GET', `/crops/${otherCrop.id}`)).status === 404);
check('farmer cannot moderate a crop', (await demo.req('PATCH', `/admin/crops/${otherCrop.id}/moderation`, { moderationStatus: 'flagged' })).status === 403);
check('farmer cannot reset admin password request', (await demo.req('POST', '/admin/password-requests/none/reset', {})).status === 403);
check('invalid file key rejected', (await fetch(BASE + '/api/files/..%2F..%2Fetc%2Fpasswd')).status === 404);

// admin change-password validation with wrong current password (no state change)
const wrongCurrent = await admin.req('POST', '/auth/change-password', {
  currentPassword: 'wrong-password',
  newPassword: 'Irrelevant@12345',
});
check('admin change-password verifies current password', wrongCurrent.status === 400 && wrongCurrent.data.error?.code === 'invalidCurrentPassword');

const adminSession = await admin.req('GET', '/auth/session');
check('admin session still valid after wrong-password attempt', adminSession.data.session?.role === 'admin');

const publicInfo = JSON.stringify([adminFarmers.data, buyersRes.data, cats.data, market.data, suggestions.data]);
check('no password hashes in any list response', !/pbkdf2\$/i.test(publicInfo) && !/"password(Hash|_hash)?"/i.test(publicInfo));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
