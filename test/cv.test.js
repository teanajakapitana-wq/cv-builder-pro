'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Isolate test data store into temp folder
const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-builder-pro-test-'));
process.env.CV_DATA_DIR = tmpDataDir;

const ATSEngine = require('../src/atsEngine');
const CVPresets = require('../src/presets');
const { createServer } = require('../server');

test('ATSEngine scores strong preset >= 85 and blank preset < 20', () => {
  const strong = CVPresets.clonePreset('software_id');
  const strongRes = ATSEngine.evaluateCV(strong);
  assert.ok(strongRes.score >= 85, `Expected strong preset >= 85, got ${strongRes.score}`);
  assert.equal(strongRes.grade, 'Siap Kirim (ATS Strong)');

  const blank = CVPresets.clonePreset('blank');
  const blankRes = ATSEngine.evaluateCV(blank);
  assert.ok(blankRes.score < 20, `Expected blank preset < 20, got ${blankRes.score}`);
  assert.ok(blankRes.findings.some(f => f.severity === 'critical'));
});

test('ATSEngine matches and flags missing Job Description keywords', () => {
  const cv = CVPresets.clonePreset('software_id');
  const jd = 'Dibutuhkan Senior Backend Engineer menguasai Node.js, PostgreSQL, Docker, Kubernetes, dan GraphQL untuk sistem pembayaran.';
  const res = ATSEngine.evaluateCV(cv, jd);
  assert.equal(res.jdActive, true);
  assert.ok(res.matchedKeywords.includes('node.js') || res.matchedKeywords.includes('postgresql'));
  assert.ok(res.missingKeywords.includes('kubernetes'));
  assert.ok(res.missingKeywords.includes('graphql'));
});

test('ATSEngine offline bullet polisher upgrades passive Indonesian & English bullets', () => {
  const idOut = ATSEngine.polishBulletOffline('bertanggung jawab untuk membuat aplikasi absensi guru', 'id');
  assert.match(idOut, /^Mengelola dan mengeksekusi /);
  assert.ok(idOut.endsWith('.'));

  const enOut = ATSEngine.polishBulletOffline('responsible for payment webhook pipeline reducing latency by 40%', 'en');
  assert.match(enOut, /^Owned and executed /);
});

test('CVPresets.sanitizeCV clamps invalid settings and protects schema', () => {
  const dirty = {
    title: 'Test CV',
    settings: { template: 'invalid_tpl', lang: 'fr', accent: 'javascript:alert(1)', font: 'comic', density: 'huge' },
    basics: { fullName: 'Budi Santoso', photoDataUrl: 'http://evil.example/x.png', showPhoto: 1 }
  };
  const clean = CVPresets.sanitizeCV(dirty);
  assert.equal(clean.settings.template, 'harvard');
  assert.equal(clean.settings.lang, 'id');
  assert.equal(clean.settings.accent, '#1d4ed8');
  assert.equal(clean.basics.photoDataUrl, '');
  assert.equal(clean.basics.showPhoto, true);
});

test('HTTP Server serves studio UI, enforces security, and persists multi-version CVs', async (t) => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  t.after(() => {
    server.close();
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  });

  // 1. Health & mandatory credit check
  const healthRes = await fetch(`${base}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.match(health.credit, /Muhammad Ma'mun, S\.Sos/);

  // 2. Main Studio HTML & shared UMD scripts
  const htmlRes = await fetch(`${base}/`);
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.match(html, /CV Builder <span class="brand-pro">PRO<\/span>/);
  assert.match(html, /Developed by Muhammad Ma&#39;mun, S\.Sos|Developed by Muhammad Ma'mun, S\.Sos/);

  const engineJsRes = await fetch(`${base}/vendor/atsEngine.js`);
  assert.equal(engineJsRes.status, 200);

  // 3. Upsert, list, and delete CV version
  const educator = CVPresets.clonePreset('educator_id');
  const saveRes = await fetch(`${base}/api/cvs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 'cv_edu_test', cv: educator })
  });
  assert.equal(saveRes.status, 200);

  const listRes = await fetch(`${base}/api/cvs`);
  const listData = await listRes.json();
  assert.ok(listData.items.some(i => i.id === 'cv_edu_test'));

  const delRes = await fetch(`${base}/api/cvs/cv_edu_test`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);

  // 4. ATS Audit & Bullet Polish endpoints
  const auditRes = await fetch(`${base}/api/ats-audit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cv: educator, jobDescription: 'Guru Informatika menguasai Kurikulum Merdeka dan Google Workspace' })
  });
  assert.equal(auditRes.status, 200);
  const auditJson = await auditRes.json();
  assert.ok(auditJson.score >= 75);

  const polishRes = await fetch(`${base}/api/polish-bullet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'membuat rekap absensi siswa bulanan', lang: 'id' })
  });
  assert.equal(polishRes.status, 200);
  const polishJson = await polishRes.json();
  assert.match(polishJson.polished, /^Merancang dan mengembangkan /);
});
