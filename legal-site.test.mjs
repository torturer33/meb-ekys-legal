import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const siteRoot = path.resolve(import.meta.dirname);
const pages = [
  'index.html',
  'privacy-policy.html',
  'terms-of-service.html',
  'community-rules.html',
];
const legalDocuments = [
  'privacy-policy.html',
  'terms-of-service.html',
  'community-rules.html',
];
const repoRoot = path.resolve(siteRoot, '..');
const prohibitedSource = [
  '<script',
  '<form',
  'http://',
  'https://',
  'TODO',
  'TBD',
  'example.com',
  'lorem ipsum',
];

function localTargets(source) {
  return [...source.matchAll(/(?:href|src)=["']([^"']+)["']/gi)]
    .map(([, target]) => target.split('#', 1)[0])
    .filter((target) => target && !target.includes(':'));
}

function headingLevels(source) {
  return [...source.matchAll(/<h([1-6])\b[^>]*>/gi)]
    .map(([, level]) => Number(level));
}

function pngDimensions(source) {
  assert.equal(source.subarray(1, 4).toString('ascii'), 'PNG');
  return {
    width: source.readUInt32BE(16),
    height: source.readUInt32BE(20),
  };
}

const targetOrigins = new Map();

for (const page of pages) {
  const pagePath = path.join(siteRoot, page);

  if (!fs.existsSync(pagePath)) {
    continue;
  }

  for (const target of localTargets(fs.readFileSync(pagePath, 'utf8'))) {
    const origins = targetOrigins.get(target) ?? new Set();
    origins.add(page);
    targetOrigins.set(target, origins);
  }
}

for (const page of pages) {
  test(`${page} exposes semantic landmarks, crawl metadata, and sequential headings`, () => {
    const source = fs.readFileSync(path.join(siteRoot, page), 'utf8');

    for (const landmark of ['header', 'nav', 'main', 'article', 'footer']) {
      assert.equal(
        (source.match(new RegExp(`<${landmark}\\b`, 'gi')) ?? []).length,
        1,
        `${page} must contain one ${landmark} landmark`,
      );
    }

    assert.match(
      source,
      /<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["']index,follow["'][^>]*>/i,
    );

    const levels = headingLevels(source);
    assert.equal(levels[0], 1, `${page} must begin its heading outline at h1`);
    for (let index = 1; index < levels.length; index += 1) {
      assert.ok(
        levels[index] <= levels[index - 1] + 1,
        `${page} must not skip from h${levels[index - 1]} to h${levels[index]}`,
      );
    }
  });
}

for (const page of legalDocuments) {
  test(`${page} labels effective and update dates separately`, () => {
    const source = fs.readFileSync(path.join(siteRoot, page), 'utf8');

    assert.match(
      source,
      /Yürürlük tarihi:\s*<time datetime=["']2026-07-28["']>28 Temmuz 2026<\/time>/,
    );
    assert.match(
      source,
      /Son güncelleme tarihi:\s*<time datetime=["']2026-07-28["']>28 Temmuz 2026<\/time>/,
    );
    assert.equal((source.match(/<time\b/gi) ?? []).length, 2);
  });
}

for (const page of pages) {
  const pagePath = path.join(siteRoot, page);
  const isDeferred = page !== 'index.html' && !fs.existsSync(pagePath);

  test(`${page} provides the shared legal-center document contract`, { skip: isDeferred }, () => {
    assert.ok(fs.existsSync(pagePath), `${page} must exist`);

    const source = fs.readFileSync(pagePath, 'utf8');

    assert.match(source, /<html\b[^>]*\blang=["']tr["']/i);
    assert.match(source, /<meta\b[^>]*\bname=["']viewport["'][^>]*>/i);
    assert.equal((source.match(/<main\b/gi) ?? []).length, 1);
    assert.equal((source.match(/<h1\b/gi) ?? []).length, 1);
    assert.match(source, /<a\b[^>]*\bhref=["']#ana-icerik["'][^>]*>/i);

    for (const document of legalDocuments) {
      assert.match(source, new RegExp(`href=["']${document}["']`, 'i'));
    }

    assert.match(source, /Serhat Okan/);
    assert.match(source, /destek@torturer33\.com/);

    for (const prohibited of prohibitedSource) {
      assert.equal(source.toLowerCase().includes(prohibited.toLowerCase()), false, `${page} must not include ${prohibited}`);
    }
  });
}

for (const [target, origins] of targetOrigins) {
  const originList = [...origins].join(', ');

  test(`${target} resolves for ${originList}`, () => {
    assert.ok(fs.existsSync(path.resolve(siteRoot, target)), `${target} must exist for local references from ${originList}`);
  });
}

test('shared stylesheet supplies accessible responsive and print treatments', () => {
  const stylesheetPath = path.join(siteRoot, 'styles.css');
  assert.ok(fs.existsSync(stylesheetPath), 'styles.css must exist');

  const source = fs.readFileSync(stylesheetPath, 'utf8');
  assert.match(source, /:focus-visible/);
  assert.match(source, /@media\s*\(prefers-color-scheme:\s*dark\)/);
  assert.match(source, /@media\s+print/);
  assert.match(source, /max-width:\s*20rem/);
});

test('desktop header remains sticky while legal documents scroll', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'styles.css'), 'utf8');
  const desktopRules = source.match(/@media\s*\(min-width:\s*52rem\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';

  assert.match(desktopRules, /\.site-header\s*\{[^}]*position:\s*sticky[^}]*top:\s*0[^}]*z-index:/);
});

test('skip-link destination clears the desktop sticky header', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'styles.css'), 'utf8');
  const desktopRules = source.match(/@media\s*\(min-width:\s*52rem\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';

  assert.match(desktopRules, /#ana-icerik\s*\{[^}]*scroll-margin-top:\s*[^;}]+/);
});

test('README supplies a portable Cloudflare publishing handoff', () => {
  const readmePath = path.join(siteRoot, 'README.md');
  assert.ok(fs.existsSync(readmePath), 'legal-site/README.md must exist');

  const source = fs.readFileSync(readmePath, 'utf8');

  assert.match(source, /python -m http\.server 8080 --directory legal-site/);
  const expectedOrigin = '<YAYIN_ORIJINI>';
  const expectedPublicMappings = {
    index: `${expectedOrigin}/`,
    privacyPolicy: `${expectedOrigin}/privacy-policy.html`,
    termsOfService: `${expectedOrigin}/terms-of-service.html`,
    communityRules: `${expectedOrigin}/community-rules.html`,
  };

  for (const expectedUrl of Object.values(expectedPublicMappings)) {
    assert.ok(source.includes(expectedUrl), `README must map the public URL ${expectedUrl}`);
  }

  const appConfig = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'app.json'), 'utf8'),
  );
  assert.match(source, /app\.json[\s\S]*expo\.extra\.urls/);
  assert.ok(source.includes(appConfig.expo.extra.urls.privacyPolicy));
  assert.ok(source.includes(appConfig.expo.extra.urls.termsOfService));
  assert.match(source, /eski veya geçici\s+hedeftir/i);
  assert.match(source, /Cloudflare Pages/i);
  assert.match(source, /Custom domains/i);
  assert.match(source, /ayrı (?:bir )?repo/i);
  assert.match(source, /klasörünün \*\*içeriğini\*\*[\s\S]*yayın kökü/i);
  assert.match(source, /gerçek subdomain[\s\S]*belli olduktan sonra/i);
  assert.match(source, /zorunlu yayın kapısı/i);
  assert.match(source, /dört URL[\s\S]*HTTPS[\s\S]*200/i);

  for (const checklistItem of [
    /veri sorumlusu/i,
    /\*\*provider\*\*/i,
    /\*\*transfer\*\*/i,
    /\*\*legal review\*\*/i,
  ]) {
    assert.match(source, checklistItem);
  }

  const insecureUrls = source.match(/http:\/\/[^\s)`]+/gi) ?? [];
  assert.deepEqual(insecureUrls, [
    'http://localhost:8080/index.html',
    'http://localhost:8080/privacy-policy.html',
    'http://localhost:8080/terms-of-service.html',
    'http://localhost:8080/community-rules.html',
  ]);
});

test('privacy policy discloses EKYS Akademi personal-data practices', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'privacy-policy.html'), 'utf8');
  const requiredSections = [
    'Veri Sorumlusu',
    'İşlenen Kişisel Veriler',
    'İşleme Amaçları',
    'Toplama Yöntemi ve Hukuki Sebepler',
    'Aktarım ve Hizmet Sağlayıcılar',
    'Saklama ve Silme',
    'KVKK Kapsamındaki Haklarınız',
    'Başvuru Yöntemi',
    'Çocuklar ve Reşit Olmayanlar',
    'Politika Değişiklikleri',
  ];

  for (const heading of requiredSections) {
    assert.match(source, new RegExp(`<h2\\b[^>]*>\\s*${heading}\\s*</h2>`, 'u'));
  }

  for (const disclosure of [
    'Supabase',
    'RevenueCat',
    'Sentry',
    'Apple',
    'Google',
    'KVKK’nın 11. maddesi',
    'hesabı sil',
    'mailto:destek@torturer33.com',
  ]) {
    assert.ok(source.includes(disclosure), `privacy policy must disclose ${disclosure}`);
  }
});

test('privacy policy accurately details RevenueCat and Sentry processing', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'privacy-policy.html'), 'utf8');

  for (const disclosure of [
    'Supabase kullanıcı UUID’si',
    'RevenueCat App User ID',
    'müşteri tanımlayıcısı',
    'satın alma veya makbuz belirteci',
    'ürün tanımlayıcısı',
    'satın alma ve geri yükleme durumu',
    'satın alma, geri yükleme ve olay tarihleri',
    'ortam ve olay üst verileri',
    'Premium yetki durumu',
    'ödeme kimlik bilgilerini Apple veya Google',
    'kimlik doğrulama türü',
    'Premium durumu etiketi',
    'işlem kırıntıları',
    'sürüm ve ortam bilgileri',
    'örneklenmiş performans izleri',
  ]) {
    assert.ok(source.includes(disclosure), `privacy policy must disclose ${disclosure}`);
  }

  assert.equal(
    source.includes('satın alma işleminin kendisi yerine'),
    false,
    'privacy policy must not understate RevenueCat transaction processing',
  );
});

test('privacy policy distinguishes questions from formal KVKK applications', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'privacy-policy.html'), 'utf8');

  for (const disclosure of [
    'genel gizlilik soruları',
    'resmî KVKK başvurusu',
    'daha önce bildirdiğiniz ve EKYS sistemlerinde kayıtlı bulunan e-posta adresinizden',
    'ad ve soyad',
    'başvuru yazılı ise imza',
    'T.C. kimlik numarası',
    'uyruk, pasaport numarası veya varsa kimlik numarası',
    'tebligata esas yerleşim yeri veya iş yeri adresi',
    'varsa bildirime esas e-posta adresi, telefon ve faks numarası',
    'talep konusu',
    'en kısa sürede ve en geç 30 gün içinde',
    'Kurulca belirlenen tarifedeki ücret',
  ]) {
    assert.ok(source.includes(disclosure), `privacy policy must disclose ${disclosure}`);
  }
});

test('terms of service describes the EKYS Akademi educational service and lifetime purchase fairly', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'terms-of-service.html'), 'utf8');
  const requiredSections = [
    'Eğitim Amacı',
    'Hesap Güvenliği',
    'Kabul Edilebilir Kullanım',
    'Fikri Mülkiyet',
    'Ömür Boyu Premium',
    'Geri Yükleme ve İade',
    'Hizmetin Kullanılabilirliği',
    'Tüketici Hakları ve Başvuru Mercileri',
    'Uygulanacak Hukuk',
    'İletişim',
  ];

  for (const heading of requiredSections) {
    assert.match(source, new RegExp(`<h2\\b[^>]*>\\s*${heading}\\s*</h2>`, 'u'));
  }

  for (const disclosure of [
    'EKYS',
    'sınav sonucunu garanti etmez',
    'hesap bilgilerinizi',
    'izinsiz',
    'Ömür Boyu Premium',
    'satın alma doğrulandıktan sonra',
    'mağaza hesabı',
    'kesintisiz',
    'emredici tüketici mevzuatından doğan haklarınızı',
    'Türkiye Cumhuriyeti hukukuna',
    'mailto:destek@torturer33.com',
  ]) {
    assert.ok(source.includes(disclosure), `terms of service must disclose ${disclosure}`);
  }
});

test('terms of service preserves lifetime Premium safeguards when the service permanently closes', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'terms-of-service.html'), 'utf8');

  for (const disclosure of [
    'kalıcı olarak sonlandırılabilir',
    'makul ölçüde mümkün olduğunda',
    'önceden bildirim',
    'emredici tüketici mevzuatından doğan iade ve talep haklarınız',
    'keyfi olarak geri çekmeyiz',
  ]) {
    assert.ok(source.includes(disclosure), `terms of service must disclose ${disclosure}`);
  }
});

test('terms cover acceptance, communications, notices, and mandatory-law safeguards', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'terms-of-service.html'), 'utf8');
  const requiredSections = [
    'Kabul, Uygunluk ve Uygulama Kuralları',
    'Destek ve Geri Bildirim',
    'Hizmet ve Koşul Değişiklikleri',
    'Garanti ve Sorumluluk Sınırları',
    'Tüketici Hakları ve Başvuru Mercileri',
  ];

  for (const heading of requiredSections) {
    assert.match(source, new RegExp(`<h2\\b[^>]*>\\s*${heading}\\s*</h2>`, 'u'));
  }

  for (const disclosure of [
    'Uygulama Kuralları bu koşulların parçasıdır',
    'yasal işlem ehliyeti',
    'veli veya vasi',
    'destek ve geri bildirim',
    'önemli değişiklikleri',
    'makul bir yöntemle bildiririz',
    'emredici mevzuatın izin verdiği ölçüde',
    'öngörülebilir doğrudan zararla orantılı',
    'Tüketici Hakem Heyeti',
    'Tüketici Mahkemesi',
  ]) {
    assert.ok(source.includes(disclosure), `terms of service must disclose ${disclosure}`);
  }
});

test('application rules protect accounts, learning content, and fair enforcement', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'community-rules.html'), 'utf8');
  const requiredSections = [
    'Hesap Bütünlüğü',
    'Korunan Eğitim İçeriği',
    'Yasak Otomasyon ve Müdahaleler',
    'Sistem Kötüye Kullanımı',
    'Saygılı Destek ve Geri Bildirim',
    'Üçüncü Kişilere Ait Kişisel Veriler',
    'Orantılı Uygulama',
    'İnceleme ve İletişim',
  ];

  for (const heading of requiredSections) {
    assert.match(source, new RegExp(`<h2\\b[^>]*>\\s*${heading}\\s*</h2>`, 'u'));
  }

  for (const disclosure of [
    'hesap paylaşımı',
    'eğitim içeriği',
    'otomasyon',
    'veri kazıma',
    'tersine mühendislik',
    'sistemin çalışmasını engellemek',
    'saygılı',
    'üçüncü kişilere ait kişisel verileri',
    'orantılı',
    'inceleme talebinizi',
    'mailto:destek@torturer33.com',
  ]) {
    assert.ok(source.includes(disclosure), `application rules must disclose ${disclosure}`);
  }
});

test('index cards explain the purpose of every legal document', () => {
  const source = fs.readFileSync(path.join(siteRoot, 'index.html'), 'utf8');

  for (const document of legalDocuments) {
    const card = source.match(
      new RegExp(
        `<li>\\s*<a\\b[^>]*href=["']${document}["'][^>]*>[^<]+</a>\\s*<p>([^<]+)</p>\\s*</li>`,
        'i',
      ),
    );
    assert.ok(card, `index must describe ${document}`);
    assert.match(card[1].trim(), /[.!?]$/u, `${document} description must be a sentence`);
  }
});

test('legal-site PNG assets are right-sized local derivatives', () => {
  const logo = fs.readFileSync(path.join(siteRoot, 'assets', 'ekys-logo.png'));
  const favicon = fs.readFileSync(path.join(siteRoot, 'assets', 'favicon.png'));

  assert.ok(logo.length < 256 * 1024, 'logo should be below 256 KiB');
  assert.ok(favicon.length < 64 * 1024, 'favicon should be below 64 KiB');
  assert.deepEqual(pngDimensions(logo), { width: 256, height: 256 });
  assert.deepEqual(pngDimensions(favicon), { width: 64, height: 64 });
  assert.notDeepEqual(logo, favicon, 'logo and favicon should be distinct derivatives');
});
