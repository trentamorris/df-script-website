import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_URL, loadOperations } from "./docs-utils.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, "../dist");
const TEMPLATE_PATH = path.join(DIST_DIR, "index.html");

function escapeHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function prerenderDocs() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    console.warn("dist/index.html not found, skipping docs prerender.");
    return;
  }

  const template = fs.readFileSync(TEMPLATE_PATH, "utf-8");
  const ops = loadOperations();
  let count = 0;

  for (const op of ops) {
    const canonicalUrl = `${BASE_URL}/docs/${op.qualified}`;
    const title = `${op.callExpression} - df-script API Reference`;
    const desc = (op.desc || `${op.callExpression} in df-script (${op.category}).`).slice(0, 160);

    let html = template
      .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
      .replace(
        /<link rel="canonical" href="[^"]*">/,
        `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`
      )
      .replace(
        /<meta name="description" content="[^"]*">/,
        `<meta name="description" content="${escapeHtml(desc)}">`
      )
      .replace(
        /<div id="root"[^>]*><\/div>/,
        `<div id="root"><main><h1>${escapeHtml(op.callExpression)}</h1><p>${escapeHtml(desc)}</p>${
          op.signature ? `<pre><code>${escapeHtml(op.signature)}</code></pre>` : ""
        }</main></div>`
      );

    const outDir = path.join(DIST_DIR, "docs", op.qualified);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "index.html"), html, "utf-8");
    count++;
  }

  console.log(`Prerendered ${count} static docs pages in ${path.join(DIST_DIR, "docs")}`);
}

prerenderDocs();
