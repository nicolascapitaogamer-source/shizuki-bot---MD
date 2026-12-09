import fs from 'fs';
import { execSync, spawnSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const conta = (s, a) => s.split(a).length - 1;
const falt = [];
let idx = ler('index.js'), exp = ler('sistemas/expediente.js'), tr = ler('comandos/jogos/trabalhar.js'), menu = ler('sistemas/menu_shizuki.js'), pets = ler('sistemas/pets.js');
if (!idx || !exp || !tr || !menu || !pets || !fs.existsSync('sistemas/trabalho3.js')) { console.log('ERRO: arquivo base ausente. Nada gravado.'); process.exit(1); }

const CHK = "const b='file://'+process.cwd()+'/';for(const x of process.argv.slice(2))await import(new URL(x,b).href);const t=await import(new URL('sistemas/trabalho3.js',b).href);for(const n of ['checarBurnout','cursoCmd','metasCmd','bonusCmd','aumentoCmd','tratarTrabalho3'])if(typeof t[n]!=='function')throw new Error('falta '+n);const p=await import(new URL('sistemas/pets.js',b).href);if(typeof p.petTrab!=='function')throw new Error('falta petTrab');console.log('ok');";
const carregar = l => execSync('node chk_t3_tmp.mjs ' + l.join(' '), { stdio: 'pipe' });
fs.writeFileSync('chk_t3_tmp.mjs', CHK.replace("if(typeof p.petTrab!=='function')throw new Error('falta petTrab');", ''));
try { execSync('node chk_t3_tmp.mjs sistemas/trabalho3.js', { stdio: 'pipe' }); } catch (e) { fs.rmSync('chk_t3_tmp.mjs', { force: true }); console.log('ERRO: trabalho3.js nao carrega: ' + String(e.stderr || e.message).slice(0, 400) + '\nNada gravado.'); process.exit(1); }
fs.writeFileSync('chk_t3_tmp.mjs', CHK);

if (exp.includes('petTrab')) falt.push('expediente.js ja tem petTrab (patch ja aplicado?)');
const X1 = "import { EV_TRAB } from './eventos_trabalho.js';";
const X2 = '* (__b0 >= 8 ? 0.5 : __b0 >= 5 ? 0.7 : 1);';
const X3 = "l.push('🏅 Reputação: *'";
const X4 = 'u.totalGanho = (u.totalGanho || 0) + pago;';
for (const [k, a] of Object.entries({ X1, X2, X3, X4 })) if (conta(exp, a) !== 1) falt.push('expediente.js ancora ' + k);
const T1 = "import { abrirExpediente } from '../../sistemas/expediente.js';";
const T2 = "if (!emprego) return resp('❌ Emprego inválido! Use *!fazerprova*.');";
for (const [k, a] of Object.entries({ T1, T2 })) if (conta(tr, a) !== 1) falt.push('trabalhar.js ancora ' + k);
const P1 = 'export const depressaoAtiva = u => !!(u && u.depressao && Date.now() < u.depressao.curaEm);';
if (conta(pets, P1) !== 1) falt.push('pets.js ancora depressaoAtiva');
const impI = "import { tratarIntelecto } from './sistemas/intelecto.js';";
if (idx.includes('tratarTrabalho3')) falt.push('index.js ja tem tratarTrabalho3');
if (conta(idx, impI) !== 1) falt.push('index.js import intelecto');
const reH = /^(\s*)if \(isGroup && await tratarIntelecto\(sock, msg, from, sender, text, stanzaId, \{ shizukiUser, salvarShizuki \}\)\) continue;$/m;
if (!reH.test(idx)) falt.push('index.js handler tratarIntelecto');
const ancV = "'intelecto', 'petshop', 'lojapet',";
if (conta(idx, ancV) !== 1) falt.push('index.js ancora comandosValidos');
const M1 = '`┃ 🧠 *!intelecto*`,';
if (conta(menu, M1) !== 1) falt.push('menu ancora !intelecto');
const NOVOS = ['curso', 'metas', 'bonus', 'aumento'];
for (const n of NOVOS) {
  const r1 = spawnSync('grep', ['-rlE', 'nomes:.*[\'"]' + n + '[\'"]', 'comandos'], { encoding: 'utf8' });
  const r2 = spawnSync('grep', ['-nE', 'case [\'"]' + n + '[\'"]', 'index.js'], { encoding: 'utf8' });
  if ((r1.stdout || '').trim() || (r2.stdout || '').trim()) falt.push('nome ja usado: ' + n);
  if (fs.existsSync('comandos/membros/' + n + '.js')) falt.push(n + '.js ja existe');
}
if (falt.length) { fs.rmSync('chk_t3_tmp.mjs', { force: true }); console.log('ERRO: falta/conflito: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['index.js', 'sistemas/expediente.js', 'comandos/jogos/trabalhar.js', 'sistemas/menu_shizuki.js', 'sistemas/pets.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_t3');

const cmd = (nome, fn) => [
  "import { " + fn + " } from '../../sistemas/trabalho3.js';",
  'export default {', '  nomes: ["' + nome + '"],', '  async executar(__x) {',
  '    const X = Object.assign({}, __x.utils, __x);',
  "    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }",
  '    await ' + fn + '({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki });',
  '  }', '};', ''].join('\n');
const novos = { 'comandos/membros/curso.js': cmd('curso', 'cursoCmd'), 'comandos/membros/metas.js': cmd('metas', 'metasCmd'), 'comandos/membros/bonus.js': cmd('bonus', 'bonusCmd'), 'comandos/membros/aumento.js': cmd('aumento', 'aumentoCmd') };
for (const [f, c] of Object.entries(novos)) fs.writeFileSync(f, c);

pets = pets.replace(P1, () => P1 + `
export function petTrab(u, emp) {
  try {
    if (!u || !u.pet) return 0;
    const d = getP(u.pet.tipo); if (!d) return 0;
    const s = proj(u.pet, true);
    if (s.idade >= s.vida || s.zero >= 36 || s.triste) return 0;
    let b = 0.03 + 0.005 * ((u.pet.nivel || 1) - 1);
    const t = u.pet.tipo;
    if (emp === 'veterinario') b += 0.07;
    if (emp === 'policial' && (t === 'cachorro' || t === 'lobo')) b += 0.08;
    if (emp === 'bombeiro' && t === 'cachorro') b += 0.08;
    if (emp === 'paramedico' && (t === 'cachorro' || t === 'gato')) b += 0.05;
    if (t === 'georgie') b += 0.08;
    if (s.idoso) b *= 0.5;
    return Math.min(0.2, b);
  } catch (e) { return 0; }
}`);
fs.writeFileSync('sistemas/pets.js', pets);

exp = exp.replace(X1, () => X1 + "\nimport { petTrab } from './pets.js';");
exp = exp.replace(X2, () => '* (1 + (__u0.aumento || 0)) * (1 + petTrab(__u0, S.emp.id)) ' + X2);
exp = exp.replace(X3, () => "if (petTrab(u, S.emp.id) > 0) l.push('🐾 Seu pet ajudou: *+' + Math.round(petTrab(u, S.emp.id) * 100) + '%* no salário');\n    " + X3);
exp = exp.replace(X4, () => X4 + "\n    if (!u.bn) u.bn = { base: (u.totalGanho || 0) - pago, base13: (u.totalGanho || 0) - pago, ult: 0, ano13: 0 };");
fs.writeFileSync('sistemas/expediente.js', exp);

tr = tr.replace(T1, () => T1 + "\nimport { checarBurnout } from '../../sistemas/trabalho3.js';");
tr = tr.replace(T2, () => T2 + "\n    { const __bn = checarBurnout(u, salvarShizuki, sender); if (__bn) return resp(__bn); }");
fs.writeFileSync('comandos/jogos/trabalhar.js', tr);

idx = idx.replace(impI, () => impI + "\nimport { tratarTrabalho3 } from './sistemas/trabalho3.js';");
idx = idx.replace(reH, (m, sp) => m + '\n' + sp + "if (isGroup && await tratarTrabalho3(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
idx = idx.replace(ancV, () => "'curso', 'metas', 'bonus', 'aumento', " + ancV);
fs.writeFileSync('index.js', idx);

menu = menu.replace(M1, () => M1 + '\n      `┃ 🎓 *!curso*`,\n      `┃ 🎯 *!metas*`,\n      `┃ 💸 *!bonus*`,\n      `┃ 📊 *!aumento*`,');
fs.writeFileSync('sistemas/menu_shizuki.js', menu);

try {
  for (const f of [...BK, ...Object.keys(novos)]) execSync('node --check ' + f, { stdio: 'pipe' });
  carregar(['sistemas/trabalho3.js', 'sistemas/pets.js', 'sistemas/expediente.js', 'sistemas/menu_shizuki.js', 'comandos/jogos/trabalhar.js', ...Object.keys(novos)]);
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_t3', f);
  for (const f of Object.keys(novos)) fs.rmSync(f, { force: true });
  fs.rmSync('chk_t3_tmp.mjs', { force: true });
  console.log('ERRO, tudo restaurado:\n' + String(e.stderr || e.message).slice(0, 600)); process.exit(1);
}
fs.rmSync('chk_t3_tmp.mjs', { force: true });
console.log('OK: curso, metas, bonus, aumento, burnout e pet no trabalho ligados. Modulos carregaram de verdade.');
