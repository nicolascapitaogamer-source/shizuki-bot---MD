import fs from 'fs';
import { execSync, spawnSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const conta = (s, a) => s.split(a).length - 1;
const falt = [];
let idx = ler('index.js'), exp = ler('sistemas/expediente.js'), menu = ler('sistemas/menu_shizuki.js');
if (!idx || !exp || !menu || !fs.existsSync('sistemas/cenas_extra.js') || !fs.existsSync('sistemas/intelecto.js')) { console.log('ERRO: arquivo base ausente (rode o Passo 1). Nada gravado.'); process.exit(1); }

const CHK = "const b='file://'+process.cwd()+'/';for(const x of process.argv.slice(2))await import(new URL(x,b).href);const m=await import(new URL('sistemas/cenas_extra.js',b).href);const ids=['reciclador','gari','atendente','motorista','cozinheiro','veterinario','advogado','programador'];for(const id of ids){const j=m.JOBS2[id];if(!j||j.e.length!==5)throw new Error('cenas '+id);for(const c of j.e){if(c.o.length!==3)throw new Error('opcoes '+id);for(const o of c.o){if(![0,1,2].includes(o[2])||o.length!==4)throw new Error('formato '+id);}}}console.log('ok');";
fs.writeFileSync('chk_int_tmp.mjs', CHK);
const carregar = l => execSync('node chk_int_tmp.mjs ' + l.join(' '), { stdio: 'pipe' });
try { carregar(['sistemas/cenas_extra.js', 'sistemas/intelecto.js']); } catch (e) { fs.rmSync('chk_int_tmp.mjs', { force: true }); console.log('ERRO: arquivos novos nao carregam: ' + String(e.stderr || e.message).slice(0, 400) + '\nNada gravado.'); process.exit(1); }

const eA = "import { perderVida } from './hospital.js';";
const eB = 'const base = JOBS[emp.id] || GEN(emp.nome);';
if (exp.includes('JOBS2')) falt.push('expediente.js ja tem JOBS2 (patch ja aplicado?)');
if (conta(exp, eA) !== 1) falt.push('expediente.js import hospital');
if (conta(exp, eB) !== 1) falt.push('expediente.js linha do base');
const impP = "import { tratarPets } from './sistemas/pets.js';";
if (idx.includes('tratarIntelecto')) falt.push('index.js ja tem tratarIntelecto');
if (conta(idx, impP) !== 1) falt.push('index.js import pets');
const reH = /^(\s*)if \(isGroup && await tratarPets\(sock, msg, from, sender, text, stanzaId, \{ shizukiUser, salvarShizuki \}\)\) continue;$/m;
if (!reH.test(idx)) falt.push('index.js handler tratarPets');
const ancV = "'petshop', 'lojapet',";
if (conta(idx, ancV) !== 1) falt.push('index.js ancora comandosValidos');
const r = spawnSync('grep', ['-rl', '--exclude=intelecto.js', '-E', "['\"]intelecto['\"]", 'comandos', 'sistemas', 'index.js'], { encoding: 'utf8' });
if ((r.stdout || '').trim()) falt.push('nome intelecto ja usado em ' + r.stdout.trim().split('\n')[0]);
if (fs.existsSync('comandos/membros/intelecto.js')) falt.push('comandos/membros/intelecto.js ja existe');
if (falt.length) { fs.rmSync('chk_int_tmp.mjs', { force: true }); console.log('ERRO: falta/conflito: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['index.js', 'sistemas/expediente.js', 'sistemas/menu_shizuki.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_int');

const novoCmd = [
  "import { intelectoCmd } from '../../sistemas/intelecto.js';",
  'export default {', '  nomes: ["intelecto"],', '  async executar(__x) {',
  '    const X = Object.assign({}, __x.utils, __x);',
  "    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }",
  '    await intelectoCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser });',
  '  }', '};', ''].join('\n');
fs.writeFileSync('comandos/membros/intelecto.js', novoCmd);

exp = exp.replace(eA, () => eA + "\nimport { JOBS2 } from './cenas_extra.js';");
exp = exp.replace(eB, () => 'const base = JOBS[emp.id] || JOBS2[emp.id] || GEN(emp.nome);');
fs.writeFileSync('sistemas/expediente.js', exp);

idx = idx.replace(impP, () => impP + "\nimport { tratarIntelecto } from './sistemas/intelecto.js';");
idx = idx.replace(reH, (m, sp) => m + '\n' + sp + "if (isGroup && await tratarIntelecto(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
idx = idx.replace(ancV, () => "'intelecto', " + ancV);
fs.writeFileSync('index.js', idx);

const reM = /^([ \t]*)`┃ [^`\n]*\*!empresa\*/m;
let menuOk = false;
if (reM.test(menu)) { menu = menu.replace(reM, (m, sp) => sp + "`┃ 🧠 *!intelecto*`,\n" + m); fs.writeFileSync('sistemas/menu_shizuki.js', menu); menuOk = true; }

try {
  for (const f of [...BK, 'comandos/membros/intelecto.js']) execSync('node --check ' + f, { stdio: 'pipe' });
  carregar(['sistemas/cenas_extra.js', 'sistemas/intelecto.js', 'sistemas/expediente.js', 'sistemas/menu_shizuki.js', 'comandos/membros/intelecto.js']);
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_int', f);
  fs.rmSync('comandos/membros/intelecto.js', { force: true }); fs.rmSync('chk_int_tmp.mjs', { force: true });
  console.log('ERRO, tudo restaurado:\n' + String(e.stderr || e.message).slice(0, 600)); process.exit(1);
}
fs.rmSync('chk_int_tmp.mjs', { force: true });
console.log('OK: cenas dos 8 empregos + !intelecto ligados. Modulos carregaram de verdade.');
if (!menuOk) console.log('AVISO: nao achei a linha do !empresa no menu. !intelecto funciona, mas nao esta no menu.');
