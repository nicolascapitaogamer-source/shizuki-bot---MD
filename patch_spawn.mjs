import fs from 'fs';
const F = 'index.js';
let src = fs.readFileSync(F, 'utf8');

const ini = src.indexOf('if (!globalThis.__pokeSpawnTimer) {');
if (ini < 0) { console.log('ERRO: inicio do timer nao achado'); process.exit(1); }
const fimRel = src.indexOf('}, 30000);', ini);
if (fimRel < 0) { console.log('ERRO: fim do timer nao achado'); process.exit(1); }
const fim = fimRel + '}, 30000);'.length;

let seg = src.slice(ini, fim);

const conta = (s, a) => s.split(a).length - 1;
const trocas = [
  [
    'const sock = globalThis.__sockAtual;',
    'const sockBase = globalThis.__sockAtual;\n      const sock = sockBase ? { sendMessage: (j, c, o) => globalThis.__comTimeout(sockBase.sendMessage(j, c, o), 15000) } : null;'
  ],
  [
    'if (!info || !info.ativo) continue;',
    'if (!info || !info.ativo) continue;\n        const __ate = globalThis.__pokeGruposMortos.get(grupo);\n        if (__ate && agora < __ate) continue;'
  ],
  [
    "console.error('Erro ao enviar spawn:', e);",
    "const __msg = String((e && (e.message || e)) || '');\n" +
    "            const __cod = (e && e.output && e.output.statusCode) || (e && e.data);\n" +
    "            if (/forbidden|not-authorized|item-not-found|403|404/i.test(__msg) || __cod === 403 || __cod === 404) {\n" +
    "              globalThis.__pokeGruposMortos.set(grupo, Date.now() + 6 * 3600000);\n" +
    "              try { delete info.atual; salvarPokeSpawn(db); } catch (_) {}\n" +
    "              console.log('[spawn] grupo sem acesso, pausado 6h:', grupo);\n" +
    "            } else {\n" +
    "              console.error('Erro ao enviar spawn:', e);\n" +
    "            }"
  ]
];

for (const [a] of trocas) {
  const n = conta(seg, a);
  if (n !== 1) { console.log('ERRO: ancora com ' + n + ' ocorrencias, nada gravado:\n' + a); process.exit(1); }
}
for (const [a, b] of trocas) seg = seg.replace(a, () => b);

const helper =
  "globalThis.__pokeGruposMortos = globalThis.__pokeGruposMortos || new Map();\n" +
  "globalThis.__comTimeout = globalThis.__comTimeout || ((p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout-envio')), ms))]));\n\n";

src = src.slice(0, ini) + helper + seg + src.slice(fim);
fs.writeFileSync(F, src);
console.log('OK: patch do spawn aplicado');
