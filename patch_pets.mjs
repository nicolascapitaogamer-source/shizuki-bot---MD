import fs from 'fs';
import { execSync, spawnSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const conta = (s, a) => s.split(a).length - 1;
const falt = [];
let idx = ler('index.js'), menu = ler('sistemas/menu_shizuki.js'), dor = ler('sistemas/dormir.js'), v2 = ler('sistemas/vida2.js');
if (!idx || !menu || !dor || !v2 || !fs.existsSync('sistemas/pets.js')) { console.log('ERRO: arquivo base ausente (precisa de sistemas/pets.js). Nada gravado.'); process.exit(1); }

const CHK = "const f=process.argv.slice(2);for(const x of f){const m=await import(new URL(x,'file://'+process.cwd()+'/').href);if(x.endsWith('sistemas/pets.js')){for(const n of ['petCmd','tratarPets','petSeg','depressaoAtiva'])if(typeof m[n]!=='function')throw new Error('falta export '+n);}}console.log('ok');";
fs.writeFileSync('chk_pets_tmp.mjs', CHK);
const carregar = lista => execSync('node chk_pets_tmp.mjs ' + lista.join(' '), { stdio: 'pipe' });
try { carregar(['sistemas/pets.js']); } catch (e) { fs.rmSync('chk_pets_tmp.mjs', { force: true }); console.log('ERRO: pets.js nao carrega: ' + String(e.stderr || e.message).slice(0, 400) + '\nNada gravado.'); process.exit(1); }

if (idx.includes('tratarPets')) falt.push('index.js ja tem tratarPets (patch ja aplicado?)');
const impV = "import { tratarVida2 } from './sistemas/vida2.js';";
if (!idx.includes(impV)) falt.push('import do vida2');
const reH = /^(\s*)if \(isGroup && await tratarVida2\(sock, msg, from, sender, text, stanzaId, \{ shizukiUser, salvarShizuki \}\)\) continue;$/m;
if (!reH.test(idx)) falt.push('handler tratarVida2');
const ancV = "'cofre', 'faxina',";
if (conta(idx, ancV) < 1) falt.push('ancora comandosValidos');
const dA1 = "import { resolverCasa, efeitosCasa as fx } from './vida.js';";
const dA2 = 'Math.round(fx(k).seg * 100)';
const dA3 = '- fx(k).seg) : 0.30;';
const dA4 = 'if (antes < 100) u.energia = Math.min(100, antes + ganho);';
for (const a of [dA1, dA2, dA3, dA4]) if (conta(dor, a) !== 1) falt.push('dormir.js ancora: ' + a);
const rePETE = /^const PETE = \{[^\n]*\};$/m;
if (!rePETE.test(v2)) falt.push('PETE do vida2.js');
const ini = menu.indexOf("'1': secao("), ab = ini < 0 ? -1 : menu.indexOf('[', ini), fim = ini < 0 ? -1 : menu.indexOf('].map(', ini);
if (ini < 0 || ab < 0 || fim < 0 || fim < ab) falt.push('secao 1 do menu');
const NOVOS = ['petshop', 'meupet', 'nomearpet', 'terapia'];
for (const n of [...NOVOS, 'lojapet', 'psicologo']) {
  const r = spawnSync('grep', ['-rl', '--exclude=pets.js', '-E', "['\"]" + n + "['\"]", 'comandos', 'sistemas', 'index.js'], { encoding: 'utf8' });
  if ((r.stdout || '').trim()) falt.push('nome ja usado: ' + n + ' em ' + r.stdout.trim().split('\n')[0]);
}
for (const n of NOVOS) if (fs.existsSync('comandos/jogos/' + n + '.js')) falt.push(n + '.js ja existe');
if (falt.length) { fs.rmSync('chk_pets_tmp.mjs', { force: true }); console.log('ERRO: falta/conflito: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['index.js', 'sistemas/menu_shizuki.js', 'sistemas/dormir.js', 'sistemas/vida2.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_pets');

const cmd = (nomes, tipo) => [
  "import { petCmd } from '../../sistemas/pets.js';",
  'export default {',
  '  nomes: ' + JSON.stringify(nomes) + ',',
  '  async executar(__x) {',
  '    const X = Object.assign({}, __x.utils, __x);',
  "    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }",
  "    await petCmd('" + tipo + "', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki, args: X.args || [] });",
  '  }',
  '};', ''
].join('\n');
const novos = {
  'comandos/jogos/petshop.js': cmd(['petshop', 'lojapet'], 'petshop'),
  'comandos/jogos/meupet.js': cmd(['meupet'], 'meupet'),
  'comandos/jogos/nomearpet.js': cmd(['nomearpet'], 'nomear'),
  'comandos/jogos/terapia.js': cmd(['terapia', 'psicologo'], 'terapia')
};
for (const [f, c] of Object.entries(novos)) fs.writeFileSync(f, c);

idx = idx.replace(impV, () => impV + "\nimport { tratarPets } from './sistemas/pets.js';");
idx = idx.replace(reH, (m, sp) => m + '\n' + sp + "if (isGroup && await tratarPets(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
idx = idx.replace(ancV, () => "'petshop', 'lojapet', 'meupet', 'nomearpet', 'terapia', 'psicologo', " + ancV);
fs.writeFileSync('index.js', idx);

dor = dor.replace(dA1, () => dA1 + "\nimport { petSeg, depressaoAtiva } from './pets.js';");
dor = dor.replace(dA2, () => 'Math.round((fx(k).seg + petSeg(u)) * 100)');
dor = dor.replace(dA3, () => '- fx(k).seg - petSeg(u)) : 0.30;');
dor = dor.replace(dA4, () => 'if (antes < 100) u.energia = Math.min(100, antes + (depressaoAtiva(u) && op < 3 ? Math.floor(ganho / 2) : ganho));');
fs.writeFileSync('sistemas/dormir.js', dor);

v2 = v2.replace(rePETE, () => "const PETE = { hamster: '🐹', coelho: '🐇', gato: '🐈', tartaruga: '🐢', cachorro: '🐕', furao: '🦡', papagaio: '🦜', cobra: '🐍', cavalo: '🐎', lobo: '🐺', tigre: '🐅', georgie: '🐒' };");
fs.writeFileSync('sistemas/vida2.js', v2);

const L = [
  '🏡 *Casa:*', '🏡 *!casas*', '🔑 *!minhacasa*', '🚪 *!visitar*', '🧹 *!faxina*', '🔐 *!cofre*', '🎊 *!festaemcasa*', null,
  '🐾 *Pets:*', '🏪 *!petshop*', '🐕 *!meupet*', '✏️ *!nomearpet*', '🧠 *!terapia*', null,
  '🌙 *Rotina:*', '😴 *!dormir*', '🎉 *!balada*', '🎂 *!aniversario*', '🎪 *!eventos*', null,
  '🌆 *Cidade:*', '👤 *!perfil*', '🌆 *!shizukicity*'
].map(x => x === null ? '      `┃`' : '      `┃ ' + x + '`').join(',\n');
fs.writeFileSync('sistemas/menu_shizuki.js', menu.slice(0, ab + 1) + '\n      `┃`,\n' + L + '\n    ' + menu.slice(fim));

try {
  for (const f of [...BK, ...Object.keys(novos)]) execSync('node --check ' + f, { stdio: 'pipe' });
  carregar(['sistemas/pets.js', 'sistemas/vida2.js', 'sistemas/dormir.js', 'sistemas/menu_shizuki.js', ...Object.keys(novos)]);
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_pets', f);
  for (const f of Object.keys(novos)) fs.rmSync(f, { force: true });
  fs.rmSync('chk_pets_tmp.mjs', { force: true });
  console.log('ERRO, tudo restaurado:\n' + String(e.stderr || e.message).slice(0, 600));
  process.exit(1);
}
fs.rmSync('chk_pets_tmp.mjs', { force: true });
console.log('OK: pets ligados (4 comandos, handler, dormir, visitar, menu). Modulos carregaram de verdade.');
