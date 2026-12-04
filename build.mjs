// Gera o site estático em publicar/ a partir de src/ + config.json.
// Uso: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';

const root = dirname(new URL(import.meta.url).pathname);
const cfg = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
const src = join(root, 'src');
const out = join(root, 'publicar');

const partial = (name) => readFileSync(join(src, 'partials', name + '.html'), 'utf8');

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === 'partials' ? [] : walk(p);
    return f.endsWith('.html') ? [p] : [];
  });
}

const fill = (txt, vars) =>
  txt.replace(/\{\{\s*([A-Z_]+)\s*\}\}/g, (m, k) => (k in vars ? vars[k] : m));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });

const base = cfg.DOMINIO.replace(/\/$/, '');
const pages = [];
const hoje = new Date().toISOString().slice(0, 10);

for (const file of walk(src)) {
  let html = readFileSync(file, 'utf8');
  const metaMatch = html.match(/<!--meta\s*([\s\S]*?)-->/);
  const meta = metaMatch ? JSON.parse(metaMatch[1]) : {};
  html = html.replace(/<!--meta[\s\S]*?-->\s*/, '');
  const rel = relative(src, file);
  const path = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
  const depth = rel.split('/').length - 1;
  const vars = {
    ...cfg,
    TITLE: fill(meta.title || '', cfg),
    DESCRIPTION: fill(meta.description || '', cfg),
    CANONICAL: base + path,
    ROOT: depth ? '../'.repeat(depth) : './',
    ANO: String(new Date().getFullYear()),
    WHATS_LINK: `https://wa.me/${cfg.WHATSAPP}?text=${encodeURIComponent('Olá, vim pelo site e gostaria de falar sobre o meu caso.')}`,
    TEL_LINK: 'tel:+55' + cfg.TELEFONE.replace(/\D/g, ''),
    TEL2_LINK: 'tel:+55' + (cfg.TELEFONE_2 || '').replace(/\D/g, ''),
  };
  // partials podem conter outros tokens; resolve duas vezes
  for (let i = 0; i < 2; i++) html = html.replace(/\{\{>\s*([a-z-]+)\s*\}\}/g, (_, n) => partial(n));
  html = fill(html, vars);
  html = html.replace(/(href|src)="\.\/\.\.\//g, '$1="../');
  const dest = join(out, rel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, html);
  pages.push({ loc: base + path, prio: meta.priority || '0.8' });
}

writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `  <url><loc>${p.loc}</loc><lastmod>${hoje}</lastmod><priority>${p.prio}</priority></url>`).join('\n') +
    `\n</urlset>\n`
);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);

const pend = JSON.stringify(cfg).match(/\[[^\]"]+\]/g) || [];
console.log(`OK: ${pages.length} páginas em publicar/`);
if (pend.length) console.log('Ainda com marcador no config.json:', [...new Set(pend)].join(', '));
