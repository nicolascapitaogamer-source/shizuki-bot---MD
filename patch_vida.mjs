import fs from 'fs';
let src = fs.readFileSync('index.js', 'utf8');
const A1 = "import { tratarCarreira } from './sistemas/carreira.js';";
const A2 = "if (isGroup && await tratarCarreira(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki, SHIZUKI_DATA })) continue;";
const n = (s, a) => s.split(a).length - 1;
if (src.includes('tratarVida')) { console.log('ja aplicado, nada feito'); process.exit(0); }
if (n(src, A1) !== 1 || n(src, A2) !== 1) { console.log('ERRO: ancora nao unica (' + n(src, A1) + '/' + n(src, A2) + '), nada gravado'); process.exit(1); }
const alvos = { 'comandos/jogos/casas.js': ['casas', 'lojacasa'], 'comandos/jogos/comprarcasa.js': ['comprarcasa'], 'comandos/jogos/alugarcasa.js': ['alugarcasa'], 'comandos/jogos/minhacasa.js': ['minhacasa'] };
for (const f of Object.keys(alvos)) if (!fs.existsSync(f)) { console.log('ERRO: falta ' + f); process.exit(1); }
fs.mkdirSync('bak_vida', { recursive: true });
for (const [f, nomes] of Object.entries(alvos)) {
  fs.copyFileSync(f, 'bak_vida/' + f.split('/').pop());
  const tipo = nomes[0];
  const c = "import { casasCmd } from '../../sistemas/vida.js';\nexport default {\n  nomes: " + JSON.stringify(nomes) + ",\n  async executar(__x) {\n    const X = Object.assign({}, __x.utils, __x);\n    await casasCmd('" + tipo + "', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki }, (X.args || []).join(' '));\n  }\n};\n";
  fs.writeFileSync(f, c);
}
src = src.replace(A1, () => A1 + "\nimport { tratarVida } from './sistemas/vida.js';");
src = src.replace(A2, () => A2 + "\n      if (isGroup && await tratarVida(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki, SHIZUKI_DATA })) continue;");
fs.writeFileSync('index.js', src);
console.log('OK: vida ligada');
