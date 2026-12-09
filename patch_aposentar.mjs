import fs from 'fs';
import { execSync } from 'child_process';
const conta = (s, a) => s.split(a).length - 1;
const f = 'sistemas/carreira.js';
if (!fs.existsSync(f)) { console.log('ERRO: carreira.js ausente. Nada gravado.'); process.exit(1); }
let car = fs.readFileSync(f, 'utf8');
const A = {
  def: 'M.aposentar = (u, C, a) => {',
  fim: "'💸 Pensão: *R$ 300/dia*'] };",
  grava: 'u.aposentado = true; u.emprego = null;'
};
const falt = [];
if (car.includes('mulApos')) falt.push('patch ja aplicado (mulApos)');
for (const [k, a] of Object.entries(A)) if (conta(car, a) !== 1) falt.push('ancora ' + k + ' (' + conta(car, a) + 'x)');
if (falt.length) { console.log('ERRO: ' + falt.join(' | ') + '. Nada gravado.'); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
fs.copyFileSync(f, 'bak_vida/sistemas_carreira.js.bak_apos');

car = car.replace(A.def, () => "const mulApos = u => 1 + Math.min(0.5, Object.keys(u.diplomas || {}).length * 0.05 + Math.min(100, u.rep || 0) / 100 * 0.25);\n" + A.def);
car = car.replace(A.fim, () => "'📈 Bônus extra: *+' + Math.round((mulApos(u) - 1) * 100) + '%* (diplomas e reputação)', " + A.fim);
car = car.replace(A.grava, () => 'bonus = Math.floor(bonus * mulApos(u)); ' + A.grava);
fs.writeFileSync(f, car);

try {
  execSync('node --check ' + f, { stdio: 'pipe' });
  execSync('node -e "import(\'./sistemas/carreira.js\').then(()=>console.log(\'ok\')).catch(e=>{console.error(e.message);process.exit(1)})"', { stdio: 'pipe' });
} catch (e) {
  fs.copyFileSync('bak_vida/sistemas_carreira.js.bak_apos', f);
  console.log('ERRO, restaurado:\n' + String(e.stderr || e.message).slice(0, 500)); process.exit(1);
}
console.log('OK: aposentadoria com bonus por diplomas e reputacao.');
