import fs from 'fs';
import { execSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const conta = (s, a) => s.split(a).length - 1;
const falt = [];
let idx = ler('index.js'), cur = ler('comandos/membros/curso.js');
if (!idx || !cur || !fs.existsSync('sistemas/cursos.js')) { console.log('ERRO: arquivo base ausente (rode o Passo 1). Nada gravado.'); process.exit(1); }

const CHK = "const b='file://'+process.cwd()+'/';for(const x of process.argv.slice(2))await import(new URL(x,b).href);const m=await import(new URL('sistemas/cursos.js',b).href);for(const n of ['cursoCmd','tratarCursos'])if(typeof m[n]!=='function')throw new Error('falta '+n);if(m.CURSOS.length!==12)throw new Error('cursos');for(const c of m.CURSOS)if(!c.id||!c.n||!(c.custo>0)||!(c.int>0)||!(c.en>0))throw new Error('curso '+c.id);console.log('ok');";
fs.writeFileSync('chk_cur_tmp.mjs', CHK);
const carregar = l => execSync('node chk_cur_tmp.mjs ' + l.join(' '), { stdio: 'pipe' });
try { carregar(['sistemas/cursos.js']); } catch (e) { fs.rmSync('chk_cur_tmp.mjs', { force: true }); console.log('ERRO: cursos.js nao carrega: ' + String(e.stderr || e.message).slice(0, 400) + '\nNada gravado.'); process.exit(1); }

if (idx.includes('tratarCursos')) falt.push('index.js ja tem tratarCursos (patch ja aplicado?)');
if (!cur.includes('trabalho3.js')) falt.push('curso.js nao e o do trabalho3');
const impT = "import { tratarTrabalho3 } from './sistemas/trabalho3.js';";
if (conta(idx, impT) !== 1) falt.push('index.js import trabalho3');
const reH = /^(\s*)if \(isGroup && await tratarTrabalho3\(sock, msg, from, sender, text, stanzaId, \{ shizukiUser, salvarShizuki \}\)\) continue;$/m;
if (!reH.test(idx)) falt.push('index.js handler tratarTrabalho3');
if (falt.length) { fs.rmSync('chk_cur_tmp.mjs', { force: true }); console.log('ERRO: falta/conflito: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['index.js', 'comandos/membros/curso.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_cur');

fs.writeFileSync('comandos/membros/curso.js', [
  "import { cursoCmd } from '../../sistemas/cursos.js';",
  'export default {', '  nomes: ["curso"],', '  async executar(__x) {',
  '    const X = Object.assign({}, __x.utils, __x);',
  "    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }",
  '    await cursoCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki });',
  '  }', '};', ''].join('\n'));

idx = idx.replace(impT, () => impT + "\nimport { tratarCursos } from './sistemas/cursos.js';");
idx = idx.replace(reH, (m, sp) => m + '\n' + sp + "if (isGroup && await tratarCursos(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
fs.writeFileSync('index.js', idx);

try {
  for (const f of BK) execSync('node --check ' + f, { stdio: 'pipe' });
  carregar(['sistemas/cursos.js', 'comandos/membros/curso.js']);
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_cur', f);
  fs.rmSync('chk_cur_tmp.mjs', { force: true });
  console.log('ERRO, tudo restaurado:\n' + String(e.stderr || e.message).slice(0, 600)); process.exit(1);
}
fs.rmSync('chk_cur_tmp.mjs', { force: true });
console.log('OK: !curso com 12 cursos, diplomas e cooldown de 20 min.');
