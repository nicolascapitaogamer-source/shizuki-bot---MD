import fs from 'fs';
const n = (s, a) => s.split(a).length - 1;
let idx = fs.readFileSync('index.js', 'utf8');
let men = fs.readFileSync('sistemas/menu_shizuki.js', 'utf8');
if (idx.includes('tratarEventos')) { console.log('ja aplicado, nada feito'); process.exit(0); }

const A1 = "import { tratarDormir } from './sistemas/dormir.js';";
const A2 = "if (isGroup && await tratarDormir(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;";
const A3 = "'vernoticias', 'noticias', 'shizukinews',";
for (const a of [A1, A2, A3]) if (n(idx, a) !== 1) { console.log('ERRO: ancora nao unica em index.js (' + n(idx, a) + '): ' + a); process.exit(1); }

const S = "'1': secao('🏠 𝐕𝐈𝐃𝐀 & 𝐂𝐀𝐒𝐀𝐒', [";
const E = "'2': secao(";
if (n(men, S) !== 1) { console.log('ERRO: inicio da secao 1 nao unico'); process.exit(1); }
const i = men.indexOf(S);
const j = men.indexOf(E, i);
if (j < 0) { console.log('ERRO: fim da secao nao achado'); process.exit(1); }

const nova = S + "\n" +
"      `┃ 👤 *!perfil*`,\n" +
"      `┃ 🌆 *!shizukicity*`,\n" +
"      `┃ 🏡 *!casas*`,\n" +
"      `┃ 🔑 *!minhacasa*`,\n" +
"      `┃ 😴 *!dormir*`,\n" +
"      `┃ 🎉 *!balada*`,\n" +
"      `┃ 🎂 *!aniversario*`,\n" +
"      `┃ 🎊 *!eventos*`\n" +
"    ].map(l => l.replace(/!/g, p))),\n    ";

fs.mkdirSync('bak_vida', { recursive: true });
fs.copyFileSync('sistemas/menu_shizuki.js', 'bak_vida/menu_shizuki.js');
men = men.slice(0, i) + nova + men.slice(j);
idx = idx.replace(A1, () => A1 + "\nimport { tratarEventos } from './sistemas/eventos.js';");
idx = idx.replace(A2, () => A2 + "\n      if (isGroup && await tratarEventos(sock, msg, from, sender, text, stanzaId, { carregarJSON, salvarJSON })) continue;");
idx = idx.replace(A3, () => "'eventos', " + A3);
fs.writeFileSync('sistemas/menu_shizuki.js', men);
fs.writeFileSync('index.js', idx);
console.log('OK: menu limpo e eventos ligado');
