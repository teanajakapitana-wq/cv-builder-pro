'use strict';

/**
 * CV Builder Pro — Starter Presets & Schema Normalizer
 * Shared by Node.js backend and browser studio (window.CVPresets).
 * Developed by Muhammad Ma'mun, S.Sos
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CVPresets = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const SECTION_LABELS = {
    id: {
      summary: 'Ringkasan Profesional',
      experience: 'Pengalaman Kerja',
      education: 'Pendidikan',
      projects: 'Proyek Pilihan',
      skills: 'Keahlian & Teknologi',
      certifications: 'Sertifikasi & Pelatihan',
      contact: 'Kontak'
    },
    en: {
      summary: 'Professional Summary',
      experience: 'Work Experience',
      education: 'Education',
      projects: 'Selected Projects',
      skills: 'Skills & Technologies',
      certifications: 'Certifications',
      contact: 'Contact'
    }
  };

  const PRESETS = {
    software_id: {
      title: 'CV Full-Stack Engineer (ID)',
      settings: {
        template: 'harvard',
        lang: 'id',
        accent: '#1d4ed8',
        font: 'sans',
        density: 'balanced'
      },
      basics: {
        fullName: 'Raka Pratama Wijaya',
        headline: 'Senior Full-Stack Engineer · Node.js, TypeScript & Cloud Architecture',
        email: 'raka.wijaya@email.id',
        phone: '+62 812-8890-4421',
        location: 'Jakarta Selatan, DKI Jakarta',
        linkedin: 'linkedin.com/in/rakapratama',
        website: 'github.com/rakapratama',
        photoDataUrl: '',
        showPhoto: false,
        summary: 'Full-Stack Software Engineer dengan pengalaman 5+ tahun membangun aplikasi web berkinerja tinggi, API pembayaran real-time, dan otomasi operasional. Terbukti memangkas latensi transaksi hingga 46% serta memimpin migrasi sistem monorepo untuk lebih dari 180.000 pengguna aktif bulanan.'
      },
      experience: [
        {
          role: 'Lead Full-Stack Developer',
          company: 'PT Nusantara Finansial Digital',
          location: 'Jakarta',
          period: 'Jan 2024 – Sekarang',
          highlights: [
            'Merancang ulang layanan settlement QRIS & webhook menggunakan Node.js dan PostgreSQL sehingga menurunkan latensi p95 dari 410 ms menjadi 195 ms (52% lebih cepat).',
            'Memimpin tim beranggotakan 6 engineer meluncurkan dashboard rekonsiliasi otomatis yang menghemat 28 jam kerja manual tim finance setiap minggu.',
            'Mengimplementasikan idempotency key, validasi HMAC, dan rate limiting yang menjaga uptime layanan di angka 99,97%.'
          ]
        },
        {
          role: 'Software Engineer',
          company: 'Karya Kreasi Teknologi',
          location: 'Bandung',
          period: 'Mar 2021 – Des 2023',
          highlights: [
            'Mengembangkan modul multi-tenant SaaS manajemen inventori untuk 320+ UMKM dengan React, TypeScript, dan REST API.',
            'Mengoptimalkan query pelaporan bulanan dan indexing database yang mempercepat ekspor laporan dari 14 detik menjadi 1,8 detik.',
            'Membangun pipeline CI/CD GitHub Actions dengan cakupan pengujian otomatis 84% sebelum rilis produksi.'
          ]
        }
      ],
      education: [
        {
          degree: 'S1 Teknik Informatika',
          school: 'Institut Teknologi Bandung',
          period: '2016 – 2020',
          gpa: 'IPK 3,78 / 4,00',
          notes: 'Fokus Sistem Terdistribusi & Rekayasa Perangkat Lunak'
        }
      ],
      projects: [
        {
          name: 'PayGuard Webhook Monitor',
          stack: 'Node.js, SQLite, Tailwind CSS',
          link: 'github.com/rakapratama/payguard',
          description: 'Membangun engine pemantau antrean webhook real-time dengan auto-retry eksponensial yang diadopsi oleh 450+ developer open-source.'
        },
        {
          name: 'DocuScan OCR Pipeline',
          stack: 'Python, FastAPI, Docker',
          link: 'github.com/rakapratama/docuscan',
          description: 'Mengotomasi ekstraksi data invoice PDF ke format JSON terstruktur dengan akurasi 96,4%.'
        }
      ],
      skills: [
        { category: 'Backend & Database', items: ['Node.js', 'TypeScript', 'Python', 'PostgreSQL', 'SQLite', 'Redis', 'REST API'] },
        { category: 'Frontend & UI', items: ['React', 'Next.js', 'HTML5', 'CSS3 / Tailwind', 'Responsive Design'] },
        { category: 'DevOps & Cloud', items: ['Docker', 'GitHub Actions', 'Cloudflare Workers', 'Linux Server', 'Git'] }
      ],
      certifications: [
        { name: 'AWS Certified Solutions Architect – Associate', issuer: 'Amazon Web Services', year: '2024' },
        { name: 'Back-End Developer Expert', issuer: 'Dicoding Indonesia', year: '2023' }
      ]
    },

    educator_id: {
      title: 'CV Pendidik & Operator Sekolah (ID)',
      settings: {
        template: 'executive',
        lang: 'id',
        accent: '#0f766e',
        font: 'serif',
        density: 'balanced'
      },
      basics: {
        fullName: 'Ahmad Fauzi, S.Pd.',
        headline: 'Guru Informatika & Koordinator Digitalisasi Administrasi Madrasah',
        email: 'ahmad.fauzi.edu@email.id',
        phone: '+62 857-2211-9088',
        location: 'Kabupaten Bogor, Jawa Barat',
        linkedin: 'linkedin.com/in/ahmadfauzi-spd',
        website: 'portofolio-fauzi.sch.id',
        photoDataUrl: '',
        showPhoto: false,
        summary: 'Pendidik tersertifikasi dan spesialis tata kelola sistem informasi sekolah/madrasah dengan pengalaman 6+ tahun dalam pembelajaran berbasis proyek serta digitalisasi absensi, e-perpustakaan, dan evaluasi mutu (PKKM). Berhasil meningkatkan efisiensi pelaporan akademik sebesar 60% dan membimbing siswa meraih prestasi tingkat provinsi.'
      },
      experience: [
        {
          role: 'Guru Informatika & Pengelola Sistem Digital',
          company: 'MTs Terpadu Al-Hikmah',
          location: 'Bogor',
          period: 'Jul 2021 – Sekarang',
          highlights: [
            'Mendigitalisasi sistem presensi harian 480+ siswa dan 38 guru menggunakan aplikasi web real-time sehingga rekap bulanan selesai dalam 5 menit (sebelumnya 2 hari manual).',
            'Menyusun dan mengkoordinasikan bukti fisik 5 komponen PKKM secara terstruktur digital dengan tingkat kelengkapan dokumen 100%.',
            'Membina ekstrakurikuler literasi digital & desain grafis hingga meraih Juara 2 Kompetisi Sains & Teknologi Madrasah tingkat Kabupaten.'
          ]
        },
        {
          role: 'Staf Kurikulum & Operator Data Pendidikan',
          company: 'SMP Islam Bina Cendekia',
          location: 'Depok',
          period: 'Jul 2019 – Jun 2021',
          highlights: [
            'Mengelola sinkronisasi data EMIS/Dapodik, jadwal mengajar, dan e-Rapor untuk 12 rombongan belajar dengan tingkat validitas data 100% tepat waktu.',
            'Melatih 25 tenaga pendidik mengoperasikan Google Workspace dan media asesmen interaktif daring.'
          ]
        }
      ],
      education: [
        {
          degree: 'S1 Pendidikan Ilmu Komputer',
          school: 'Universitas Pendidikan Indonesia',
          period: '2015 – 2019',
          gpa: 'IPK 3,72 / 4,00',
          notes: 'Skripsi: Pengembangan E-Modul Interaktif Berbasis Web'
        }
      ],
      projects: [
        {
          name: 'Portal Absensi & Rekap Kehadiran Siswa',
          stack: 'Node.js, SQLite, Web Responsif',
          link: '',
          description: 'Membangun aplikasi presensi mandiri dengan ekspor laporan PDF/Excel otomatis untuk wali kelas dan kepala madrasah.'
        }
      ],
      skills: [
        { category: 'Akademik & Tata Kelola', items: ['Kurikulum Merdeka', 'PKKM & Akreditasi', 'EMIS & Dapodik', 'RPP & Asesmen Digital'] },
        { category: 'Teknologi Pendidikan', items: ['Google Workspace', 'Microsoft Excel Lanjut', 'Sistem Absensi Web', 'Canva Edu', 'LMS'] }
      ],
      certifications: [
        { name: 'Pendidik Profesional (Sertifikasi Guru)', issuer: 'Kementerian Agama / Kemendikbud', year: '2024' },
        { name: 'Google Certified Educator Level 2', issuer: 'Google for Education', year: '2023' }
      ]
    },

    creator_en: {
      title: 'Digital Growth & Content Strategist (EN)',
      settings: {
        template: 'sidebar',
        lang: 'en',
        accent: '#7c3aed',
        font: 'sans',
        density: 'balanced'
      },
      basics: {
        fullName: 'Nadia Kusuma Putri',
        headline: 'Digital Growth Lead & Short-Form Video Strategist',
        email: 'nadia.kusuma@email.com',
        phone: '+62 811-3409-7721',
        location: 'Jakarta, Indonesia (Remote Ready)',
        linkedin: 'linkedin.com/in/nadiakusuma',
        website: 'nadiakusuma.studio',
        photoDataUrl: '',
        showPhoto: false,
        summary: 'Data-driven Content & Growth Strategist with 4+ years scaling organic acquisition across YouTube Shorts, TikTok, and Instagram Reels. Generated 42M+ organic views and lifted trial-to-paid conversion by 31% through systematic hook testing, automated content pipelines, and high-retention storytelling.'
      },
      experience: [
        {
          role: 'Head of Organic Growth & Content',
          company: 'luminaAI Studio',
          location: 'Singapore (Remote)',
          period: 'Feb 2024 – Present',
          highlights: [
            'Scaled multi-channel short-form video engine from 120K to 2.4M monthly views in 7 months, driving 14,500+ organic SaaS signups at $0 ad spend.',
            'Built an A/B hook retention tracker across 180 videos, increasing 3-second hold rate from 58% to 79%.',
            'Automated script-to-caption production workflows, cutting per-video turnaround time by 65%.'
          ]
        },
        {
          role: 'Social Media & Campaign Specialist',
          company: 'Veloce Commerce',
          location: 'Jakarta',
          period: 'Jun 2021 – Jan 2024',
          highlights: [
            'Managed product launch campaigns for 18 consumer brands, generating Rp 3.8B in attributed affiliate & campaign GMV.',
            'Coordinated 45+ creator partnerships with structured creative briefs and clear ROI tracking.'
          ]
        }
      ],
      education: [
        {
          degree: 'B.A. in Communication & Digital Media',
          school: 'Universitas Indonesia',
          period: '2017 – 2021',
          gpa: 'GPA 3.81 / 4.00',
          notes: 'Cum Laude'
        }
      ],
      projects: [
        {
          name: 'Viral Hook Swipe Library & Retention Playbook',
          stack: 'Notion, Google Sheets, Analytics API',
          link: 'nadiakusuma.studio/playbook',
          description: 'Curated 300+ proven short-form video openings categorized by niche and retention curve, downloaded by 4,200+ creators.'
        }
      ],
      skills: [
        { category: 'Growth & Analytics', items: ['YouTube Studio Analytics', 'Retention Optimization', 'Hook Copywriting', 'SEO', 'Funnel Attribution'] },
        { category: 'Production & Tools', items: ['CapCut Pro', 'Premiere Pro', 'Figma', 'AI Voice & Video Workflows', 'Notion'] }
      ],
      certifications: [
        { name: 'Google Analytics 4 Certification', issuer: 'Google Skillshop', year: '2024' }
      ]
    },

    blank: {
      title: 'CV Baru Kosong',
      settings: {
        template: 'harvard',
        lang: 'id',
        accent: '#1d4ed8',
        font: 'sans',
        density: 'balanced'
      },
      basics: {
        fullName: '',
        headline: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        website: '',
        photoDataUrl: '',
        showPhoto: false,
        summary: ''
      },
      experience: [],
      education: [],
      projects: [],
      skills: [],
      certifications: []
    }
  };

  function clonePreset(key = 'software_id') {
    const src = PRESETS[key] || PRESETS.software_id;
    return JSON.parse(JSON.stringify(src));
  }

  function sanitizeCV(input) {
    const raw = input && typeof input === 'object' ? input : {};
    const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const basics = raw.basics && typeof raw.basics === 'object' ? raw.basics : {};

    const validTemplates = ['harvard', 'executive', 'tech', 'sidebar'];
    const validLangs = ['id', 'en'];
    const validFonts = ['sans', 'serif', 'mono'];
    const validDensities = ['compact', 'balanced', 'airy'];

    return {
      title: String(raw.title || 'CV Tanpa Judul').slice(0, 100),
      settings: {
        template: validTemplates.includes(settings.template) ? settings.template : 'harvard',
        lang: validLangs.includes(settings.lang) ? settings.lang : 'id',
        accent: /^#[0-9a-fA-F]{6}$/.test(String(settings.accent || '')) ? settings.accent : '#1d4ed8',
        font: validFonts.includes(settings.font) ? settings.font : 'sans',
        density: validDensities.includes(settings.density) ? settings.density : 'balanced'
      },
      basics: {
        fullName: String(basics.fullName || '').slice(0, 120),
        headline: String(basics.headline || '').slice(0, 180),
        email: String(basics.email || '').slice(0, 120),
        phone: String(basics.phone || '').slice(0, 60),
        location: String(basics.location || '').slice(0, 120),
        linkedin: String(basics.linkedin || '').slice(0, 180),
        website: String(basics.website || '').slice(0, 180),
        photoDataUrl: String(basics.photoDataUrl || '').startsWith('data:image/')
          ? String(basics.photoDataUrl).slice(0, 1_500_000)
          : '',
        showPhoto: Boolean(basics.showPhoto),
        summary: String(basics.summary || '').slice(0, 1500)
      },
      experience: Array.isArray(raw.experience)
        ? raw.experience.slice(0, 20).map(item => ({
            role: String(item?.role || '').slice(0, 140),
            company: String(item?.company || '').slice(0, 140),
            location: String(item?.location || '').slice(0, 100),
            period: String(item?.period || '').slice(0, 80),
            highlights: Array.isArray(item?.highlights)
              ? item.highlights.slice(0, 12).map(h => String(h || '').slice(0, 400))
              : []
          }))
        : [],
      education: Array.isArray(raw.education)
        ? raw.education.slice(0, 10).map(item => ({
            degree: String(item?.degree || '').slice(0, 140),
            school: String(item?.school || '').slice(0, 140),
            period: String(item?.period || '').slice(0, 80),
            gpa: String(item?.gpa || '').slice(0, 60),
            notes: String(item?.notes || '').slice(0, 240)
          }))
        : [],
      projects: Array.isArray(raw.projects)
        ? raw.projects.slice(0, 15).map(item => ({
            name: String(item?.name || '').slice(0, 140),
            stack: String(item?.stack || '').slice(0, 160),
            link: String(item?.link || '').slice(0, 180),
            description: String(item?.description || '').slice(0, 500)
          }))
        : [],
      skills: Array.isArray(raw.skills)
        ? raw.skills.slice(0, 12).map(item => ({
            category: String(item?.category || '').slice(0, 100),
            items: Array.isArray(item?.items)
              ? item.items.slice(0, 30).map(s => String(s || '').trim().slice(0, 60)).filter(Boolean)
              : []
          }))
        : [],
      certifications: Array.isArray(raw.certifications)
        ? raw.certifications.slice(0, 15).map(item => ({
            name: String(item?.name || '').slice(0, 160),
            issuer: String(item?.issuer || '').slice(0, 140),
            year: String(item?.year || '').slice(0, 30)
          }))
        : []
    };
  }

  return {
    SECTION_LABELS,
    PRESETS,
    clonePreset,
    sanitizeCV
  };
});
