import fs from 'fs';
const n = (s, a) => s.split(a).length - 1;
let idx = fs.readFileSync('index.js', 'utf8');
let dor = fs.readFileSync('sistemas/dormir.js', 'utf8');
if (idx.includes('__bonusCasa')) { console.log('ja aplicado, nada feito'); process.exit(0); }

const re = /if \(u\.casa && u\.casa\.tipo\) \{\s*const bonusCasa = \{[^}]*\};\s*bonus \+= \(bonusCasa\[u\.casa\.tipo\] \|\| 0\) \/ 100;\s*\}/g;
const m = idx.match(re);
if (!m || m.length !== 1) { console.log('ERRO: bloco do bonus de casa achado ' + (m ? m.length : 0) + ' vezes, nada gravado'); process.exit(1); }

const T = [
  ["const casaOk = u => { const k = u.casa; if (!k) return null; if (!k.permanente && k.expira && Date.now() >= k.expira) return null; return k; };",
   "let __G = null;\nconst casaOk = u => { const r = resolverCasa(u, __G); return r ? r.k : null; };"],
  ["const ganho = [35, 70, 999][op - 1] + (op < 3 ? conf * 5 : 0);", "const ganho = [35, 70, 999][op - 1] + (op < 3 ? conf * 5 + fx(k).en : 0);"],
  ["if (r < 0.2) {", "if (r < 0.2 + fx(k).sonho) {"],
  ["else if (r < 0.35) {", "else if (r < 0.35 + fx(k).sonho) {"],
  ["const ch = k ? Math.max(0, 0.12 - 0.04 * conf) : 0.30;", "const ch = k ? Math.max(0, 0.12 - 0.04 * conf - fx(k).seg) : 0.30;"],
  ["const risco = k ? Math.max(0, 12 - 4 * conf) : 30;", "const risco = k ? Math.max(0, 12 - 4 * conf - Math.round(fx(k).seg * 100)) : 30;"],
  ["(35 + conf * 5)", "(35 + conf * 5 + fx(k).en)"],
  ["(70 + conf * 5)", "(70 + conf * 5 + fx(k).en)"],
  ["const u = C.shizukiUser(C.sender);", "const u = C.shizukiUser(C.sender); __G = C.shizukiUser;"],
  ["const u = deps.shizukiUser(sender);", "const u = deps.shizukiUser(sender); __G = deps.shizukiUser;"]
];
for (const [a] of T) if (n(dor, a) !== 1) { console.log('ERRO: ancora no dormir.js com ' + n(dor, a) + ' ocorrencias, nada gravado:\n' + a); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
fs.copyFileSync('index.js', 'bak_vida/index_etapa1.js');
fs.copyFileSync('sistemas/dormir.js', 'bak_vida/dormir_v1.js');
for (const [a, b] of T) dor = dor.replace(a, () => b);
dor = "import { resolverCasa, efeitosCasa as fx } from './vida.js';\n" + dor;
idx = idx.replace(re, () => "{ bonus += (globalThis.__bonusCasa ? globalThis.__bonusCasa(u, shizukiUser) : 0) / 100; }");
fs.writeFileSync('sistemas/dormir.js', dor);
fs.writeFileSync('index.js', idx);
console.log('OK: etapa 1 aplicada');
