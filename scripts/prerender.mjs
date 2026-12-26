// Runs after `vite build`: writes the rendered page into dist/index.html, plus robots and sitemap.
import { readFile, rm, writeFile } from "node:fs/promises";
import { render } from "../dist-ssr/prerender.js";

const html = await readFile("dist/index.html", "utf8");
const marker = '<div id="root"></div>';
if (!html.includes(marker)) throw new Error(`dist/index.html has no ${marker}`);
await writeFile("dist/index.html", html.replace(marker, () => `<div id="root">${render()}</div>`));

const url = html.match(/rel="canonical" href="([^"]+)"/)[1];
await writeFile("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${url}sitemap.xml\n`);
await writeFile(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc></url></urlset>\n`,
);
await rm("dist-ssr", { recursive: true });
