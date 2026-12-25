// Garde-fou electron-builder (afterPack) : fait échouer le build si l'appli empaquetée
// contient un secret ou une base de données. N'affiche jamais la valeur trouvée.
// Utilisable aussi à la main : node scripts/check-no-secrets.js <dossier win-unpacked>
const fs = require("fs");
const path = require("path");

const FORBIDDEN_FILES = [/(^|\/)\.env/, /\.db$/, /(^|\/)backend\//];
const SECRET_PATTERNS = {
  "URL PostgreSQL avec identifiants": /postgres(?:ql)?:\/\/[^\s"'`/:]+:[^\s"'`@]+@/,
  "mot de passe Neon (npg_)": /npg_[A-Za-z0-9]{8,}/,
  "jeton GitHub": /(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/,
};
const API_URL = "garage-rdv-api-frankfurt.onrender.com";

function listAsar(file) {
  const buf = fs.readFileSync(file);
  const header = JSON.parse(buf.subarray(16, 16 + buf.readUInt32LE(12)).toString("utf8"));
  const base = 8 + buf.readUInt32LE(4);
  const out = [];
  (function walk(node, p) {
    for (const [name, e] of Object.entries(node.files || {})) {
      const fp = p ? `${p}/${name}` : name;
      if (e.files) walk(e, fp);
      else if (!e.unpacked) out.push({ path: fp, read: () => buf.subarray(base + Number(e.offset), base + Number(e.offset) + e.size) });
    }
  })(header, "");
  return out;
}

function check(appOutDir) {
  const resources = path.join(appOutDir, "resources");
  const files = listAsar(path.join(resources, "app.asar"));
  for (const extra of fs.readdirSync(resources)) {
    if (/\.(db|env)$|^\.env/.test(extra)) files.push({ path: `resources/${extra}`, read: () => Buffer.alloc(0) });
  }

  const problems = [];
  for (const f of files) {
    if (FORBIDDEN_FILES.some((re) => re.test(f.path))) problems.push(`fichier interdit : ${f.path}`);
    const data = f.read();
    if (data.length > 5e6) continue;
    const text = data.toString("utf8");
    for (const [name, re] of Object.entries(SECRET_PATTERNS)) {
      if (re.test(text)) problems.push(`${name} dans ${f.path}`);
    }
  }

  const bundles = files.filter((f) => /^frontend\/dist\/assets\/.*\.js$/.test(f.path)).map((f) => f.read().toString("utf8"));
  if (!bundles.some((t) => t.includes(API_URL))) problems.push(`l'interface n'appelle pas ${API_URL}`);
  if (bundles.some((t) => t.includes("localhost:5000"))) problems.push("l'interface appelle encore localhost:5000");

  if (problems.length) {
    throw new Error("Build bloqué par check-no-secrets :\n - " + problems.join("\n - "));
  }
  console.log(`  • check-no-secrets : OK (${files.length} fichiers vérifiés, API = ${API_URL})`);
}

module.exports = async (context) => check(context.appOutDir);

if (require.main === module) check(process.argv[2]);
