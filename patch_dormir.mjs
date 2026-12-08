import fs from 'fs';
let src = fs.readFileSync('index.js', 'utf8');
const A1 = "import { tratarVida } from './sistemas/vida.js';";
const A2 = "if (isGroup && await tratarVida(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki, SHIZUKI_DATA })) continue;";
const n = (s, a) => s.split(a).length - 1;
if (src.includes('tratarDormir')) { console.log('ja aplicado, nada feito'); process.exit(0); }
if (n(src, A1) !== 1 || n(src, A2) !== 1) { console.log('ERRO: ancora nao unica (' + n(src, A1) + '/' + n(src, A2) + '), nada gravado. Aplicou o patch_vida antes?'); process.exit(1); }
const f = 'comandos/jogos/dormir.js';
if (!fs.existsSync(f)) { console.log('ERRO: falta ' + f); process.exit(1); }
fs.mkdirSync('bak_vida', { recursive: true });
fs.copyFileSync(f, 'bak_vida/dormir.js');
fs.writeFileSync(f, "import { dormirCmd } from '../../sistemas/dormir.js';\nexport default {\n  nomes: [\"dormir\"],\n  async executar(__x) {\n    const X = Object.assign({}, __x.utils, __x);\n    await dormirCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki });\n  }\n};\n");
src = src.replace(A1, () => A1 + "\nimport { tratarDormir } from './sistemas/dormir.js';");
src = src.replace(A2, () => A2 + "\n      if (isGroup && await tratarDormir(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
fs.writeFileSync('index.js', src);
console.log('OK: dormir ligado');
