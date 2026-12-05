import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_SITE_URL = "https://mrosram.github.io/Isfahan-Project/";

const PAGES = [
  { template: "src/index.html", entryPoint: "src/app/main.js", output: "index.html" },
  { template: "src/admin-panel.html", entryPoint: "src/features/admin/panel.js", output: "admin-panel.html" },
  { template: "src/chop.html", entryPoint: "src/features/chop/game.js", output: "chop.html" },
];

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function normalizeSiteUrl(value) {
  if (!value) return "";
  return value.endsWith("/") ? value : `${value}/`;
}

function collectStaticChunks(metafile, entryOutput, seen = new Set()) {
  const meta = metafile.outputs[entryOutput];
  if (!meta) return [];
  for (const imp of meta.imports || []) {
    if (imp.kind !== "import-statement" || imp.external || seen.has(imp.path)) continue;
    seen.add(imp.path);
    collectStaticChunks(metafile, imp.path, seen);
  }
  return [...seen].map((file) => path.basename(file));
}

function renderPage(template, jsFile, cssFile, staticChunks, { siteUrl, dev }) {
  let html = fs.readFileSync(path.join(ROOT, template), "utf8");
  const preloadTags = staticChunks
    .map((file) => `<link rel="modulepreload" href="./${file}">`)
    .join("");
  const cssTag = (cssFile ? `<link rel="stylesheet" href="./${cssFile}">` : "") + preloadTags;
  const reloadTag = dev
    ? `<script>new EventSource("__reload").addEventListener("message",()=>location.reload())</script>`
    : "";
  const jsTag = `<script type="module" src="./${jsFile}"></script>${reloadTag}`;
  html = html
    .replace("<!--@CSS@-->", cssTag)
    .replace("<!--@JS@-->", jsTag)
    .replaceAll("__SITE_URL__", siteUrl);
  if (/127\.0\.0\.1|localhost/.test(html)) {
    throw new Error(`Browser-facing page ${template} must not reference localhost`);
  }
  if (html.includes("<!--@")) throw new Error(`Unresolved build placeholder in ${template}`);
  return html;
}

function writeMetadata(outDir, siteUrl) {
  const manifest = {
    name: "اصفهان — شهر قابل بازی",
    short_name: "اصفهان",
    description: "کشف شهر اصفهان، مأموریت، نبرد، ساخت پایگاه و منوی دیجیتال کسب‌وکارهای محلی",
    lang: "fa",
    dir: "rtl",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: "#edf1f6",
    theme_color: "#0e9c93",
    icons: [
      { src: "assets/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "assets/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
  fs.writeFileSync(path.join(outDir, "manifest.webmanifest"), JSON.stringify(manifest, null, 2) + "\n");
  if (siteUrl) {
    fs.writeFileSync(
      path.join(outDir, "robots.txt"),
      `User-agent: *\nAllow: /\nDisallow: /admin-panel.html\nDisallow: /chop.html\n\nSitemap: ${siteUrl}sitemap.xml\n`,
    );
    fs.writeFileSync(
      path.join(outDir, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}</loc></url>\n</urlset>\n`,
    );
  }
}

export async function buildSite({ prod = true, outDir: requestedOutDir, siteUrl: requestedSiteUrl, quiet = false } = {}) {
  const outDir = path.resolve(ROOT, requestedOutDir || (prod ? "dist" : ".dev"));
  const topSegment = path.relative(ROOT, outDir).split(path.sep)[0];
  const protectedDirs = new Set(["src", "assets", "scripts", "tests", ".git", ".github", "node_modules"]);
  if (outDir === ROOT || !outDir.startsWith(ROOT + path.sep) || protectedDirs.has(topSegment)) {
    throw new Error(`Refusing to clean unsafe output directory: ${outDir}`);
  }
  const siteUrl = normalizeSiteUrl(
    requestedSiteUrl ?? (prod ? process.env.SITE_URL || DEFAULT_SITE_URL : ""),
  );

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const result = await esbuild.build({
    entryPoints: {
      app: path.join(ROOT, "src/app/main.js"),
      admin: path.join(ROOT, "src/features/admin/panel.js"),
      chop: path.join(ROOT, "src/features/chop/game.js"),
    },
    bundle: true,
    format: "esm",
    splitting: true,
    outdir: outDir,
    entryNames: "[name]-[hash]",
    chunkNames: "[name]-[hash]",
    target: ["es2020", "chrome90", "firefox90", "safari15"],
    minify: prod,
    sourcemap: prod ? false : "linked",
    legalComments: "none",
    // Static art/font URLs are relative to the published page (works on /<repo>/ on GitHub Pages).
    external: ["assets/*", "./assets/*"],
    metafile: true,
    logLevel: "warning",
  });

  const byEntry = new Map();
  for (const [outputFile, meta] of Object.entries(result.metafile.outputs)) {
    if (meta.entryPoint) byEntry.set(path.normalize(meta.entryPoint), { outputFile, ...meta });
  }

  for (const page of PAGES) {
    const meta = byEntry.get(path.normalize(page.entryPoint));
    if (!meta) throw new Error(`Missing bundle for ${page.entryPoint}`);
    const html = renderPage(
      page.template,
      path.basename(meta.outputFile),
      meta.cssBundle ? path.basename(meta.cssBundle) : null,
      collectStaticChunks(result.metafile, meta.outputFile),
      { siteUrl, dev: !prod },
    );
    fs.writeFileSync(path.join(outDir, page.output), html);
  }

  copyDir(path.join(ROOT, "assets"), path.join(outDir, "assets"));
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
  writeMetadata(outDir, siteUrl);

  if (prod && !quiet) {
    const rows = Object.keys(result.metafile.outputs)
      .filter((file) => /\.(js|css)$/.test(file))
      .sort()
      .map((file) => {
        const buf = fs.readFileSync(path.resolve(ROOT, file));
        return { file, raw: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length };
      });
    for (const page of PAGES) {
      const buf = fs.readFileSync(path.join(outDir, page.output));
      rows.push({ file: page.output, raw: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length });
    }
    console.table(rows.map((r) => ({ file: r.file, "raw KiB": (r.raw / 1024).toFixed(1), "gzip KiB": (r.gzip / 1024).toFixed(1) })));
  }

  return { outDir, siteUrl, metafile: result.metafile };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildSite({ prod: !process.argv.includes("--dev") }).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
