import fs from 'fs';
import { execSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const falt = [];
let idx = ler('index.js'), menu = ler('sistemas/menu_shizuki.js');
if (!idx || !menu || !fs.existsSync('sistemas/vida2.js')) { console.log('ERRO: arquivo base ausente. Nada gravado.'); process.exit(1); }
try { execSync('node --check sistemas/vida2.js', { stdio: 'pipe' }); } catch (e) { console.log('ERRO: vida2.js com erro de sintaxe. Nada gravado.'); process.exit(1); }

if (idx.includes('tratarVida2')) falt.push('index.js ja tem tratarVida2 (patch ja aplicado?)');
const impA = "import { tratarEventos } from './sistemas/eventos.js';";
if (!idx.includes(impA)) falt.push('import do eventos');
const reH = /^(\s*)if \(isGroup && await tratarEventos\(sock, msg, from, sender, text, stanzaId, \{ carregarJSON, salvarJSON \}\)\) continue;$/m;
if (!reH.test(idx)) falt.push('handler tratarEventos');
const ancV = "'eventos', 'vernoticias', 'noticias', 'shizukinews',";
if (!idx.includes(ancV)) falt.push('ancora comandosValidos');
const ini = menu.indexOf("'1': secao(");
const ab = ini < 0 ? -1 : menu.indexOf('[', ini);
const fim = ini < 0 ? -1 : menu.indexOf('].map(', ini);
if (ini < 0 || ab < 0 || fim < 0 || fim < ab) falt.push('secao 1 do menu');
for (const f of ['comandos/jogos/balada.js', 'comandos/membros/aniversario.js']) if (!fs.existsSync(f)) falt.push(f);
for (const n of ['cofre', 'faxina', 'festaemcasa', 'visitar']) if (fs.existsSync('comandos/jogos/' + n + '.js')) falt.push(n + '.js ja existe');
if (falt.length) { console.log('ERRO: falta/conflito: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

// backup
fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['index.js', 'sistemas/menu_shizuki.js', 'comandos/jogos/balada.js', 'comandos/membros/aniversario.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_v2');

// comandos
const cmd = (nomes, tipo) => [
  "import { vida2Cmd } from '../../sistemas/vida2.js';",
  'export default {',
  '  nomes: ' + JSON.stringify(nomes) + ',',
  '  async executar(__x) {',
  '    const X = Object.assign({}, __x.utils, __x);',
  "    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }",
  "    await vida2Cmd('" + tipo + "', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki, args: X.args || [] });",
  '  }',
  '};', ''
].join('\n');
const novos = {
  'comandos/jogos/cofre.js': cmd(['cofre'], 'cofre'),
  'comandos/jogos/faxina.js': cmd(['faxina'], 'faxina'),
  'comandos/jogos/festaemcasa.js': cmd(['festaemcasa', 'festacasa'], 'festa'),
  'comandos/jogos/visitar.js': cmd(['visitar'], 'visitar'),
  'comandos/jogos/balada.js': cmd(['balada'], 'balada'),
  'comandos/membros/aniversario.js': cmd(['aniversario', 'meuaniversario'], 'niver')
};
for (const [f, c] of Object.entries(novos)) fs.writeFileSync(f, c);

// index.js
idx = idx.replace(impA, impA + "\nimport { tratarVida2 } from './sistemas/vida2.js';");
idx = idx.replace(reH, (m, sp) => m + '\n' + sp + "if (isGroup && await tratarVida2(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
idx = idx.replace(ancV, "'cofre', 'faxina', 'festaemcasa', 'festacasa', 'visitar', " + ancV);
fs.writeFileSync('index.js', idx);

// menu
const L = [
  '👤 *!perfil*', '🌆 *!shizukicity*', '🏡 *!casas*', '🔑 *!minhacasa*', '🚪 *!visitar*',
  '🎊 *!festaemcasa*', '🧹 *!faxina*', '🔐 *!cofre*', '😴 *!dormir*', '🎉 *!balada*',
  '🎂 *!aniversario*', '🎊 *!eventos*'
].map(x => '      `┃ ' + x + '`').join(',\n');
fs.writeFileSync('sistemas/menu_shizuki.js', menu.slice(0, ab + 1) + '\n' + L + '\n    ' + menu.slice(fim));

// checagem
try {
  for (const f of ['index.js', 'sistemas/menu_shizuki.js', ...Object.keys(novos)]) execSync('node --check ' + f, { stdio: 'pipe' });
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_v2', f);
  for (const f of ['cofre', 'faxina', 'festaemcasa', 'visitar']) fs.rmSync('comandos/jogos/' + f + '.js', { force: true });
  console.log('ERRO de sintaxe, tudo restaurado:\n' + String(e.stderr || e.message).slice(0, 500));
  process.exit(1);
}
console.log('OK: vida2 ligado (6 comandos, handler, comandosValidos, menu).');
