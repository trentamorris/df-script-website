import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_URL, loadOperations } from "./docs-utils.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SITEMAP_PATH = path.resolve(__dirname, "../public/sitemap.xml");

function generateSitemap() {
  const staticRoutes = [
    { loc: "/", priority: "1.0", changefreq: "weekly" },
    { loc: "/about", priority: "0.8", changefreq: "monthly" },
    { loc: "/notebook", priority: "0.8", changefreq: "weekly" },
    { loc: "/llm", priority: "0.8", changefreq: "monthly" },
    { loc: "/support", priority: "0.5", changefreq: "monthly" },
    { loc: "/llms.txt", priority: "0.9", changefreq: "weekly" },
    { loc: "/llms-full.txt", priority: "0.9", changefreq: "weekly" },
    { loc: "/docs.json", priority: "0.8", changefreq: "weekly" },
  ];

  const ops = loadOperations();
  const opRoutes = ops.map((op) => ({
    loc: `/docs/${op.qualified}`,
    priority: "0.7",
    changefreq: "weekly",
  }));

  const allRoutes = [...staticRoutes, ...opRoutes];
  const lastmod = new Date().toISOString().split("T")[0];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes
  .map(
    (r) => `  <url>
    <loc>${BASE_URL}${r.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  fs.writeFileSync(SITEMAP_PATH, xml.trim() + "\n", "utf-8");
  console.log(`Generated sitemap.xml with ${allRoutes.length} URLs (${opRoutes.length} docs) at ${SITEMAP_PATH}`);
}

generateSitemap();
