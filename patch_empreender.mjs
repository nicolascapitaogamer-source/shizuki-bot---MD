import fs from 'fs';
import { execSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const conta = (s, a) => s.split(a).length - 1;
let idx = ler('index.js'), menu = ler('sistemas/menu_shizuki.js');
if (!idx || !menu || !fs.existsSync('sistemas/empreender.js')) { console.log('ERRO: arquivo base ausente. Nada gravado.'); process.exit(1); }
const falt = [];
if (idx.includes('tratarEmpreender')) falt.push('patch ja aplicado');
const impC = "import { tratarCursos } from './sistemas/cursos.js';";
if (conta(idx, impC) !== 1) falt.push('import cursos');
const reH = /^(\s*)if \(isGroup && await tratarCursos\(sock, msg, from, sender, text, stanzaId, \{ shizukiUser, salvarShizuki \}\)\) continue;$/m;
if (!reH.test(idx)) falt.push('handler tratarCursos');
const ancV = "'curso', 'metas', 'bonus', 'aumento', ";
if (conta(idx, ancV) !== 1) falt.push('ancora comandosValidos');
const M1 = '`┃ 🏢 *!empresa*`,';
if (conta(menu, M1) !== 1) falt.push('menu ancora !empresa');
if (fs.existsSync('comandos/membros/empreender.js')) falt.push('empreender.js ja existe');
if (falt.length) { console.log('ERRO: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }
fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['index.js', 'sistemas/menu_shizuki.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_emp');
fs.writeFileSync('comandos/membros/empreender.js', [
  "import { empreenderCmd } from '../../sistemas/empreender.js';",
  'export default {', '  nomes: ["empreender"],', '  async executar(__x) {',
  '    const X = Object.assign({}, __x.utils, __x);',
  "    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }",
  '    await empreenderCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki });',
  '  }', '};', ''].join('\n'));
idx = idx.replace(impC, () => impC + "\nimport { tratarEmpreender } from './sistemas/empreender.js';");
idx = idx.replace(reH, (m, sp) => m + '\n' + sp + "if (isGroup && await tratarEmpreender(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
idx = idx.replace(ancV, () => "'empreender', " + ancV);
fs.writeFileSync('index.js', idx);
menu = menu.replace(M1, () => '`┃ 🚀 *!empreender*`,\n      ' + M1);
fs.writeFileSync('sistemas/menu_shizuki.js', menu);
try {
  for (const f of [...BK, 'comandos/membros/empreender.js']) execSync('node --check ' + f, { stdio: 'pipe' });
  execSync('node -e "const b=\'file://\'+process.cwd()+\'/\';for(const x of [\'sistemas/empreender.js\',\'sistemas/menu_shizuki.js\',\'comandos/membros/empreender.js\'])await import(new URL(x,b).href);console.log(\'ok\')" --input-type=module', { stdio: 'pipe' });
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_emp', f);
  fs.rmSync('comandos/membros/empreender.js', { force: true });
  console.log('ERRO, restaurado:\n' + String(e.stderr || e.message).slice(0, 500)); process.exit(1);
}
console.log('OK: !empreender ligado e no menu da secao 3.');
