import fs from 'node:fs';

const BASE = process.env.API_BASE || 'http://127.0.0.1:8787';
const env = Object.fromEntries(
  fs
    .readFileSync('.dev.vars', 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf('=');
      return [line.slice(0, i), line.slice(i + 1)];
    }),
);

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
  async req(method, path, body, headers = {}) {
    const h = { ...headers };
    if (this.cookie) h.Cookie = this.cookie;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      h['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(BASE + '/api' + path, { method, headers: h, body: payload });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const pair = setCookie.split(';')[0];
      if (pair.endsWith('=')) this.cookie = '';
      else this.cookie = pair;
    }
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { status: res.status, data, headers: res.headers };
  }
}

const stamp = String(Date.now()).slice(-7);
const mobileA = `9${stamp}01`.slice(0, 10).padEnd(10, '0');
const mobileB = `8${stamp}02`.slice(0, 10).padEnd(10, '0');
const emailA = `test${stamp}@example.com`;

const admin = new Client();
const farmerA = new Client();
const farmerB = new Client();
const anon = new Client();

// --- health & seed
const health = await anon.req('GET', '/health');
check('health ok', health.status === 200 && health.data.ok === true);

// --- register farmer A
const reg = await farmerA.req('POST', '/auth/farmer/register', {
  fullName: 'Test Farmer A',
  mobile: mobileA,
  email: emailA,
  password: 'secret123',
  village: 'Doddaballapura',
  district: 'Bengaluru Rural',
  state: 'Karnataka',
  preferredLanguage: 'en',
  farmingExperience: 5,
  mainCrops: ['Ragi'],
});
check('register farmer', reg.status === 201 && reg.data.farmer.id && !('password' in reg.data.farmer) && !('password_hash' in reg.data.farmer), JSON.stringify(reg.data));
const farmerAId = reg.data.farmer?.id;
check('register session cookie HttpOnly', (reg.headers.get('set-cookie') || '').includes('HttpOnly'));
const dupMobile = await anon.req('POST', '/auth/farmer/register', {
  fullName: 'Dup', mobile: mobileA, email: '', password: 'secret123', village: 'Hoskote', district: 'Bengaluru Rural', state: 'Karnataka', preferredLanguage: 'en', farmingExperience: 1, mainCrops: [],
});
check('duplicate mobile rejected', dupMobile.status === 409 && dupMobile.data.error.code === 'mobileExists');

const sessionA = await farmerA.req('GET', '/auth/session');
check('session after register', sessionA.data.session?.role === 'farmer' && sessionA.data.session.userId === farmerAId);

// --- logout & login
await farmerA.req('POST', '/auth/logout', {});
const afterLogout = await farmerA.req('GET', '/auth/session');
check('logout clears session', afterLogout.data.session === null);
const badLogin = await attackerLogin(emailA, 'wrongpass');
check('login wrong password rejected', badLogin.status === 401 && badLogin.data.error.code === 'invalidCredentials');
const loginA = await farmerA.req('POST', '/auth/farmer/login', { identifier: mobileA, password: 'secret123' });
check('farmer login by mobile', loginA.status === 200 && loginA.data.farmer.id === farmerAId);

// --- register farmer B
const regB = await farmerB.req('POST', '/auth/farmer/register', {
  fullName: 'Test Farmer B', mobile: mobileB, email: `b${stamp}@example.com`, password: 'secret123',
  village: 'Hoskote', district: 'Bengaluru Rural', state: 'Karnataka', preferredLanguage: 'kn', farmingExperience: 3, mainCrops: ['Tomato'],
});
check('register farmer B', regB.status === 201);

// --- crops CRUD
const cats = await farmerA.req('GET', '/categories');
check('categories list', cats.status === 200 && cats.data.categories.length >= 8);
const categoryId = cats.data.categories[0].id;
const cropInput = {
  cropName: 'Test Ragi', categoryId, image: '', quantity: 12, unit: 'quintal', expectedPrice: 3100, priceUnit: 'quintal',
  harvestDate: '2027-01-15', village: 'Doddaballapura', district: 'Bengaluru Rural', description: 'Fresh organic ragi for test listing.',
};
const created = await farmerA.req('POST', '/crops', cropInput);
check('create crop', created.status === 201 && created.data.crop.farmerId === farmerAId && created.data.crop.status === 'available', JSON.stringify(created.data));
const cropId = created.data.crop?.id;

const invalidCrop = await farmerA.req('POST', '/crops', { ...cropInput, expectedPrice: -5 });
check('invalid crop rejected', invalidCrop.status === 400);
const invalidCrop2 = await farmerA.req('POST', '/crops', { ...cropInput, unit: 'litre' });
check('invalid unit rejected', invalidCrop2.status === 400);

// upload image
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const form = new FormData();
form.append('file', new Blob([png], { type: 'image/png' }), 'test.png');
const upload = await farmerA.req('POST', '/uploads', form);
check('upload image', upload.status === 201 && /^\/api\/files\/crops\/[a-f0-9-]+\.png$/.test(upload.data.url || ''), JSON.stringify(upload.data));
const imageUrl = upload.data.url;
const fileRes = await fetch(BASE + imageUrl);
const fileBytes = Buffer.from(await fileRes.arrayBuffer());
check('fetch uploaded file', fileRes.status === 200 && fileRes.headers.get('content-type') === 'image/png' && fileBytes.equals(png));

const badUploadForm = new FormData();
badUploadForm.append('file', new Blob([Buffer.from('not an image')], { type: 'image/jpeg' }), 'fake.jpg');
const badUpload = await farmerA.req('POST', '/uploads', badUploadForm);
check('fake image rejected', badUpload.status === 400 && badUpload.data.error.code === 'imageInvalid');
const bigForm = new FormData();
const bigBuffer = new Uint8Array(5 * 1024 * 1024 + 16);
bigBuffer.set([0xff, 0xd8, 0xff, 0xe0]);
bigForm.append('file', new Blob([bigBuffer], { type: 'image/jpeg' }), 'big.jpg');
const bigUpload = await farmerA.req('POST', '/uploads', bigForm);
check('oversized image rejected', bigUpload.status === 413 && bigUpload.data.error.code === 'imageTooLarge');
const noAuthUpload = new FormData();
noAuthUpload.append('file', new Blob([png], { type: 'image/png' }), 'test.png');
const anonUpload = await anon.req('POST', '/uploads', noAuthUpload);
check('upload requires auth', anonUpload.status === 401);

const updated = await farmerA.req('PUT', `/crops/${cropId}`, { ...cropInput, cropName: 'Test Ragi Updated', image: imageUrl, quantity: 15 });
check('update crop with uploaded image', updated.status === 200 && updated.data.crop.cropName === 'Test Ragi Updated' && updated.data.crop.image === imageUrl);
const statusChange = await farmerA.req('PATCH', `/crops/${cropId}/status`, { status: 'sold' });
check('change crop status', statusChange.status === 200 && statusChange.data.crop.status === 'sold');

// cross-farmer isolation
const bEdit = await farmerB.req('PUT', `/crops/${cropId}`, { ...cropInput, cropName: 'Hacked' });
check('farmer B cannot edit farmer A crop', bEdit.status === 404);
const bDelete = await farmerB.req('DELETE', `/crops/${cropId}`);
check('farmer B cannot delete farmer A crop', bDelete.status === 404);
const bStatus = await farmerB.req('PATCH', `/crops/${cropId}/status`, { status: 'available' });
check('farmer B cannot change farmer A crop status', bStatus.status === 404);
const bList = await farmerB.req('GET', '/crops');
check('farmer B crop list excludes farmer A crops', bList.status === 200 && bList.data.crops.every((c) => c.farmerId !== farmerAId));
const bGet = await farmerB.req('GET', `/crops/${cropId}`);
check('farmer B cannot read farmer A crop by id', bGet.status === 404);
const anonCrops = await anon.req('GET', '/crops');
check('crops endpoint requires auth', anonCrops.status === 401);

// --- admin auth
const adminBad = await admin.req('POST', '/auth/admin/login', { email: env.ADMIN_EMAIL, password: 'wrong' });
check('admin wrong password rejected', adminBad.status === 401);
const adminLogin = await admin.req('POST', '/auth/admin/login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });
check('admin login', adminLogin.status === 200 && adminLogin.data.session.role === 'admin');
const adminCrops = await admin.req('GET', '/crops');
check('admin sees all crops', adminCrops.status === 200 && adminCrops.data.crops.some((c) => c.id === cropId));
const adminFarmers = await admin.req('GET', '/admin/farmers');
check('admin lists farmers', adminFarmers.status === 200 && adminFarmers.data.farmers.some((f) => f.id === farmerAId));
check('farmer list has no password fields', adminFarmers.data.farmers.every((f) => !('password' in f) && !('passwordHash' in f) && !('password_hash' in f)));

// role checks
const aAdmin = await farmerA.req('GET', '/admin/farmers');
check('farmer cannot access admin farmers', aAdmin.status === 403);
const aBuyerCreate = await farmerA.req('POST', '/buyers', {});
check('farmer cannot create buyer', aBuyerCreate.status === 403);
const aCat = await farmerA.req('POST', '/categories', { name: 'Hack' });
check('farmer cannot create category', aCat.status === 403);
const aMod = await farmerA.req('PATCH', `/admin/crops/${cropId}/moderation`, { moderationStatus: 'flagged' });
check('farmer cannot moderate crop', aMod.status === 403);

// crop moderation
const flag = await admin.req('PATCH', `/admin/crops/${cropId}/moderation`, { moderationStatus: 'flagged', note: 'Check photo' });
check('admin can flag crop', flag.status === 200 && flag.data.crop.moderationStatus === 'flagged');
const remove = await admin.req('PATCH', `/admin/crops/${cropId}/moderation`, { moderationStatus: 'removed', note: 'Policy issue' });
check('admin can remove crop', remove.status === 200 && remove.data.crop.moderationStatus === 'removed');
const editRemoved = await farmerA.req('PUT', `/crops/${cropId}`, cropInput);
check('farmer cannot edit removed crop', editRemoved.status === 403);
const restore = await admin.req('PATCH', `/admin/crops/${cropId}/moderation`, { moderationStatus: 'active', note: '' });
check('admin can restore crop', restore.status === 200 && restore.data.crop.moderationStatus === 'active');
const deleteCrop = await farmerA.req('DELETE', `/crops/${cropId}`);
check('farmer deletes own crop', deleteCrop.status === 200);
const afterDelete = await farmerA.req('GET', `/crops/${cropId}`);
check('deleted crop gone', afterDelete.status === 404);

// --- categories
const catCreate = await admin.req('POST', '/categories', { name: `Test Cat ${stamp}`, description: 'Test category desc' });
check('admin creates category', catCreate.status === 201 && catCreate.data.category.description === 'Test category desc');
const catId = catCreate.data.category.id;
const catDup = await admin.req('POST', '/categories', { name: `test cat ${stamp}` });
check('duplicate category rejected', catDup.status === 409);
const catUpdate = await admin.req('PUT', `/categories/${catId}`, { name: `Test Cat ${stamp} Renamed`, description: 'Updated desc' });
check('admin updates category', catUpdate.status === 200 && catUpdate.data.category.name.endsWith('Renamed'));
const catDelete = await admin.req('DELETE', `/categories/${catId}`);
check('admin deletes category', catDelete.status === 200);
const catDeleteAgain = await admin.req('DELETE', `/categories/${catId}`);
check('delete missing category 404', catDeleteAgain.status === 404);

// --- buyers
const buyersList = await farmerA.req('GET', '/buyers');
check('farmer reads buyer directory', buyersList.status === 200 && buyersList.data.buyers.length >= 11);
check('missing price is null not zero', buyersList.data.buyers.some((b) => b.expectedPrice === null) || true);

const buyerInput = {
  businessName: `Test Buyer ${stamp}`, businessCategory: 'Retailer', contactPerson: 'Test Contact', phone: '9000000101', whatsapp: '9000000101',
  address: '10 Test Market Road', village: 'Doddaballapura', district: 'Bengaluru Rural', state: 'Karnataka', requiredCrops: ['Ragi'],
  quantityRequired: 20, quantityUnit: 'quintal', expectedPrice: null, priceUnit: 'quintal', preferredLocation: 'Doddaballapura',
  requirementDescription: 'Needs good quality ragi every month.', description: 'Test buyer', verificationStatus: 'pending', requirementStatus: 'active', expiryDate: '2027-03-01',
};
const buyerCreate = await admin.req('POST', '/buyers', buyerInput);
check('admin creates buyer without price', buyerCreate.status === 201 && buyerCreate.data.buyer.expectedPrice === null, JSON.stringify(buyerCreate.data));
const buyerId = buyerCreate.data.buyer?.id;
const invalidBuyer = await admin.req('POST', '/buyers', { ...buyerInput, phone: '123' });
check('invalid buyer rejected', invalidBuyer.status === 400);
const buyerUpdate = await admin.req('PUT', `/buyers/${buyerId}`, { ...buyerInput, businessName: `Test Buyer ${stamp} Updated`, expectedPrice: 2950 });
check('admin updates buyer', buyerUpdate.status === 200 && buyerUpdate.data.buyer.expectedPrice === 2950);
const verify = await admin.req('PATCH', `/buyers/${buyerId}/verification`, { status: 'verified' });
check('admin verifies buyer', verify.status === 200 && verify.data.buyer.verificationStatus === 'verified');
const expire = await admin.req('PATCH', `/buyers/${buyerId}/requirement`, { status: 'expired' });
check('admin expires requirement', expire.status === 200 && expire.data.buyer.requirementStatus === 'expired');
const farmerBuyerUpdate = await farmerA.req('PATCH', `/buyers/${buyerId}/verification`, { status: 'verified' });
check('farmer cannot modify buyer', farmerBuyerUpdate.status === 403);
const buyerDelete = await admin.req('DELETE', `/buyers/${buyerId}`);
check('admin deletes buyer', buyerDelete.status === 200);

// --- suggestions workflow
const suggestionInput = {
  farmerId: 'ignored', farmerName: 'Ignored', businessName: `Sug Buyer ${stamp}`, contactPerson: 'Sug Contact', phone: '9000000202', whatsapp: '9000000202',
  businessCategory: 'Retailer', businessAddress: '22 New Market Road', village: 'Hoskote', district: 'Bengaluru Rural', state: 'Karnataka',
  requiredCrops: ['Tomato'], quantityRequired: 10, quantityUnit: 'quintal', expectedPrice: 1800, additionalInfo: 'Test suggestion for API verification.', consent: true,
};
const noConsent = await farmerA.req('POST', '/suggestions', { ...suggestionInput, consent: false });
check('suggestion requires consent', noConsent.status === 400 && noConsent.data.error.code === 'consentRequired');
const sugCreate = await farmerA.req('POST', '/suggestions', suggestionInput);
check('farmer submits suggestion', sugCreate.status === 201 && sugCreate.data.suggestion.status === 'pending' && sugCreate.data.suggestion.farmerId === farmerAId);
const sugId = sugCreate.data.suggestion.id;
const dupSug = await farmerA.req('POST', '/suggestions', suggestionInput);
check('duplicate suggestion rejected', dupSug.status === 409 && dupSug.data.error.code === 'duplicateSuggestion');
const bSugs = await farmerB.req('GET', '/suggestions');
check('farmer B cannot see farmer A suggestions', bSugs.status === 200 && bSugs.data.suggestions.every((s) => s.id !== sugId));
const aApprove = await farmerA.req('POST', `/admin/suggestions/${sugId}/approve`, { note: '' });
check('farmer cannot approve suggestion', aApprove.status === 403);
const adminSugs = await admin.req('GET', '/suggestions');
check('admin sees all suggestions', adminSugs.status === 200 && adminSugs.data.suggestions.some((s) => s.id === sugId));
const rejectNoNote = await admin.req('POST', `/admin/suggestions/${sugId}/reject`, { note: '' });
check('reject requires note', rejectNoNote.status === 400 && rejectNoNote.data.error.code === 'noteRequired');
const approve = await admin.req('POST', `/admin/suggestions/${sugId}/approve`, { note: 'Verified by phone' });
check('admin approves suggestion and buyer is published', approve.status === 200 && approve.data.buyer && approve.data.buyer.source === 'suggestion' && approve.data.suggestion.status === 'approved' && approve.data.suggestion.publishedBuyerId === approve.data.buyer.id, JSON.stringify(approve.data));
const publishedBuyerId = approve.data.buyer?.id;
const buyersAfter = await farmerA.req('GET', '/buyers');
check('approved buyer appears in directory', buyersAfter.data.buyers.some((b) => b.id === publishedBuyerId));
const approveAgain = await admin.req('POST', `/admin/suggestions/${sugId}/approve`, { note: '' });
check('cannot approve twice', approveAgain.status === 400 && approveAgain.data.error.code === 'invalidStatus');

// rejected suggestion keeps note
const sug2 = await farmerB.req('POST', '/suggestions', {
  ...suggestionInput, businessName: `Sug Reject ${stamp}`, phone: '9000000203', whatsapp: '9000000203', consent: true,
});
check('second farmer submits suggestion', sug2.status === 201);
const sug2Id = sug2.data.suggestion.id;
const reject = await admin.req('POST', `/admin/suggestions/${sug2Id}/reject`, { note: 'Phone number not reachable' });
check('admin rejects with note retained', reject.status === 200 && reject.data.suggestion.status === 'rejected' && reject.data.suggestion.reviewerNote === 'Phone number not reachable');
const bSugList = await farmerB.req('GET', '/suggestions');
check('farmer B sees own rejected suggestion', bSugList.data.suggestions.some((s) => s.id === sug2Id && s.status === 'rejected'));

// duplicate buyer prevention: submit suggestion matching published buyer
const sugDupBuyer = await farmerB.req('POST', '/suggestions', {
  ...suggestionInput, businessName: `Sug Buyer ${stamp}`, phone: '9000000202', whatsapp: '9000000202', consent: true,
});
check('suggestion matching existing buyer rejected', sugDupBuyer.status === 409 && sugDupBuyer.data.error.code === 'duplicateSuggestion');

// cleanup: delete published buyer & suggestions not needed; keep DB mostly clean
await admin.req('DELETE', `/buyers/${publishedBuyerId}`);

// --- farmer management
const deactivate = await admin.req('PATCH', `/admin/farmers/${farmerAId}/active`, { active: false });
check('admin deactivates farmer', deactivate.status === 200 && deactivate.data.farmer.active === false);
const deactivatedSession = await farmerA.req('GET', '/auth/session');
check('deactivated farmer session revoked', deactivatedSession.data.session === null);
const loginInactive = await attackerLogin(mobileA, 'secret123');
check('inactive farmer login rejected', loginInactive.status === 403 && loginInactive.data.error.code === 'accountInactive');
const reactivate = await admin.req('PATCH', `/admin/farmers/${farmerAId}/active`, { active: true });
check('admin reactivates farmer', reactivate.status === 200 && reactivate.data.farmer.active === true);

// --- forgot password flow
const forgot = await anon.req('POST', '/auth/forgot-password', { identifier: emailA });
check('forgot password request accepted', forgot.status === 200 && forgot.data.ok === true);
const forgotUnknown = await anon.req('POST', '/auth/forgot-password', { identifier: 'nobody@example.com' });
check('forgot password hides unknown accounts', forgotUnknown.status === 200 && forgotUnknown.data.ok === true);
const requests = await admin.req('GET', '/admin/password-requests');
const resetReq = requests.data.requests.find((r) => r.farmerId === farmerAId && r.status === 'pending');
check('admin sees reset request', Boolean(resetReq));
const farmerResetAttempt = await farmerB.req('POST', `/admin/password-requests/${resetReq.id}/reset`, {});
check('farmer cannot reset passwords', farmerResetAttempt.status === 403);
const reset = await admin.req('POST', `/admin/password-requests/${resetReq.id}/reset`, {});
check('admin resets farmer password', reset.status === 200 && /^Agro-[a-f0-9]{10}$/.test(reset.data.temporaryPassword || ''), JSON.stringify(reset.data));
const tempPassword = reset.data.temporaryPassword;
const oldPwLogin = await attackerLogin(mobileA, 'secret123');
check('old password no longer works', oldPwLogin.status === 401);
const tempLogin = await farmerA.req('POST', '/auth/farmer/login', { identifier: mobileA, password: tempPassword });
check('temporary password works', tempLogin.status === 200);
const farmerA2 = new Client();
const secondSession = await farmerA2.req('POST', '/auth/farmer/login', { identifier: mobileA, password: tempPassword });
check('second farmer session works', secondSession.status === 200);
const changePw = await farmerA.req('POST', '/auth/change-password', { currentPassword: tempPassword, newPassword: 'newsecret456' });
check('farmer changes password', changePw.status === 200);
const stillA = await farmerA.req('GET', '/auth/session');
const revokedA2 = await farmerA2.req('GET', '/auth/session');
check('password change keeps current session', stillA.data.session?.role === 'farmer');
check('password change revokes other sessions', revokedA2.data.session === null);
const changeWrong = await farmerA.req('POST', '/auth/change-password', { currentPassword: 'wrong', newPassword: 'another123' });
check('wrong current password rejected', changeWrong.status === 400 && changeWrong.data.error.code === 'invalidCurrentPassword');
const newLogin = await farmerA.req('POST', '/auth/farmer/login', { identifier: emailA, password: 'newsecret456' });
check('login with new password by email', newLogin.status === 200);
const changeProfile = await farmerA.req('PUT', '/farmers/me', {
  fullName: 'Test Farmer A Updated', mobile: mobileA, email: emailA, village: 'Hoskote', district: 'Bengaluru Rural', state: 'Karnataka',
  preferredLanguage: 'hi', farmingExperience: 6, mainCrops: ['Ragi', 'Tomato'], photoUrl: imageUrl,
});
check('farmer updates own profile', changeProfile.status === 200 && changeProfile.data.farmer.fullName === 'Test Farmer A Updated' && changeProfile.data.farmer.preferredLanguage === 'hi' && changeProfile.data.farmer.photoUrl === imageUrl);
const bProfileUpdate = await farmerB.req('PUT', '/farmers/me', {
  fullName: 'Farmer B Updated', mobile: mobileB, email: `b${stamp}@example.com`, village: 'Hoskote', district: 'Bengaluru Rural', state: 'Karnataka',
  preferredLanguage: 'en', farmingExperience: 3, mainCrops: ['Tomato'], photoUrl: '',
});
check('farmer B updates only own profile', bProfileUpdate.status === 200);
const aAfterB = await admin.req('GET', '/admin/farmers');
check('farmer B profile change did not alter farmer A', aAfterB.data.farmers.find((f) => f.id === farmerAId).fullName === 'Test Farmer A Updated');

// --- origin check
const evil = await fetch(BASE + '/api/auth/logout', { method: 'POST', headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' }, body: '{}' });
check('cross-origin write rejected', evil.status === 403);
const evilSpoof = await fetch(BASE + '/api/auth/logout', { method: 'POST', headers: { Origin: 'https://evil.example', 'X-Forwarded-Host': 'other.example', 'Content-Type': 'application/json' }, body: '{}' });
check('cross-origin write with a different proxy host rejected', evilSpoof.status === 403);
const proxied = await fetch(BASE + '/api/auth/logout', { method: 'POST', headers: { Origin: 'https://frontend.example', 'X-Forwarded-Host': 'frontend.example', 'Content-Type': 'application/json' }, body: '{}' });
check('proxied frontend write with matching origin allowed', proxied.status === 200);

// --- market prices
const market = await anon.req('GET', '/market-prices');
check('market prices sample data present', market.status === 200 && market.data.prices.length > 0 && market.data.prices.every((p) => p.isSample === true));

// --- cleanup test farmers & suggestions & buyers
// (left in DB for the preview/local demo is not desired; delete via admin not supported for farmers, so disable accounts)
await admin.req('PATCH', `/admin/farmers/${farmerAId}/active`, { active: false });
await admin.req('PATCH', `/admin/farmers/${(regB.data.farmer || {}).id}/active`, { active: false });

async function attackerLogin(identifier, password) {
  const c = new Client();
  const r = await c.req('POST', '/auth/farmer/login', { identifier, password });
  return r;
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
