import fs from 'fs';
import { execSync } from 'child_process';
const ler = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
const conta = (s, a) => s.split(a).length - 1;
const falt = [];
let exp = ler('sistemas/expediente.js'), car = ler('sistemas/carreira.js');
if (!exp || !car || !fs.existsSync('sistemas/eventos_trabalho.js')) { console.log('ERRO: arquivo base ausente. Nada gravado.'); process.exit(1); }

const A = {
  imp: "import { JOBS2 } from './cenas_extra.js';",
  cenas: "const cenas = mix(base.e).slice(0, PASSOS[lv] || 3).map(x => ({ c: x.c, o: mix(x.o) }));",
  mult: "const mult = Math.max(0.15, ratio * 1.5 - 0.1);",
  intel: "u.intelecto = Math.min(100, (u.intelecto || 0) + ganhoInt);",
  saldo: "l.push('💰 Saldo: *' + R(u.reais) + '*', '', '⏰ Próximo turno em 10 min.');"
};
if (exp.includes('EV_TRAB')) falt.push('expediente.js ja tem EV_TRAB (patch ja aplicado?)');
for (const [k, a] of Object.entries(A)) if (conta(exp, a) !== 1) falt.push('expediente.js ancora ' + k);
if (falt.length) { console.log('ERRO: falta/conflito: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
const BK = ['sistemas/expediente.js', 'sistemas/carreira.js'];
for (const f of BK) fs.copyFileSync(f, 'bak_vida/' + f.replace(/\//g, '_') + '.bak_trab2');

exp = exp.replace(A.imp, () => A.imp + "\nimport { EV_TRAB } from './eventos_trabalho.js';");
exp = exp.replace(A.cenas, () => A.cenas + "\n  if (Math.random() < 0.35) { const ev = EV_TRAB[Math.floor(Math.random() * EV_TRAB.length)]; cenas.splice(Math.floor(Math.random() * (cenas.length + 1)), 0, { c: ev.c, o: mix(ev.o) }); }");
exp = exp.replace(A.mult, () => "const __u0 = shizukiUser(sender), __b0 = (__u0.burn && Date.now() - (__u0.burn.t || 0) < 2 * 3600000) ? (__u0.burn.n || 0) : 0;\n    const mult = Math.max(0.15, ratio * 1.5 - 0.1) * (1 + Math.min(100, __u0.rep || 0) / 100 * 0.2) * (__b0 >= 8 ? 0.5 : __b0 >= 5 ? 0.7 : 1);");
exp = exp.replace(A.intel, () => A.intel + "\n    u.rep = Math.max(0, Math.min(100, (u.rep || 0) + (ratio >= 0.8 ? 2 : ratio >= 0.5 ? 1 : ratio < 0.3 ? -2 : 0)));\n    u.burn = { n: __b0 + 1, t: Date.now() };");
exp = exp.replace(A.saldo, () => "l.push('🏅 Reputação: *' + u.rep + '/100*' + (u.burn.n >= 6 ? ' • 💤 *cansado: salário reduzido, descanse!*' : u.burn.n >= 4 ? ' • 😮‍💨 começando a cansar' : ''));\n    " + A.saldo);
fs.writeFileSync('sistemas/expediente.js', exp);

let promoOk = false;
const P = "(u.intelecto || 0) / 100 * 0.15);";
if (conta(car, P) === 1) { car = car.replace(P, () => "(u.intelecto || 0) / 100 * 0.15 + Math.min(100, u.rep || 0) / 100 * 0.1);"); fs.writeFileSync('sistemas/carreira.js', car); promoOk = true; }

const CHK = "const b='file://'+process.cwd()+'/';for(const x of process.argv.slice(2))await import(new URL(x,b).href);const m=await import(new URL('sistemas/eventos_trabalho.js',b).href);for(const e of m.EV_TRAB){if(e.o.length!==3)throw new Error('evento');for(const o of e.o)if(o.length!==4||![0,1,2].includes(o[2]))throw new Error('formato evento');}console.log('ok');";
fs.writeFileSync('chk_trab_tmp.mjs', CHK);
try {
  for (const f of BK) execSync('node --check ' + f, { stdio: 'pipe' });
  execSync('node chk_trab_tmp.mjs sistemas/eventos_trabalho.js sistemas/expediente.js sistemas/carreira.js', { stdio: 'pipe' });
} catch (e) {
  for (const f of BK) fs.copyFileSync('bak_vida/' + f.replace(/\//g, '_') + '.bak_trab2', f);
  fs.rmSync('chk_trab_tmp.mjs', { force: true });
  console.log('ERRO, tudo restaurado:\n' + String(e.stderr || e.message).slice(0, 600)); process.exit(1);
}
fs.rmSync('chk_trab_tmp.mjs', { force: true });
console.log('OK: eventos, reputacao e cansaco ligados no expediente.');
if (!promoOk) console.log('AVISO: ancora da chance de promocao nao bateu; reputacao nao afeta a promocao.');
