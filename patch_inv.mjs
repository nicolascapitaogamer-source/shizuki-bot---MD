import fs from 'fs';
let s = fs.readFileSync('index.js', 'utf8');
const cnt = (t, a) => t.split(a).length - 1;
const novo = fs.readFileSync('patch_inv_code.txt', 'utf8').replace(/\n$/, '');
const ini = s.indexOf('if (!comandosValidos.includes(command))');
if (ini < 0 || cnt(s, 'if (!comandosValidos.includes(command))') !== 1) { console.log('ERRO: ancora do if'); process.exit(1); }
let j = s.indexOf('const _pfx = getPrefixo(from);', ini);
if (j < 0 || j - ini > 900) j = s.indexOf('const msgErroComando =\n', ini);
if (j < 0 || j - ini > 900) { console.log('ERRO: inicio do bloco'); process.exit(1); }
const fins = [
  "const msgErroComando = _linhas.join('\\n');",
  "msgErroComando += '\\n\\n_© Shizuki Bot_';",
  "✦`;",
  "const msgErroComando = _L.join('\\n');"
];
let f = -1, len = 0;
for (const m of fins) {
  const p = s.indexOf(m, j);
  if (p >= 0 && p - j < 3000 && (f < 0 || p < f)) { f = p; len = m.length; }
}
if (f < 0) { console.log('ERRO: fim do bloco'); process.exit(1); }
s = s.slice(0, j) + novo + s.slice(f + len);
fs.writeFileSync('index.js', s);
console.log('PATCH OK');
