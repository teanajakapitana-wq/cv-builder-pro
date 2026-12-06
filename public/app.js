'use strict';

/**
 * CV Builder Pro — Client Studio Controller
 * Developed by Muhammad Ma'mun, S.Sos
 */
(function () {
  const STORAGE_KEY = 'cv_builder_pro_store_v1';
  const ACTIVE_ID_KEY = 'cv_builder_pro_active_id_v1';
  const THEME_KEY = 'cv_builder_pro_theme_v1';

  let store = []; // [{ id, updatedAt, cv }]
  let activeId = '';
  let jobDescription = '';
  let saveTimer = null;
  let zoomMode = 'fit';

  // DOM References
  const el = {
    cvSelect: document.getElementById('cv-select'),
    presetSelect: document.getElementById('preset-select'),
    saveIndicator: document.getElementById('save-indicator'),
    studioMain: document.getElementById('studio-main'),
    a4Sheet: document.getElementById('a4-sheet'),
    paperViewport: document.getElementById('paper-viewport'),
    paperScaleShell: document.getElementById('paper-scale-shell'),
    printAtsReport: document.getElementById('print-ats-report'),
    toast: document.getElementById('toast'),

    // Basics inputs
    cvTitle: document.getElementById('f-cv-title'),
    fullName: document.getElementById('f-fullname'),
    headline: document.getElementById('f-headline'),
    email: document.getElementById('f-email'),
    phone: document.getElementById('f-phone'),
    location: document.getElementById('f-location'),
    linkedin: document.getElementById('f-linkedin'),
    website: document.getElementById('f-website'),
    showPhoto: document.getElementById('f-show-photo'),
    photoFile: document.getElementById('f-photo-file'),
    photoStatus: document.getElementById('photo-status'),
    summary: document.getElementById('f-summary'),
    summaryCounter: document.getElementById('summary-counter'),

    // Dynamic lists
    expList: document.getElementById('experience-list'),
    eduList: document.getElementById('education-list'),
    projList: document.getElementById('project-list'),
    skillList: document.getElementById('skill-list'),
    certList: document.getElementById('cert-list'),

    // ATS UI
    atsScoreRing: document.getElementById('ats-score-ring'),
    atsScoreNum: document.getElementById('ats-score-num'),
    atsGradeBadge: document.getElementById('ats-grade-badge'),
    atsTopHint: document.getElementById('ats-top-hint'),
    mobileAtsBadge: document.getElementById('mobile-ats-badge'),
    jobDescInput: document.getElementById('f-job-desc'),
    jdKeywordsBox: document.getElementById('jd-keywords-box'),
    jdMatchedList: document.getElementById('jd-matched-list'),
    jdMissingList: document.getElementById('jd-missing-list'),
    atsBreakdownBars: document.getElementById('ats-breakdown-bars'),
    atsFindingsList: document.getElementById('ats-findings-list'),

    // Design controls
    ctrlFont: document.getElementById('ctrl-font'),
    ctrlDensity: document.getElementById('ctrl-density'),
    ctrlCustomColor: document.getElementById('ctrl-custom-color'),
    ctrlZoom: document.getElementById('ctrl-zoom')
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.toast.hidden = true;
    }, 2600);
  }

  function getActiveRecord() {
    return store.find(item => item.id === activeId) || store[0];
  }

  function getActiveCV() {
    const rec = getActiveRecord();
    return rec ? rec.cv : null;
  }

  function setSaveStatus(label, pending = false) {
    el.saveIndicator.textContent = label;
    el.saveIndicator.style.opacity = pending ? '0.75' : '1';
  }

  function persistLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      localStorage.setItem(ACTIVE_ID_KEY, activeId);
    } catch {
      // Ignore quota issue
    }
  }

  async function syncRecordToServer(record) {
    try {
      const resp = await fetch('/api/cvs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: record.id, cv: record.cv })
      });
      if (resp.ok) {
        setSaveStatus('Tersimpan');
      } else {
        setSaveStatus('Tersimpan Lokal');
      }
    } catch {
      setSaveStatus('Tersimpan Lokal');
    }
  }

  function scheduleSave() {
    const rec = getActiveRecord();
    if (!rec) return;
    rec.updatedAt = new Date().toISOString();
    setSaveStatus('Menyimpan…', true);
    persistLocal();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => syncRecordToServer(rec), 350);
  }

  function onDataMutated(skipFormRebuild = true) {
    renderVersionDropdown();
    if (!skipFormRebuild) {
      populateAllFormFields();
    }
    renderSummaryCounter();
    renderA4Preview();
    renderATSAudit();
    scheduleSave();
  }

  // ---------- INITIALIZATION ----------
  async function init() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    document.documentElement.setAttribute('data-studio-theme', savedTheme);

    // Load from server first; fallback to localStorage or default preset
    let loaded = [];
    try {
      const resp = await fetch('/api/cvs');
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          loaded = data.items.map(item => ({
            id: item.id,
            updatedAt: item.updatedAt,
            cv: window.CVPresets.sanitizeCV(item.cv)
          }));
        }
      }
    } catch {
      // Fallback to local
    }

    if (loaded.length === 0) {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (Array.isArray(raw) && raw.length > 0) {
          loaded = raw.map(item => ({
            id: item.id || `cv_${Date.now()}`,
            updatedAt: item.updatedAt || new Date().toISOString(),
            cv: window.CVPresets.sanitizeCV(item.cv)
          }));
        }
      } catch {
        // Ignore
      }
    }

    if (loaded.length === 0) {
      loaded = [
        {
          id: 'cv_default_01',
          updatedAt: new Date().toISOString(),
          cv: window.CVPresets.clonePreset('software_id')
        }
      ];
    }

    store = loaded;
    const savedActive = localStorage.getItem(ACTIVE_ID_KEY);
    activeId = store.some(r => r.id === savedActive) ? savedActive : store[0].id;

    bindStaticEvents();
    renderVersionDropdown();
    populateAllFormFields();
    renderA4Preview();
    renderATSAudit();
    updatePaperScale();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updatePaperScale());
      ro.observe(el.paperViewport);
    } else {
      window.addEventListener('resize', updatePaperScale);
    }
  }

  function renderVersionDropdown() {
    el.cvSelect.innerHTML = store
      .map(rec => {
        const selected = rec.id === activeId ? 'selected' : '';
        return `<option value="${escapeHtml(rec.id)}" ${selected}>${escapeHtml(rec.cv.title || 'CV Tanpa Judul')}</option>`;
      })
      .join('');
  }

  function renderSummaryCounter() {
    const cv = getActiveCV();
    const len = (cv?.basics?.summary || '').trim().length;
    el.summaryCounter.textContent = `${len} / 90–550 kar`;
  }

  // ---------- POPULATE FORM FIELDS ----------
  function populateAllFormFields() {
    const cv = getActiveCV();
    if (!cv) return;

    el.cvTitle.value = cv.title || '';
    el.fullName.value = cv.basics.fullName || '';
    el.headline.value = cv.basics.headline || '';
    el.email.value = cv.basics.email || '';
    el.phone.value = cv.basics.phone || '';
    el.location.value = cv.basics.location || '';
    el.linkedin.value = cv.basics.linkedin || '';
    el.website.value = cv.basics.website || '';
    el.showPhoto.checked = Boolean(cv.basics.showPhoto);
    el.photoStatus.textContent = cv.basics.photoDataUrl
      ? 'Foto siap ditampilkan di CV.'
      : 'Belum ada foto diunggah.';
    el.summary.value = cv.basics.summary || '';
    renderSummaryCounter();

    // Design controls sync
    syncSegmentedButtons('[data-template]', 'template', cv.settings.template);
    syncSegmentedButtons('[data-lang]', 'lang', cv.settings.lang);
    el.ctrlFont.value = cv.settings.font || 'sans';
    el.ctrlDensity.value = cv.settings.density || 'balanced';
    el.ctrlCustomColor.value = cv.settings.accent || '#1d4ed8';

    renderExperienceEditor();
    renderEducationEditor();
    renderProjectsEditor();
    renderSkillsEditor();
    renderCertsEditor();
  }

  function syncSegmentedButtons(selector, attrKey, activeVal) {
    document.querySelectorAll(selector).forEach(btn => {
      btn.classList.toggle('active', btn.dataset[attrKey] === activeVal);
    });
  }

  // ---------- DYNAMIC REPEATERS ----------
  function renderExperienceEditor() {
    const cv = getActiveCV();
    if (!cv.experience.length) {
      el.expList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada pengalaman kerja. Klik <strong>+ Tambah Pengalaman</strong> untuk memulai.</p></div>`;
      return;
    }

    el.expList.innerHTML = cv.experience
      .map((item, idx) => {
        const bulletsHtml = (item.highlights || [])
          .map(
            (b, bIdx) => `
            <div class="bullet-row">
              <textarea rows="2" class="tactile-textarea" data-exp-bullet="${idx}:${bIdx}" placeholder="Contoh: Mengoptimalkan proses X sehingga mempercepat Y sebesar 40%…">${escapeHtml(b)}</textarea>
              <div class="bullet-actions">
                <button type="button" class="btn-tactile btn-sm btn-accent" data-polish-bullet="${idx}:${bIdx}" title="Pertajam kalimat menjadi kata kerja aktif">⚡ Pertajam</button>
                <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-bullet="${idx}:${bIdx}" title="Hapus poin">✕</button>
              </div>
            </div>
          `
          )
          .join('');

        return `
          <div class="card-3d">
            <div class="item-card-header">
              <span class="item-badge-title">Pengalaman #${idx + 1}</span>
              <div class="version-bar">
                ${idx > 0 ? `<button type="button" class="btn-tactile btn-sm" data-move-exp="${idx}:-1" title="Geser naik">↑</button>` : ''}
                ${idx < cv.experience.length - 1 ? `<button type="button" class="btn-tactile btn-sm" data-move-exp="${idx}:1" title="Geser turun">↓</button>` : ''}
                <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-exp="${idx}">Hapus</button>
              </div>
            </div>
            <div class="form-grid">
              <div>
                <label class="field-label">Posisi / Jabatan</label>
                <input type="text" class="tactile-input" data-exp-field="${idx}:role" value="${escapeHtml(item.role)}" placeholder="Mis. Lead Software Engineer" />
              </div>
              <div>
                <label class="field-label">Perusahaan / Instansi</label>
                <input type="text" class="tactile-input" data-exp-field="${idx}:company" value="${escapeHtml(item.company)}" placeholder="Nama Perusahaan" />
              </div>
              <div>
                <label class="field-label">Lokasi</label>
                <input type="text" class="tactile-input" data-exp-field="${idx}:location" value="${escapeHtml(item.location)}" placeholder="Jakarta / Remote" />
              </div>
              <div>
                <label class="field-label">Periode</label>
                <input type="text" class="tactile-input" data-exp-field="${idx}:period" value="${escapeHtml(item.period)}" placeholder="Jan 2023 – Sekarang" />
              </div>
            </div>
            <div style="margin-top:10px">
              <div class="card-header-row" style="margin-bottom:4px">
                <span class="field-label" style="margin:0">Poin Pencapaian &amp; Dampak</span>
                <button type="button" class="btn-tactile btn-sm" data-add-bullet="${idx}">+ Poin Baru</button>
              </div>
              ${bulletsHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderEducationEditor() {
    const cv = getActiveCV();
    if (!cv.education.length) {
      el.eduList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada data pendidikan.</p></div>`;
      return;
    }

    el.eduList.innerHTML = cv.education
      .map(
        (edu, idx) => `
        <div class="card-3d">
          <div class="item-card-header">
            <span class="item-badge-title">Pendidikan #${idx + 1}</span>
            <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-edu="${idx}">Hapus</button>
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label">Gelar &amp; Jurusan</label>
              <input type="text" class="tactile-input" data-edu-field="${idx}:degree" value="${escapeHtml(edu.degree)}" placeholder="S1 Teknik Informatika" />
            </div>
            <div>
              <label class="field-label">Kampus / Sekolah</label>
              <input type="text" class="tactile-input" data-edu-field="${idx}:school" value="${escapeHtml(edu.school)}" placeholder="Nama Universitas / Sekolah" />
            </div>
            <div>
              <label class="field-label">Tahun</label>
              <input type="text" class="tactile-input" data-edu-field="${idx}:period" value="${escapeHtml(edu.period)}" placeholder="2018 – 2022" />
            </div>
            <div>
              <label class="field-label">IPK / Predikat</label>
              <input type="text" class="tactile-input" data-edu-field="${idx}:gpa" value="${escapeHtml(edu.gpa)}" placeholder="IPK 3,75 / 4,00" />
            </div>
            <div class="field-span-2">
              <label class="field-label">Catatan / Prestasi Akademik (Opsional)</label>
              <input type="text" class="tactile-input" data-edu-field="${idx}:notes" value="${escapeHtml(edu.notes)}" placeholder="Fokus studi, beasiswa, atau organisasi inti" />
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderProjectsEditor() {
    const cv = getActiveCV();
    if (!cv.projects.length) {
      el.projList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada proyek pilihan.</p></div>`;
      return;
    }

    el.projList.innerHTML = cv.projects
      .map(
        (proj, idx) => `
        <div class="card-3d">
          <div class="item-card-header">
            <span class="item-badge-title">Proyek #${idx + 1}</span>
            <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-proj="${idx}">Hapus</button>
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label">Nama Proyek</label>
              <input type="text" class="tactile-input" data-proj-field="${idx}:name" value="${escapeHtml(proj.name)}" placeholder="Nama Aplikasi / Kampanye" />
            </div>
            <div>
              <label class="field-label">Teknologi / Tools</label>
              <input type="text" class="tactile-input" data-proj-field="${idx}:stack" value="${escapeHtml(proj.stack)}" placeholder="Node.js, SQLite, React" />
            </div>
            <div class="field-span-2">
              <label class="field-label">Tautan Demo / Repo (Opsional)</label>
              <input type="text" class="tactile-input" data-proj-field="${idx}:link" value="${escapeHtml(proj.link)}" placeholder="github.com/username/repo" />
            </div>
            <div class="field-span-2">
              <label class="field-label">Deskripsi &amp; Hasil Nyata</label>
              <textarea rows="2" class="tactile-textarea" data-proj-field="${idx}:description" placeholder="Jelaskan masalah yang diselesaikan dan metrik hasilnya…">${escapeHtml(proj.description)}</textarea>
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderSkillsEditor() {
    const cv = getActiveCV();
    if (!cv.skills.length) {
      el.skillList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada kategori skill.</p></div>`;
      return;
    }

    el.skillList.innerHTML = cv.skills
      .map(
        (group, idx) => `
        <div class="card-3d">
          <div class="item-card-header">
            <span class="item-badge-title">Kelompok Skill #${idx + 1}</span>
            <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-skill="${idx}">Hapus</button>
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label">Nama Kategori</label>
              <input type="text" class="tactile-input" data-skill-cat="${idx}" value="${escapeHtml(group.category)}" placeholder="Mis. Backend & Database" />
            </div>
            <div>
              <label class="field-label">Daftar Skill (Pisahkan dengan koma)</label>
              <input type="text" class="tactile-input" data-skill-items="${idx}" value="${escapeHtml((group.items || []).join(', '))}" placeholder="Node.js, PostgreSQL, Docker" />
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderCertsEditor() {
    const cv = getActiveCV();
    if (!cv.certifications.length) {
      el.certList.innerHTML = `<div class="card-3d"><p class="helper-caption">Belum ada sertifikasi.</p></div>`;
      return;
    }

    el.certList.innerHTML = cv.certifications
      .map(
        (cert, idx) => `
        <div class="card-3d">
          <div class="item-card-header">
            <span class="item-badge-title">Sertifikat #${idx + 1}</span>
            <button type="button" class="btn-tactile btn-sm btn-danger-ghost" data-del-cert="${idx}">Hapus</button>
          </div>
          <div class="form-grid">
            <div class="field-span-2">
              <label class="field-label">Nama Sertifikasi / Lisensi</label>
              <input type="text" class="tactile-input" data-cert-field="${idx}:name" value="${escapeHtml(cert.name)}" placeholder="AWS Certified Solutions Architect" />
            </div>
            <div>
              <label class="field-label">Penerbit</label>
              <input type="text" class="tactile-input" data-cert-field="${idx}:issuer" value="${escapeHtml(cert.issuer)}" placeholder="Amazon Web Services" />
            </div>
            <div>
              <label class="field-label">Tahun</label>
              <input type="text" class="tactile-input" data-cert-field="${idx}:year" value="${escapeHtml(cert.year)}" placeholder="2025" />
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // ---------- RENDER LIVE A4 DOCUMENT ----------
  function renderA4Preview() {
    const cv = getActiveCV();
    if (!cv) return;

    const tpl = cv.settings.template || 'harvard';
    const lang = cv.settings.lang || 'id';
    const font = cv.settings.font || 'sans';
    const density = cv.settings.density || 'balanced';
    const accent = cv.settings.accent || '#1d4ed8';
    const labels = window.CVPresets.SECTION_LABELS[lang] || window.CVPresets.SECTION_LABELS.id;

    el.a4Sheet.className = `a4-sheet tpl-${tpl} font-${font} density-${density}`;
    el.a4Sheet.style.setProperty('--cv-accent', accent);

    const b = cv.basics;
    const isCompletelyEmpty =
      !b.fullName &&
      !b.summary &&
      cv.experience.length === 0 &&
      cv.education.length === 0 &&
      cv.skills.length === 0;

    if (isCompletelyEmpty) {
      el.a4Sheet.innerHTML = `
        <div class="cv-empty-state">
          <h2 style="margin:0 0 6px;color:#334155;font-size:14pt">Kanvas CV A4 Siap Diisi</h2>
          <p style="margin:0;font-size:10pt">Mulai ketik identitas Anda di panel kiri, atau pilih <strong>Muat Contoh CV…</strong> di bagian atas untuk melihat struktur lengkap.</p>
        </div>
      `;
      return;
    }

    const metaParts = [b.location, b.phone, b.email, b.linkedin, b.website]
      .map(v => String(v || '').trim())
      .filter(Boolean);

    const photoHtml =
      b.showPhoto && b.photoDataUrl
        ? `<img src="${escapeHtml(b.photoDataUrl)}" alt="Foto Profil" class="cv-photo" />`
        : '';

    const expHtml = cv.experience.length
      ? `
        <section class="cv-section">
          <h2 class="cv-sec-title">${escapeHtml(labels.experience)}</h2>
          ${cv.experience
            .map(exp => {
              const bullets = (exp.highlights || []).map(x => String(x || '').trim()).filter(Boolean);
              const subLine = [exp.company, exp.location].filter(Boolean).map(escapeHtml).join(' · ');
              return `
                <div class="cv-item">
                  <div class="cv-item-top">
                    <div>
                      <span class="cv-item-title">${escapeHtml(exp.role || 'Posisi')}</span>
                      ${subLine ? `<span class="cv-item-sub"> — ${subLine}</span>` : ''}
                    </div>
                    <span class="cv-item-period">${escapeHtml(exp.period)}</span>
                  </div>
                  ${
                    bullets.length
                      ? `<ul class="cv-bullets">${bullets.map(li => `<li>${escapeHtml(li)}</li>`).join('')}</ul>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </section>
      `
      : '';

    const projHtml = cv.projects.length
      ? `
        <section class="cv-section">
          <h2 class="cv-sec-title">${escapeHtml(labels.projects)}</h2>
          ${cv.projects
            .map(
              p => `
              <div class="cv-item">
                <div class="cv-item-top">
                  <div>
                    <span class="cv-item-title">${escapeHtml(p.name)}</span>
                    ${p.stack ? `<span class="cv-stack-tag"> [${escapeHtml(p.stack)}]</span>` : ''}
                  </div>
                  ${p.link ? `<span class="cv-item-period">${escapeHtml(p.link)}</span>` : ''}
                </div>
                ${p.description ? `<p class="cv-summary" style="margin-top:2px">${escapeHtml(p.description)}</p>` : ''}
              </div>
            `
            )
            .join('')}
        </section>
      `
      : '';

    const eduHtml = cv.education.length
      ? `
        <section class="cv-section">
          <h2 class="cv-sec-title">${escapeHtml(labels.education)}</h2>
          ${cv.education
            .map(edu => {
              const sub = [edu.school, edu.gpa].filter(Boolean).map(escapeHtml).join(' · ');
              return `
                <div class="cv-item">
                  <div class="cv-item-top">
                    <div>
                      <span class="cv-item-title">${escapeHtml(edu.degree)}</span>
                      ${sub ? `<span class="cv-item-sub"> — ${sub}</span>` : ''}
                    </div>
                    <span class="cv-item-period">${escapeHtml(edu.period)}</span>
                  </div>
                  ${edu.notes ? `<p class="cv-summary" style="margin-top:2px;font-size:9pt;color:#4b5563">${escapeHtml(edu.notes)}</p>` : ''}
                </div>
              `;
            })
            .join('')}
        </section>
      `
      : '';

    const skillsInlineHtml = cv.skills.length
      ? `
        <section class="cv-section">
          <h2 class="cv-sec-title">${escapeHtml(labels.skills)}</h2>
          <div class="cv-skill-grid">
            ${cv.skills
              .filter(g => g.category || (g.items && g.items.length))
              .map(
                g => `
                <p class="cv-skill-line">
                  ${g.category ? `<span class="cv-skill-cat">${escapeHtml(g.category)}:</span> ` : ''}
                  <span>${escapeHtml((g.items || []).join(', '))}</span>
                </p>
              `
              )
              .join('')}
          </div>
        </section>
      `
      : '';

    const certsInlineHtml = cv.certifications.length
      ? `
        <section class="cv-section">
          <h2 class="cv-sec-title">${escapeHtml(labels.certifications)}</h2>
          <ul class="cv-bullets">
            ${cv.certifications
              .filter(c => c.name)
              .map(c => {
                const tail = [c.issuer, c.year].filter(Boolean).map(escapeHtml).join(', ');
                return `<li><strong>${escapeHtml(c.name)}</strong>${tail ? ` — ${tail}` : ''}</li>`;
              })
              .join('')}
          </ul>
        </section>
      `
      : '';

    if (tpl === 'sidebar') {
      el.a4Sheet.innerHTML = `
        <aside class="cv-side-col">
          <div>
            ${photoHtml}
            <h1 class="cv-name" style="font-size:16.5pt">${escapeHtml(b.fullName || 'Nama Lengkap')}</h1>
            ${b.headline ? `<p class="cv-headline" style="font-size:9.5pt">${escapeHtml(b.headline)}</p>` : ''}
          </div>
          ${
            metaParts.length
              ? `
              <div>
                <h2 class="cv-side-title">${escapeHtml(labels.contact)}</h2>
                <ul class="cv-side-list">
                  ${metaParts.map(m => `<li>${escapeHtml(m)}</li>`).join('')}
                </ul>
              </div>
            `
              : ''
          }
          ${
            cv.skills.length
              ? `
              <div>
                <h2 class="cv-side-title">${escapeHtml(labels.skills)}</h2>
                <div style="display:flex;flex-direction:column;gap:8px">
                  ${cv.skills
                    .map(
                      g => `
                      <div>
                        ${g.category ? `<div style="font-size:8.8pt;font-weight:700;color:#1e293b">${escapeHtml(g.category)}</div>` : ''}
                        <div class="cv-pill-wrap">
                          ${(g.items || []).map(it => `<span class="cv-skill-pill">${escapeHtml(it)}</span>`).join('')}
                        </div>
                      </div>
                    `
                    )
                    .join('')}
                </div>
              </div>
            `
              : ''
          }
          ${
            cv.certifications.length
              ? `
              <div>
                <h2 class="cv-side-title">${escapeHtml(labels.certifications)}</h2>
                <ul class="cv-side-list">
                  ${cv.certifications
                    .filter(c => c.name)
                    .map(c => `<li><strong>${escapeHtml(c.name)}</strong><br/><span>${escapeHtml([c.issuer, c.year].filter(Boolean).join(' · '))}</span></li>`)
                    .join('')}
                </ul>
              </div>
            `
              : ''
          }
        </aside>
        <div class="cv-main-col">
          ${
            b.summary
              ? `<section class="cv-section" style="margin-top:0"><h2 class="cv-sec-title">${escapeHtml(labels.summary)}</h2><p class="cv-summary">${escapeHtml(b.summary)}</p></section>`
              : ''
          }
          ${expHtml}
          ${projHtml}
          ${eduHtml}
        </div>
      `;
      return;
    }

    // Single-column / Header-based templates: harvard, executive, tech
    el.a4Sheet.innerHTML = `
      <header class="cv-header">
        ${photoHtml}
        <div style="flex:1;min-width:0">
          <h1 class="cv-name">${escapeHtml(b.fullName || 'Nama Lengkap')}</h1>
          ${b.headline ? `<p class="cv-headline">${escapeHtml(b.headline)}</p>` : ''}
          ${
            metaParts.length
              ? `<div class="cv-meta-row">${metaParts.map(m => `<span class="cv-meta-item">${escapeHtml(m)}</span>`).join('<span>·</span>')}</div>`
              : ''
          }
        </div>
      </header>
      ${
        b.summary
          ? `<section class="cv-section"><h2 class="cv-sec-title">${escapeHtml(labels.summary)}</h2><p class="cv-summary">${escapeHtml(b.summary)}</p></section>`
          : ''
      }
      ${expHtml}
      ${projHtml}
      ${eduHtml}
      ${skillsInlineHtml}
      ${certsInlineHtml}
    `;
  }

  // ---------- RENDER ATS AUDIT & PRINTABLE REPORT ----------
  function renderATSAudit() {
    const cv = getActiveCV();
    if (!cv) return;

    const audit = window.ATSEngine.evaluateCV(cv, jobDescription);
    el.atsScoreNum.textContent = String(audit.score);
    el.mobileAtsBadge.textContent = String(audit.score);
    el.atsGradeBadge.textContent = audit.grade;

    const toneColor =
      audit.score >= 80
        ? 'var(--status-ok)'
        : audit.score >= 55
        ? 'var(--status-warn)'
        : 'var(--status-err)';

    el.atsScoreRing.style.borderColor = toneColor;
    el.atsGradeBadge.style.color = toneColor;
    el.atsGradeBadge.style.background =
      audit.score >= 80
        ? 'rgba(16, 185, 129, 0.16)'
        : audit.score >= 55
        ? 'rgba(245, 158, 11, 0.16)'
        : 'rgba(239, 68, 68, 0.16)';

    el.atsTopHint.textContent = audit.findings.length
      ? audit.findings[0].text
      : 'Seluruh indikator utama ATS terpenuhi dengan sangat baik.';

    // Breakdown progress bars
    el.atsBreakdownBars.innerHTML = Object.values(audit.breakdown)
      .map(b => {
        const pct = Math.round((b.score / b.max) * 100);
        return `
          <div>
            <div class="bar-row-top">
              <span>${escapeHtml(b.label)}</span>
              <strong>${b.score} / ${b.max}</strong>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');

    // Findings list
    if (!audit.findings.length) {
      el.atsFindingsList.innerHTML = `<li class="finding-item">CV sudah sangat optimal dan siap dikirim ke portal rekrutmen.</li>`;
    } else {
      el.atsFindingsList.innerHTML = audit.findings
        .map(f => `<li class="finding-item finding-${escapeHtml(f.severity)}">${escapeHtml(f.text)}</li>`)
        .join('');
    }

    // Job description keyword chips
    if (audit.jdActive) {
      el.jdKeywordsBox.hidden = false;
      el.jdMatchedList.innerHTML = audit.matchedKeywords.length
        ? audit.matchedKeywords.map(kw => `<span class="kw-chip kw-matched">✓ ${escapeHtml(kw)}</span>`).join('')
        : `<span class="helper-caption">Belum ada kata kunci yang cocok.</span>`;

      el.jdMissingList.innerHTML = audit.missingKeywords.length
        ? audit.missingKeywords
            .map(kw => `<button type="button" class="kw-chip kw-missing" data-add-kw="${escapeHtml(kw)}">+ ${escapeHtml(kw)}</button>`)
            .join('')
        : `<span class="helper-caption">Semua kata kunci utama lowongan sudah tercakup!</span>`;
    } else {
      el.jdKeywordsBox.hidden = true;
    }

    // Populate printable ATS Audit Report (includes required credit)
    el.printAtsReport.innerHTML = `
      <div style="border-bottom:2px solid #1d4ed8;padding-bottom:10px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:baseline">
        <div>
          <h1 style="margin:0;font-size:18pt">Laporan Audit Kesiapan ATS — CV Builder Pro</h1>
          <p style="margin:4px 0 0;font-size:10pt;color:#475569">Kandidat: <strong>${escapeHtml(cv.basics.fullName || 'Belum diisi')}</strong> · Versi: ${escapeHtml(cv.title)}</p>
        </div>
        <div style="text-align:right">
          <div style="font-size:22pt;font-weight:800;color:#1d4ed8">${audit.score}/100</div>
          <div style="font-size:9.5pt;font-weight:700">${escapeHtml(audit.grade)}</div>
        </div>
      </div>
      <h2 style="font-size:12pt;margin:14px 0 8px">Rincian Skor Empat Pilar</h2>
      <ul style="font-size:10.5pt;line-height:1.6">
        ${Object.values(audit.breakdown)
          .map(b => `<li><strong>${escapeHtml(b.label)}:</strong> ${b.score} dari ${b.max} poin</li>`)
          .join('')}
      </ul>
      <h2 style="font-size:12pt;margin:16px 0 8px">Temuan &amp; Rekomendasi Perbaikan</h2>
      <ol style="font-size:10.5pt;line-height:1.6">
        ${
          audit.findings.length
            ? audit.findings.map(f => `<li>[${escapeHtml(f.severity.toUpperCase())}] ${escapeHtml(f.text)}</li>`).join('')
            : '<li>Tidak ada kendala kritis. Dokumen siap dikirim.</li>'
        }
      </ol>
      <footer style="margin-top:28px;padding-top:10px;border-top:1px solid #cbd5e1;font-size:9pt;color:#475569;display:flex;justify-content:space-between">
        <span>Dicetak dari CV Builder Pro</span>
        <strong>Developed by Muhammad Ma'mun, S.Sos</strong>
      </footer>
    `;
  }

  // ---------- PROPORTIONAL PAPER SCALING ----------
  function updatePaperScale() {
    if (!el.paperViewport || !el.a4Sheet) return;
    const sheetWidthPx = 794; // 210mm at 96dpi
    let scale = 1;
    if (zoomMode === 'fit') {
      const avail = el.paperViewport.clientWidth - 36;
      if (avail > 180) {
        scale = Math.min(1, Math.max(0.36, avail / sheetWidthPx));
      }
    } else {
      scale = parseFloat(zoomMode) || 1;
    }
    el.paperScaleShell.style.transform = `scale(${scale.toFixed(3)})`;
    // Reserve scaled height so scrollbar matches visual document height
    const rawHeight = el.a4Sheet.offsetHeight || 1123;
    el.paperScaleShell.style.height = `${Math.ceil(rawHeight * scale)}px`;
  }

  // ---------- PHOTO RESIZER ----------
  function readAndResizePhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 320;
          const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.round(img.width * ratio);
          const h = Math.round(img.height * ratio);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ---------- MARKDOWN EXPORT ----------
  function buildMarkdown(cv) {
    const b = cv.basics;
    const labels = window.CVPresets.SECTION_LABELS[cv.settings.lang || 'id'];
    const lines = [];
    lines.push(`# ${b.fullName || 'Nama Lengkap'}`);
    if (b.headline) lines.push(`**${b.headline}**`);
    const contacts = [b.location, b.phone, b.email, b.linkedin, b.website].filter(Boolean);
    if (contacts.length) lines.push(contacts.join(' | '));
    lines.push('');

    if (b.summary) {
      lines.push(`## ${labels.summary}`);
      lines.push(b.summary);
      lines.push('');
    }

    if (cv.experience.length) {
      lines.push(`## ${labels.experience}`);
      for (const exp of cv.experience) {
        lines.push(`### ${exp.role} — ${exp.company} (${exp.period})`);
        for (const h of exp.highlights || []) {
          if (h.trim()) lines.push(`- ${h.trim()}`);
        }
        lines.push('');
      }
    }

    if (cv.projects.length) {
      lines.push(`## ${labels.projects}`);
      for (const p of cv.projects) {
        lines.push(`### ${p.name}${p.stack ? ` [${p.stack}]` : ''}${p.link ? ` — ${p.link}` : ''}`);
        if (p.description) lines.push(p.description);
        lines.push('');
      }
    }

    if (cv.education.length) {
      lines.push(`## ${labels.education}`);
      for (const edu of cv.education) {
        lines.push(`- **${edu.degree}**, ${edu.school} (${edu.period})${edu.gpa ? ` — ${edu.gpa}` : ''}`);
      }
      lines.push('');
    }

    if (cv.skills.length) {
      lines.push(`## ${labels.skills}`);
      for (const g of cv.skills) {
        lines.push(`- **${g.category}:** ${(g.items || []).join(', ')}`);
      }
      lines.push('');
    }

    if (cv.certifications.length) {
      lines.push(`## ${labels.certifications}`);
      for (const c of cv.certifications) {
        lines.push(`- **${c.name}** — ${[c.issuer, c.year].filter(Boolean).join(', ')}`);
      }
      lines.push('');
    }

    return lines.join('\n').trim() + '\n';
  }

  // ---------- EVENT BINDINGS ----------
  function bindStaticEvents() {
    // Tabs
    document.querySelectorAll('.ed-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.dataset.tab;
        document.querySelectorAll('.ed-tab').forEach(b => {
          const active = b.dataset.tab === target;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        document.querySelectorAll('.tab-panel').forEach(panel => {
          panel.classList.toggle('active', panel.id === `panel-${target}`);
        });
      });
    });

    document.getElementById('btn-jump-ats').addEventListener('click', () => {
      document.querySelector('.ed-tab[data-tab="ats"]').click();
    });

    // Mobile viewport switcher
    document.querySelectorAll('.mobile-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.viewMode;
        document.querySelectorAll('.mobile-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        if (mode === 'preview') {
          el.studioMain.setAttribute('data-mobile-view', 'preview');
          setTimeout(updatePaperScale, 30);
        } else {
          el.studioMain.removeAttribute('data-mobile-view');
          if (mode === 'ats') {
            document.querySelector('.ed-tab[data-tab="ats"]').click();
          } else if (document.querySelector('.ed-tab.active')?.dataset.tab === 'ats') {
            document.querySelector('.ed-tab[data-tab="basics"]').click();
          }
        }
      });
    });

    // Version management
    el.cvSelect.addEventListener('change', () => {
      activeId = el.cvSelect.value;
      persistLocal();
      populateAllFormFields();
      renderA4Preview();
      renderATSAudit();
      updatePaperScale();
    });

    document.getElementById('btn-new-version').addEventListener('click', () => {
      const current = getActiveCV();
      const copy = JSON.parse(JSON.stringify(current));
      copy.title = `${current.title} (Salinan)`;
      const newRec = {
        id: `cv_${Date.now().toString(36)}`,
        updatedAt: new Date().toISOString(),
        cv: copy
      };
      store.unshift(newRec);
      activeId = newRec.id;
      onDataMutated(false);
      showToast('Versi CV baru berhasil dibuat.');
    });

    document.getElementById('btn-delete-version').addEventListener('click', async () => {
      if (store.length <= 1) {
        showToast('Minimal harus ada 1 versi CV aktif.');
        return;
      }
      const deletedId = activeId;
      store = store.filter(r => r.id !== deletedId);
      activeId = store[0].id;
      persistLocal();
      try {
        await fetch(`/api/cvs/${encodeURIComponent(deletedId)}`, { method: 'DELETE' });
      } catch {
        // Ignore offline
      }
      renderVersionDropdown();
      populateAllFormFields();
      renderA4Preview();
      renderATSAudit();
      showToast('Versi CV dihapus.');
    });

    el.presetSelect.addEventListener('change', () => {
      const key = el.presetSelect.value;
      if (!key) return;
      const rec = getActiveRecord();
      rec.cv = window.CVPresets.clonePreset(key);
      el.presetSelect.value = '';
      onDataMutated(false);
      updatePaperScale();
      showToast('Preset berhasil dimuat ke versi aktif.');
    });

    // Studio Theme Toggle
    document.getElementById('btn-theme').addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-studio-theme') || 'dark';
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-studio-theme', next);
      localStorage.setItem(THEME_KEY, next);
    });

    // Basics direct inputs
    const basicBindings = [
      [el.cvTitle, val => { getActiveCV().title = val; }],
      [el.fullName, val => { getActiveCV().basics.fullName = val; }],
      [el.headline, val => { getActiveCV().basics.headline = val; }],
      [el.email, val => { getActiveCV().basics.email = val; }],
      [el.phone, val => { getActiveCV().basics.phone = val; }],
      [el.location, val => { getActiveCV().basics.location = val; }],
      [el.linkedin, val => { getActiveCV().basics.linkedin = val; }],
      [el.website, val => { getActiveCV().basics.website = val; }],
      [el.summary, val => { getActiveCV().basics.summary = val; }]
    ];

    for (const [inputEl, setter] of basicBindings) {
      inputEl.addEventListener('input', () => {
        setter(inputEl.value);
        onDataMutated(true);
        updatePaperScale();
      });
    }

    el.showPhoto.addEventListener('change', () => {
      getActiveCV().basics.showPhoto = el.showPhoto.checked;
      onDataMutated(true);
    });

    el.photoFile.addEventListener('change', async () => {
      const file = el.photoFile.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await readAndResizePhoto(file);
        const cv = getActiveCV();
        cv.basics.photoDataUrl = dataUrl;
        cv.basics.showPhoto = true;
        el.showPhoto.checked = true;
        el.photoStatus.textContent = 'Foto siap ditampilkan di CV.';
        onDataMutated(true);
        showToast('Foto profil berhasil dimuat.');
      } catch {
        showToast('Gagal memproses file foto.');
      }
      el.photoFile.value = '';
    });

    document.getElementById('btn-clear-photo').addEventListener('click', () => {
      const cv = getActiveCV();
      cv.basics.photoDataUrl = '';
      cv.basics.showPhoto = false;
      el.showPhoto.checked = false;
      el.photoStatus.textContent = 'Belum ada foto diunggah.';
      onDataMutated(true);
    });

    // Delegated input listeners for repeaters
    document.getElementById('editor-scroll').addEventListener('input', e => {
      const t = e.target;
      const cv = getActiveCV();
      if (!cv) return;

      if (t.dataset.expField) {
        const [idx, key] = t.dataset.expField.split(':');
        cv.experience[Number(idx)][key] = t.value;
        onDataMutated(true);
        updatePaperScale();
      } else if (t.dataset.expBullet) {
        const [idx, bIdx] = t.dataset.expBullet.split(':');
        cv.experience[Number(idx)].highlights[Number(bIdx)] = t.value;
        onDataMutated(true);
        updatePaperScale();
      } else if (t.dataset.eduField) {
        const [idx, key] = t.dataset.eduField.split(':');
        cv.education[Number(idx)][key] = t.value;
        onDataMutated(true);
        updatePaperScale();
      } else if (t.dataset.projField) {
        const [idx, key] = t.dataset.projField.split(':');
        cv.projects[Number(idx)][key] = t.value;
        onDataMutated(true);
        updatePaperScale();
      } else if (t.dataset.skillCat !== undefined) {
        cv.skills[Number(t.dataset.skillCat)].category = t.value;
        onDataMutated(true);
      } else if (t.dataset.skillItems !== undefined) {
        cv.skills[Number(t.dataset.skillItems)].items = t.value
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
        onDataMutated(true);
      } else if (t.dataset.certField) {
        const [idx, key] = t.dataset.certField.split(':');
        cv.certifications[Number(idx)][key] = t.value;
        onDataMutated(true);
      }
    });

    // Delegated click listeners for repeater actions & keyword chips
    document.getElementById('editor-scroll').addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const cv = getActiveCV();

      if (btn.dataset.delExp !== undefined) {
        cv.experience.splice(Number(btn.dataset.delExp), 1);
        renderExperienceEditor();
        onDataMutated(true);
      } else if (btn.dataset.moveExp) {
        const [idxStr, dirStr] = btn.dataset.moveExp.split(':');
        const idx = Number(idxStr);
        const nextIdx = idx + Number(dirStr);
        if (cv.experience[nextIdx]) {
          const tmp = cv.experience[idx];
          cv.experience[idx] = cv.experience[nextIdx];
          cv.experience[nextIdx] = tmp;
          renderExperienceEditor();
          onDataMutated(true);
        }
      } else if (btn.dataset.addBullet !== undefined) {
        cv.experience[Number(btn.dataset.addBullet)].highlights.push('');
        renderExperienceEditor();
        onDataMutated(true);
      } else if (btn.dataset.delBullet) {
        const [idx, bIdx] = btn.dataset.delBullet.split(':').map(Number);
        cv.experience[idx].highlights.splice(bIdx, 1);
        renderExperienceEditor();
        onDataMutated(true);
      } else if (btn.dataset.polishBullet) {
        const [idx, bIdx] = btn.dataset.polishBullet.split(':').map(Number);
        const raw = cv.experience[idx].highlights[bIdx] || '';
        if (!raw.trim()) {
          showToast('Tulis draf kalimat singkat dulu sebelum dipertajam.');
          return;
        }
        cv.experience[idx].highlights[bIdx] = window.ATSEngine.polishBulletOffline(raw, cv.settings.lang);
        renderExperienceEditor();
        onDataMutated(true);
        showToast('Kalimat poin berhasil dipertajam.');
      } else if (btn.dataset.delEdu !== undefined) {
        cv.education.splice(Number(btn.dataset.delEdu), 1);
        renderEducationEditor();
        onDataMutated(true);
      } else if (btn.dataset.delProj !== undefined) {
        cv.projects.splice(Number(btn.dataset.delProj), 1);
        renderProjectsEditor();
        onDataMutated(true);
      } else if (btn.dataset.delSkill !== undefined) {
        cv.skills.splice(Number(btn.dataset.delSkill), 1);
        renderSkillsEditor();
        onDataMutated(true);
      } else if (btn.dataset.delCert !== undefined) {
        cv.certifications.splice(Number(btn.dataset.delCert), 1);
        renderCertsEditor();
        onDataMutated(true);
      } else if (btn.dataset.addKw) {
        const kw = btn.dataset.addKw;
        if (!cv.skills.length) {
          cv.skills.push({ category: 'Keahlian Tambahan', items: [kw] });
        } else {
          const targetGroup = cv.skills[0];
          if (!targetGroup.items.some(i => i.toLowerCase() === kw.toLowerCase())) {
            targetGroup.items.push(kw);
          }
        }
        renderSkillsEditor();
        onDataMutated(true);
        showToast(`Kata kunci "${kw}" ditambahkan ke Skill.`);
      }
    });

    // Add item buttons
    document.getElementById('btn-add-exp').addEventListener('click', () => {
      getActiveCV().experience.unshift({
        role: '',
        company: '',
        location: '',
        period: '',
        highlights: ['']
      });
      renderExperienceEditor();
      onDataMutated(true);
    });

    document.getElementById('btn-add-edu').addEventListener('click', () => {
      getActiveCV().education.push({ degree: '', school: '', period: '', gpa: '', notes: '' });
      renderEducationEditor();
      onDataMutated(true);
    });

    document.getElementById('btn-add-proj').addEventListener('click', () => {
      getActiveCV().projects.push({ name: '', stack: '', link: '', description: '' });
      renderProjectsEditor();
      onDataMutated(true);
    });

    document.getElementById('btn-add-skill').addEventListener('click', () => {
      getActiveCV().skills.push({ category: '', items: [] });
      renderSkillsEditor();
      onDataMutated(true);
    });

    document.getElementById('btn-add-cert').addEventListener('click', () => {
      getActiveCV().certifications.push({ name: '', issuer: '', year: '' });
      renderCertsEditor();
      onDataMutated(true);
    });

    // Job Description Matcher input
    el.jobDescInput.addEventListener('input', () => {
      jobDescription = el.jobDescInput.value;
      renderATSAudit();
    });

    // Design Ribbon controls
    document.querySelectorAll('[data-template]').forEach(btn => {
      btn.addEventListener('click', () => {
        getActiveCV().settings.template = btn.dataset.template;
        syncSegmentedButtons('[data-template]', 'template', btn.dataset.template);
        onDataMutated(true);
        updatePaperScale();
      });
    });

    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        getActiveCV().settings.lang = btn.dataset.lang;
        syncSegmentedButtons('[data-lang]', 'lang', btn.dataset.lang);
        onDataMutated(true);
      });
    });

    el.ctrlFont.addEventListener('change', () => {
      getActiveCV().settings.font = el.ctrlFont.value;
      onDataMutated(true);
    });

    el.ctrlDensity.addEventListener('change', () => {
      getActiveCV().settings.density = el.ctrlDensity.value;
      onDataMutated(true);
      updatePaperScale();
    });

    document.querySelectorAll('.color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const color = dot.dataset.accent;
        getActiveCV().settings.accent = color;
        el.ctrlCustomColor.value = color;
        onDataMutated(true);
      });
    });

    el.ctrlCustomColor.addEventListener('input', () => {
      getActiveCV().settings.accent = el.ctrlCustomColor.value;
      onDataMutated(true);
    });

    el.ctrlZoom.addEventListener('change', () => {
      zoomMode = el.ctrlZoom.value;
      updatePaperScale();
    });

    // Export / Import / Print Actions
    document.getElementById('btn-export-json').addEventListener('click', () => {
      const cv = getActiveCV();
      const slug = (cv.basics.fullName || cv.title || 'cv-backup')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const blob = new Blob([JSON.stringify(cv, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || 'cv'}-backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File cadangan JSON berhasil diunduh.');
    });

    document.getElementById('input-import-json').addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const clean = window.CVPresets.sanitizeCV(parsed);
          const newRec = {
            id: `cv_${Date.now().toString(36)}`,
            updatedAt: new Date().toISOString(),
            cv: clean
          };
          store.unshift(newRec);
          activeId = newRec.id;
          onDataMutated(false);
          updatePaperScale();
          showToast('CV dari file JSON berhasil diimpor.');
        } catch {
          showToast('File JSON tidak valid.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('btn-copy-md').addEventListener('click', async () => {
      const md = buildMarkdown(getActiveCV());
      try {
        await navigator.clipboard.writeText(md);
        showToast('CV format Markdown berhasil disalin ke clipboard.');
      } catch {
        showToast('Gagal menyalin ke clipboard.');
      }
    });

    document.getElementById('btn-print-cv').addEventListener('click', () => {
      document.body.classList.remove('printing-ats-report');
      window.print();
    });

    document.getElementById('btn-print-ats-report').addEventListener('click', () => {
      renderATSAudit();
      document.body.classList.add('printing-ats-report');
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-ats-report');
      }, 400);
    });
  }

  init();
})();
