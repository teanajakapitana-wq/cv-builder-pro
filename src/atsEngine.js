'use strict';

/**
 * CV Builder Pro — Deterministic ATS Readiness & Job Description Matcher Engine
 * Shared by Node.js backend (/api/ats-audit) and browser studio (window.ATSEngine).
 * Developed by Muhammad Ma'mun, S.Sos
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ATSEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const STOPWORDS = new Set([
    // English
    'and', 'the', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'you', 'are', 'our',
    'able', 'work', 'working', 'team', 'role', 'years', 'year', 'experience', 'strong', 'good', 'must',
    'plus', 'into', 'across', 'using', 'used', 'build', 'building', 'make', 'who', 'what', 'when', 'where',
    'their', 'they', 'them', 'can', 'all', 'any', 'more', 'other', 'such', 'than', 'then', 'also', 'both',
    'over', 'under', 'about', 'after', 'before', 'between', 'through', 'during', 'including', 'within',
    'looking', 'join', 'company', 'business', 'candidate', 'candidates', 'requirements', 'responsibilities',
    'qualifications', 'preferred', 'minimum', 'degree', 'related', 'field', 'skills', 'skill', 'ability',
    'knowledge', 'understanding', 'environment', 'fast', 'paced', 'high', 'quality', 'well',
    // Indonesian
    'dan', 'yang', 'untuk', 'dengan', 'dari', 'pada', 'dalam', 'atau', 'akan', 'bisa', 'dapat', 'serta',
    'sebagai', 'oleh', 'kami', 'anda', 'tim', 'kerja', 'bekerja', 'pengalaman', 'minimal', 'tahun',
    'memiliki', 'mampu', 'baik', 'secara', 'lebih', 'nilai', 'tambah', 'utama', 'bidang', 'terkait',
    'pendidikan', 'lulusan', 'jurusan', 'kualifikasi', 'tanggung', 'jawab', 'deskripsi', 'pekerjaan',
    'perusahaan', 'posisi', 'lowongan', 'dicari', 'dibutuhkan', 'menguasai', 'memahami', 'paham', 'siap',
    'aktif', 'jujur', 'teliti', 'disiplin', 'komunikasi', 'individu', 'maupun', 'sehari', 'hari', 'hal'
  ]);

  const ACTION_VERBS = [
    // Indonesian strong verbs
    'membangun', 'merancang', 'mengembangkan', 'mengoptimalkan', 'meningkatkan', 'memimpin',
    'mengelola', 'mengotomasi', 'memangkas', 'menurunkan', 'meluncurkan', 'mengintegrasikan',
    'menyusun', 'menganalisis', 'mengeksekusi', 'mendigitalisasi', 'memigrasikan', 'menghasilkan',
    'mencapai', 'mengkoordinasikan', 'mengimplementasikan', 'mempercepat',
    // English strong verbs
    'built', 'designed', 'developed', 'engineered', 'optimized', 'increased', 'led', 'managed',
    'automated', 'reduced', 'launched', 'integrated', 'architected', 'analyzed', 'delivered',
    'migrated', 'generated', 'achieved', 'implemented', 'accelerated', 'spearheaded', 'scaled',
    'streamlined', 'refactored', 'deployed', 'resolved'
  ];

  const METRIC_REGEX = /(\d+[.,]?\d*\s*(%|persen|x|kali|jt|juta|miliar|rb|ribu|k\b|m\b|jam|hari|minggu|bulan|detik|ms|s\b|user|siswa|guru|klien|proyek|repo|artikel|video|views|rupiah)|rp\.?\s*\d+|\$\s*\d+)/i;

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9+#./\-\s]/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function collectResumePlainText(cv) {
    if (!cv || typeof cv !== 'object') return '';
    const p = cv.basics || {};
    const parts = [
      p.fullName, p.headline, p.email, p.phone, p.location, p.website, p.linkedin, p.summary
    ];
    for (const exp of cv.experience || []) {
      parts.push(exp.role, exp.company, exp.location, exp.period, ...(exp.highlights || []));
    }
    for (const edu of cv.education || []) {
      parts.push(edu.degree, edu.school, edu.period, edu.gpa, edu.notes);
    }
    for (const proj of cv.projects || []) {
      parts.push(proj.name, proj.stack, proj.link, proj.description);
    }
    for (const group of cv.skills || []) {
      parts.push(group.category, ...(group.items || []));
    }
    for (const cert of cv.certifications || []) {
      parts.push(cert.name, cert.issuer, cert.year);
    }
    return parts.filter(Boolean).join(' ');
  }

  function extractKeywords(jobDescription, maxKeywords = 18) {
    const raw = String(jobDescription || '');
    if (!raw.trim()) return [];

    const cleaned = normalizeText(raw);
    const tokens = cleaned.split(' ').filter(Boolean);
    const counts = new Map();

    for (const rawTok of tokens) {
      const tok = rawTok.replace(/^[.\-/]+|[.\-/]+$/g, '');
      if (tok.length < 2) continue;
      if (/^\d+$/.test(tok)) continue;
      if (STOPWORDS.has(tok)) continue;
      if (tok.length === 2 && !['go', 'ui', 'ux', 'qa', 'ai', 'ml', 'ci', 'cd', 'js', 'ts', 'c#', 'hr', 'pr', 'it'].includes(tok)) {
        continue;
      }
      counts.set(tok, (counts.get(tok) || 0) + 1);
    }

    return Array.from(counts.entries())
      .sort((a, b) => {
        // Boost technical tokens (+, #, ., digits) and frequency
        const techBoostA = /[+#.]|\d/.test(a[0]) ? 1.5 : 0;
        const techBoostB = /[+#.]|\d/.test(b[0]) ? 1.5 : 0;
        return (b[1] + techBoostB) - (a[1] + techBoostA);
      })
      .slice(0, maxKeywords)
      .map(([word]) => word);
  }

  function evaluateCV(cv, jobDescription = '') {
    const safeCv = cv || {};
    const basics = safeCv.basics || {};
    const experience = Array.isArray(safeCv.experience) ? safeCv.experience : [];
    const education = Array.isArray(safeCv.education) ? safeCv.education : [];
    const skills = Array.isArray(safeCv.skills) ? safeCv.skills : [];
    const projects = Array.isArray(safeCv.projects) ? safeCv.projects : [];
    const certifications = Array.isArray(safeCv.certifications) ? safeCv.certifications : [];

    const findings = [];
    const breakdown = {
      contact: { score: 0, max: 20, label: 'Identitas & Kontak' },
      structure: { score: 0, max: 25, label: 'Kelengkapan Struktur' },
      impact: { score: 0, max: 35, label: 'Dampak & Metrik Terukur' },
      keywords: { score: 0, max: 20, label: 'Kesesuaian Kata Kunci / Skill' }
    };

    // 1. Contact & Identity (20 pts)
    if (String(basics.fullName || '').trim().length >= 3) breakdown.contact.score += 5;
    else findings.push({ severity: 'critical', text: 'Nama lengkap belum diisi.' });

    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(basics.email || '').trim())) breakdown.contact.score += 5;
    else findings.push({ severity: 'critical', text: 'Email profesional valid wajib dicantumkan agar lolos parser ATS.' });

    if (String(basics.phone || '').replace(/\D/g, '').length >= 9) breakdown.contact.score += 4;
    else findings.push({ severity: 'warning', text: 'Nomor telepon/WhatsApp aktif belum lengkap.' });

    if (String(basics.location || '').trim().length >= 3) breakdown.contact.score += 3;
    else findings.push({ severity: 'info', text: 'Tambahkan domisili (Kota, Provinsi) untuk filter lokasi rekruter.' });

    if (String(basics.linkedin || basics.website || '').trim().length >= 4) breakdown.contact.score += 3;
    else findings.push({ severity: 'info', text: 'Sertakan tautan LinkedIn, GitHub, atau portofolio.' });

    // Photo vs ATS notice
    if (basics.showPhoto && safeCv.settings?.template === 'harvard') {
      findings.push({
        severity: 'info',
        text: 'Mode Harvard ATS biasanya tanpa foto untuk perusahaan multinasional; matikan toggle Foto jika melamar korporasi global.'
      });
    }

    // 2. Structure & Summary (25 pts)
    const summaryLen = String(basics.summary || '').trim().length;
    if (summaryLen >= 90 && summaryLen <= 550) {
      breakdown.structure.score += 8;
    } else if (summaryLen > 0) {
      breakdown.structure.score += 4;
      findings.push({
        severity: 'warning',
        text: summaryLen < 90
          ? 'Ringkasan profesional terlalu pendek (< 90 karakter). Jelaskan spesialisasi & capaian inti.'
          : 'Ringkasan terlalu panjang (> 550 karakter). Padatkan menjadi 3–4 kalimat tajam.'
      });
    } else {
      findings.push({ severity: 'critical', text: 'Ringkasan profesional masih kosong.' });
    }

    if (experience.length >= 1) breakdown.structure.score += 8;
    else if (projects.length >= 1) {
      breakdown.structure.score += 5;
      findings.push({ severity: 'info', text: 'Belum ada pengalaman kerja; pastikan bagian Proyek menonjolkan hasil nyata.' });
    } else {
      findings.push({ severity: 'critical', text: 'Tambahkan minimal 1 pengalaman kerja atau proyek relevan.' });
    }

    if (education.length >= 1) breakdown.structure.score += 5;
    else findings.push({ severity: 'warning', text: 'Riwayat pendidikan belum diisi.' });

    const totalSkillItems = skills.reduce((acc, g) => acc + (Array.isArray(g.items) ? g.items.filter(Boolean).length : 0), 0);
    if (totalSkillItems >= 6) breakdown.structure.score += 4;
    else if (totalSkillItems > 0) {
      breakdown.structure.score += 2;
      findings.push({ severity: 'info', text: `Baru ada ${totalSkillItems} skill; idealnya cantumkan 6–15 keahlian spesifik.` });
    } else {
      findings.push({ severity: 'critical', text: 'Daftar keahlian (Skills) masih kosong.' });
    }

    // 3. Impact & Bullet Quality (35 pts)
    const allBullets = [];
    for (const exp of experience) {
      for (const b of exp.highlights || []) {
        if (String(b || '').trim()) allBullets.push(String(b).trim());
      }
    }
    for (const proj of projects) {
      if (String(proj.description || '').trim()) allBullets.push(String(proj.description).trim());
    }

    if (allBullets.length === 0) {
      findings.push({ severity: 'critical', text: 'Belum ada poin pencapaian (bullet points) pada pengalaman atau proyek.' });
    } else {
      let metricCount = 0;
      let actionVerbCount = 0;
      let goodLengthCount = 0;

      for (const b of allBullets) {
        if (METRIC_REGEX.test(b)) metricCount++;
        const lower = normalizeText(b);
        const firstWords = lower.split(' ').slice(0, 3);
        if (ACTION_VERBS.some(v => firstWords.includes(v) || lower.startsWith(v))) {
          actionVerbCount++;
        }
        if (b.length >= 40 && b.length <= 230) {
          goodLengthCount++;
        }
      }

      const bulletCountScore = Math.min(10, allBullets.length * 2.5);
      const metricRatio = metricCount / allBullets.length;
      const metricScore = Math.min(13, Math.round(metricRatio * 18));
      const verbRatio = actionVerbCount / allBullets.length;
      const verbScore = Math.min(7, Math.round(verbRatio * 9));
      const lengthScore = Math.min(5, Math.round((goodLengthCount / allBullets.length) * 5));

      breakdown.impact.score = Math.min(35, Math.round(bulletCountScore + metricScore + verbScore + lengthScore));

      if (metricCount === 0) {
        findings.push({
          severity: 'warning',
          text: 'Tidak ada angka/metrik terukur (%, waktu, jumlah user/siswa, Rp) di poin pengalaman. Tambahkan bukti hasil.'
        });
      } else if (metricCount < Math.ceil(allBullets.length * 0.4)) {
        findings.push({
          severity: 'info',
          text: `Baru ${metricCount} dari ${allBullets.length} poin yang memuat angka terukur. Targetkan minimal 40–50% poin punya angka.`
        });
      }

      if (actionVerbCount < Math.ceil(allBullets.length * 0.5)) {
        findings.push({
          severity: 'info',
          text: 'Awali lebih banyak poin pengalaman dengan kata kerja aktif (mis. Membangun, Mengoptimalkan, Memimpin / Built, Reduced).'
        });
      }
    }

    // 4. Keyword Match / Skill Depth (20 pts)
    const fullText = normalizeText(collectResumePlainText(safeCv));
    const jdTrimmed = String(jobDescription || '').trim();
    let matchedKeywords = [];
    let missingKeywords = [];

    if (jdTrimmed.length >= 20) {
      const targetKeywords = extractKeywords(jdTrimmed, 16);
      for (const kw of targetKeywords) {
        if (fullText.includes(kw)) matchedKeywords.push(kw);
        else missingKeywords.push(kw);
      }
      const ratio = targetKeywords.length > 0 ? matchedKeywords.length / targetKeywords.length : 0;
      breakdown.keywords.score = Math.round(ratio * 20);
      if (missingKeywords.length > 0) {
        findings.push({
          severity: ratio < 0.5 ? 'warning' : 'info',
          text: `Cocok ${matchedKeywords.length}/${targetKeywords.length} kata kunci lowongan. Pertimbangkan menambah skill relevan yang benar-benar dikuasai.`
        });
      }
    } else {
      // Without JD: score based on technical/domain richness + certifications + projects
      let baseKw = 0;
      if (totalSkillItems >= 8) baseKw += 12;
      else if (totalSkillItems >= 4) baseKw += 8;
      else if (totalSkillItems >= 1) baseKw += 4;
      if (projects.length >= 1) baseKw += 4;
      if (certifications.length >= 1) baseKw += 4;
      else if (experience.length >= 2) baseKw += 4;
      breakdown.keywords.score = Math.min(20, baseKw);
      findings.push({
        severity: 'info',
        text: 'Tempel deskripsi lowongan kerja (Job Description) di panel ATS untuk menguji kecocokan kata kunci spesifik.'
      });
    }

    const totalScore =
      breakdown.contact.score +
      breakdown.structure.score +
      breakdown.impact.score +
      breakdown.keywords.score;

    let grade = 'Perlu Perbaikan';
    if (totalScore >= 85) grade = 'Siap Kirim (ATS Strong)';
    else if (totalScore >= 70) grade = 'Kompetitif';
    else if (totalScore >= 50) grade = 'Cukup Dasar';

    return {
      score: totalScore,
      grade,
      breakdown,
      findings,
      jdActive: jdTrimmed.length >= 20,
      matchedKeywords,
      missingKeywords
    };
  }

  /**
   * Offline deterministic bullet polisher (ID & EN) so users get instant upgrades without API keys.
   */
  function polishBulletOffline(rawBullet, lang = 'id') {
    const text = String(rawBullet || '').trim().replace(/^[-•*]\s*/, '');
    if (!text) return '';

    const isEn = lang === 'en';
    const weakPrefixesId = [
      [/^bertanggung jawab (untuk |dalam |atas )?/i, 'Mengelola dan mengeksekusi '],
      [/^membantu (dalam |untuk )?/i, 'Berkolaborasi mengoptimalkan '],
      [/^mengerjakan /i, 'Membangun dan menyelesaikan '],
      [/^membuat /i, 'Merancang dan mengembangkan '],
      [/^mengurus /i, 'Mengkoordinasikan operasional '],
      [/^melakukan /i, 'Mengeksekusi ']
    ];
    const weakPrefixesEn = [
      [/^responsible for /i, 'Owned and executed '],
      [/^helped (to |with )?/i, 'Collaborated to accelerate '],
      [/^worked on /i, 'Engineered and delivered '],
      [/^made /i, 'Designed and built '],
      [/^did /i, 'Executed ']
    ];

    let improved = text;
    const rules = isEn ? weakPrefixesEn : weakPrefixesId;
    let replaced = false;
    for (const [pattern, replacement] of rules) {
      if (pattern.test(improved)) {
        improved = improved.replace(pattern, replacement);
        replaced = true;
        break;
      }
    }

    if (!replaced) {
      improved = improved.charAt(0).toUpperCase() + improved.slice(1);
    }

    if (!/[.!?]$/.test(improved)) {
      if (!METRIC_REGEX.test(improved)) {
        improved += isEn
          ? ' — improving workflow reliability and delivery turnaround.'
          : ' sehingga meningkatkan efisiensi kerja dan akurasi operasional.';
      } else {
        improved += '.';
      }
    }
    return improved;
  }

  return {
    evaluateCV,
    extractKeywords,
    polishBulletOffline,
    collectResumePlainText
  };
});
