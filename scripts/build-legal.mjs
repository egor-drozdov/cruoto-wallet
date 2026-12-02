/**
 * Builds the legal documents in three extra formats from the single source in src/legal/*.json:
 *   docs/legal/<lang>/<id>.md          Markdown for GitHub
 *   public/legal/<lang>/<id>.html      Web pages (deployed with the site)
 *   public/legal/pdf/cruoto-legal.<lang>.pdf   One PDF per language (English, Russian)
 *
 * Publisher details come from environment variables so nothing personal is committed:
 *   LEGAL_PUBLISHER, LEGAL_CONTACT, LEGAL_COUNTRY (same names as VITE_LEGAL_* in the app).
 * Run: npm run legal
 */
import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'src/legal', f), 'utf-8'));
const bundles = { en: read('en.json'), ru: read('ru.json') };
const summary = read('summary.json');
const reviewed = process.env.LEGAL_REVIEWED === 'true';

const REPO = process.env.LEGAL_REPO_URL || 'https://github.com/egor-drozdov/cruoto-wallet';
const DEFAULTS = {
  en: { publisher: 'the Cruoto Wallet project maintainers', country: 'the country where the publisher resides' },
  ru: { publisher: 'разработчики проекта Cruoto Wallet', country: 'страны проживания издателя' },
};
let currentLang = 'en';
const fill = (t) =>
  t
    .replace(/\{\{publisher\}\}/g, process.env.LEGAL_PUBLISHER || DEFAULTS[currentLang].publisher)
    .replace(/\{\{contact\}\}/g, process.env.LEGAL_CONTACT || `${REPO}/issues`)
    .replace(/\{\{country\}\}/g, process.env.LEGAL_COUNTRY || DEFAULTS[currentLang].country);
const draft = true; // always show the short "not legal advice" note

const UI = {
  en: {
    home: 'Cruoto Wallet: legal documents',
    draft: 'Provided for transparency. This is not legal advice; for questions about your own situation ask a qualified professional.',
    version: 'Version',
    back: 'All documents',
  },
  ru: {
    home: 'Cruoto Wallet: правовые документы',
    draft: 'Опубликовано для прозрачности. Это не юридическая консультация; по своей ситуации обращайтесь к квалифицированному специалисту.',
    version: 'Версия',
    back: 'Все документы',
  },
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

const CSS = `
:root{color-scheme:light dark;--bg:#fff;--tx:#141416;--tx2:#575761;--ac:#4f6f00;--card:#f5f5f7;--warn:#7d5100}
@media (prefers-color-scheme:dark){:root{--bg:#0f1014;--tx:#f5f6f8;--tx2:#a5a8b8;--ac:#c8f03c;--card:#191b22;--warn:#f5b942}}
body{margin:0;background:var(--bg);color:var(--tx);font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
main{max-width:720px;margin:0 auto;padding:24px 20px 64px}
h1{font-size:28px;line-height:1.2}h2{font-size:18px;margin-top:28px}
p,li{color:var(--tx2)}a{color:var(--ac)}
.banner{background:var(--card);border-left:4px solid var(--warn);padding:12px 14px;border-radius:8px;color:var(--warn);font-size:14px}
.card{display:block;background:var(--card);border-radius:14px;padding:14px 16px;margin:10px 0;text-decoration:none;color:var(--tx)}
.card small{display:block;color:var(--tx2)}
nav a{font-size:14px}
`;
const page = (lang, title, body) =>
  `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${CSS}</style></head><body><main>${body}</main></body></html>`;

for (const lang of ['en', 'ru']) {
  currentLang = lang;
  const b = bundles[lang];
  const ui = UI[lang];
  const mdDir = path.join(root, 'docs/legal', lang);
  const webDir = path.join(root, 'public/legal', lang);

  const indexMd = [`# ${ui.home}`, '', draft ? `> ${ui.draft}` : '', '', `${ui.version}: ${b.version}`, ''];
  const indexHtml = [`<h1>${esc(ui.home)}</h1>`];
  if (draft) indexHtml.push(`<p class="banner">${esc(ui.draft)}</p>`);
  indexHtml.push(`<p>${ui.version}: ${b.version}</p>`);

  for (const d of b.docs) {
    const md = [`# ${d.title}`, '', draft ? `> ${ui.draft}` : '', '', `*${ui.version}: ${b.version}*`, '', fill(d.intro), ''];
    const html = [`<nav><a href="./index.html">${esc(ui.back)}</a></nav>`, `<h1>${esc(d.title)}</h1>`];
    if (draft) html.push(`<p class="banner">${esc(ui.draft)}</p>`);
    html.push(`<p>${esc(fill(d.intro))}</p>`, `<p><small>${ui.version}: ${b.version}</small></p>`);
    for (const s of d.sections) {
      md.push(`## ${s.h}`, '');
      html.push(`<h2>${esc(s.h)}</h2>`);
      for (const p of s.p) {
        md.push(fill(p), '');
        html.push(`<p>${esc(fill(p))}</p>`);
      }
      if (s.list) {
        for (const li of s.list) md.push(`- ${fill(li)}`);
        md.push('');
        html.push(`<ul>${s.list.map((li) => `<li>${esc(fill(li))}</li>`).join('')}</ul>`);
      }
    }
    write(path.join(mdDir, `${d.id}.md`), md.filter((x) => x !== undefined).join('\n'));
    write(path.join(webDir, `${d.id}.html`), page(lang, d.title, html.join('\n')));
    indexMd.push(`- [${d.title}](./${d.id}.md)`);
    indexHtml.push(`<a class="card" href="./${d.id}.html">${esc(d.title)}<small>${esc(fill(d.intro))}</small></a>`);
  }
  write(path.join(mdDir, 'README.md'), indexMd.join('\n') + '\n');
  write(path.join(webDir, 'index.html'), page(lang, ui.home, indexHtml.join('\n')));

  // PDF: one file per language with all documents
  buildPdf(path.join(root, 'public/legal/pdf', `cruoto-legal.${lang}.pdf`), ui.home, `${ui.version}: ${b.version}`, ui.draft, b.docs);
  if (lang === 'en') {
    // Guide for the bot's Help button: about the app and how to use it, then every legal document.
    const guide = read('guide.en.json');
    const docs = [{ id: 'guide', ...guide }, ...b.docs];
    for (const out of ['public/legal/pdf/cruoto-guide.en.pdf', 'bot/vps/guide.pdf']) {
      buildPdf(path.join(root, out), 'Cruoto Wallet: guide and policies', `${ui.version}: ${b.version}`, ui.draft, docs);
    }
  }
}

function buildPdf(pdfPath, title, versionLine, note, docs) {
  const regular = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf';
  const fallbackRegular = '/System/Library/Fonts/Supplemental/Arial.ttf';
  const bold = '/System/Library/Fonts/Supplemental/Arial Bold.ttf';
  const fReg = fs.existsSync(regular) ? regular : fs.existsSync(fallbackRegular) ? fallbackRegular : null;
  const fBold = fs.existsSync(bold) ? bold : fReg;
  const pdf = new PDFDocument({ margin: 56, size: 'A4', info: { Title: title } });
  fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
  pdf.pipe(fs.createWriteStream(pdfPath));
  const R = (size, color = '#333333') => pdf.font(fReg ?? 'Helvetica').fontSize(size).fillColor(color);
  const B = (size, color = '#111111') => pdf.font(fBold ?? 'Helvetica-Bold').fontSize(size).fillColor(color);
  B(24).text(title);
  R(10, '#666666').text(versionLine);
  if (draft) {
    pdf.moveDown(0.5);
    R(10, '#8a5a00').text(note);
  }
  pdf.moveDown(1.5);
  docs.forEach((d, i) => R(13, '#222222').text(`${i + 1}.  ${d.title}`));
  for (const d of docs) {
    pdf.addPage();
    B(20).text(d.title);
    pdf.moveDown(0.4);
    R(11).text(fill(d.intro));
    for (const s of d.sections) {
      pdf.moveDown(0.8);
      B(13).text(s.h);
      pdf.moveDown(0.2);
      for (const p of s.p ?? []) {
        R(10.5).text(fill(p), { align: 'left' });
        pdf.moveDown(0.4);
      }
      if (s.list) for (const li of s.list) R(10.5).text(`•  ${fill(li)}`, { indent: 8 });
    }
  }
  pdf.end();
}

// Short translated summaries for the other languages (Markdown + HTML only)
for (const [lang, s] of Object.entries(summary)) {
  const md = [`# ${s.title}`, '', `> ${s.note}`, '', ...s.items.map(([h, t]) => `- **${h}.** ${t}`), ''];
  write(path.join(root, 'docs/legal', lang, 'summary.md'), md.join('\n'));
  const html = [`<h1>${esc(s.title)}</h1>`, `<p class="banner">${esc(s.note)}</p>`, `<ul>${s.items.map(([h, t]) => `<li><strong>${esc(h)}.</strong> ${esc(t)}</li>`).join('')}</ul>`, `<p><a href="../en/index.html">English (binding)</a></p>`];
  write(path.join(root, 'public/legal', lang, 'index.html'), page(lang, s.title, html.join('\n')));
}

console.log('Legal documents built: docs/legal, public/legal');

