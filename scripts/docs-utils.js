import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BASE_URL = "https://df-script.js.org";
export const DOCS_JSON_PATH = path.resolve(__dirname, "../public/docs.json");

function inferCategory(filePath = "") {
  if (filePath.startsWith("functions/")) return "Function";
  if (filePath.startsWith("dataframe/")) return "DataFrame";
  if (filePath.startsWith("datatypes/")) return "DataType";
  if (filePath.startsWith("exceptions/")) return "Exception";
  return "ColumnExpression";
}

export function getQualifiedPath(op) {
  const expr = op.callExpression || op.name || "";
  const cleanSymbol = expr.replace(/^\./, "").replace(/\(\)$/, "");

  if (op.category === "DataFrame" || op.category === "Function") {
    return cleanSymbol;
  }
  if (op.category === "ColumnExpression") {
    if (/^\w/.test(expr)) {
      return cleanSymbol;
    }
    return `col.${cleanSymbol}`;
  }
  return cleanSymbol;
}

export function loadOperations() {
  if (!fs.existsSync(DOCS_JSON_PATH)) return [];
  const rawDocs = JSON.parse(fs.readFileSync(DOCS_JSON_PATH, "utf-8"));
  const ops = [];
  const seen = new Set();

  const addSymbols = (symbolsObj) => {
    if (!symbolsObj || typeof symbolsObj !== "object") return;
    for (const [symbolName, info] of Object.entries(symbolsObj)) {
      if (!info || typeof info !== "object") continue;
      if (info.visibility && info.visibility !== "public") continue;
      const callExpression = info.callExpression || info.name || symbolName;
      const filePath = info.filePath || "";
      const category = info.category || inferCategory(filePath);
      const op = {
        callExpression,
        name: callExpression,
        category,
        desc: info.desc || info.description || "",
        signature: info.signature || "",
      };
      const qualified = getQualifiedPath(op);
      if (!qualified || seen.has(qualified)) continue;
      seen.add(qualified);
      ops.push({ ...op, qualified });
    }
  };

  if (rawDocs.columnExpressions) {
    for (const mixinGroup of Object.values(rawDocs.columnExpressions)) {
      addSymbols(mixinGroup);
    }
  }
  if (rawDocs.dataframe) addSymbols(rawDocs.dataframe);
  if (rawDocs.datatypes) addSymbols(rawDocs.datatypes);
  if (rawDocs.exceptions) addSymbols(rawDocs.exceptions);
  if (rawDocs.functions) addSymbols(rawDocs.functions);

  return ops;
}
