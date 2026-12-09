import fs from 'fs';
const n = (s, a) => s.split(a).length - 1;
let idx = fs.readFileSync('index.js', 'utf8');
let men = fs.readFileSync('sistemas/menu_shizuki.js', 'utf8');
let vida = fs.readFileSync('sistemas/vida.js', 'utf8');
if (idx.includes('tratarVida2')) { console.log('ja aplicado, nada feito'); process.exit(0); }
const falta = [];
if (!vida.includes('export function resolverCasa')) falta.push('vida.js v2');
if (!idx.includes('__bonusCasa')) falta.push('patch_etapa1');
if (!idx.includes('tratarPets') || !fs.existsSync('sistemas/pets.js')) falta.push('pets (patch_pets)');
if (!idx.includes('tratarEventos')) falta.push('eventos');
if (falta.length) { console.log('ERRO: falta aplicar: ' + falta.join(', ') + '. Nada gravado.'); process.exit(1); }

const V1 = 'const DECOR = [';
const V2 = 'export function bonusCasa(u, getU) { const cs = resolverCasa(u, getU); return cs ? cs.c.bonus : 0; }';
const I0 = "import { tratarEventos } from './sistemas/eventos.js';";
const I1 = "if (isGroup && await tratarEventos(sock, msg, from, sender, text, stanzaId, { carregarJSON, salvarJSON })) continue;";
const I2 = "'vernoticias', 'noticias', 'shizukinews',";
const S = "'1': secao('🏠 𝐕𝐈𝐃𝐀 & 𝐂𝐀𝐒𝐀𝐒', [";
const E = "'2': secao(";
for (const [t, a] of [[vida, V1], [vida, V2], [idx, I0], [idx, I1], [idx, I2], [men, S]]) if (n(t, a) !== 1) { console.log('ERRO: ancora com ' + n(t, a) + ' ocorrencias, nada gravado:\n' + a); process.exit(1); }
const i = men.indexOf(S), j = men.indexOf(E, i);
if (j < 0) { console.log('ERRO: fim da secao 1 nao achado'); process.exit(1); }
const cmds = { 'comandos/jogos/balada.js': [['balada'], 'balada'], 'comandos/membros/aniversario.js': [['aniversario', 'meuaniversario'], 'niver'], 'comandos/jogos/cofre.js': [['cofre'], 'cofre'], 'comandos/jogos/faxina.js': [['faxina'], 'faxina'], 'comandos/jogos/visitar.js': [['visitar'], 'visitar'], 'comandos/jogos/festaemcasa.js': [['festaemcasa'], 'festa'] };
for (const f of ['comandos/jogos/balada.js', 'comandos/membros/aniversario.js']) if (!fs.existsSync(f)) { console.log('ERRO: falta ' + f); process.exit(1); }

fs.mkdirSync('bak_vida', { recursive: true });
for (const f of ['index.js', 'sistemas/vida.js', 'sistemas/menu_shizuki.js', 'comandos/jogos/balada.js', 'comandos/membros/aniversario.js']) fs.copyFileSync(f, 'bak_vida/tudo_' + f.split('/').pop());

vida = vida.replace(V1, () => 'export const DECOR = [');
vida = vida.replace(V2, () => "export function bonusCasa(u, getU) { const cs = resolverCasa(u, getU); if (!cs) return 0; const k = cs.k; const s = Math.min(100, (k.suj || 0) + Math.max(0, (Date.now() - (k.sujAt || k.compradaEm || k.alugadaEm || Date.now())) / 3600000) * 4); return s >= 70 ? Math.floor(cs.c.bonus / 2) : cs.c.bonus; }");
for (const [f, [nomes, tipo]] of Object.entries(cmds)) {
  fs.writeFileSync(f, "import { vida2Cmd } from '../../sistemas/vida2.js';\nexport default {\n  nomes: " + JSON.stringify(nomes) + ",\n  async executar(__x) {\n    const X = Object.assign({}, __x.utils, __x);\n    await vida2Cmd('" + tipo + "', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki, args: X.args || [], isGroup: X.isGroup });\n  }\n};\n");
}
idx = idx.replace(I0, () => I0 + "\nimport { tratarVida2 } from './sistemas/vida2.js';");
idx = idx.replace(I1, () => I1 + "\n      if (isGroup && await tratarVida2(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki })) continue;");
idx = idx.replace(I2, () => "'cofre', 'faxina', 'visitar', 'festaemcasa', " + I2);
const L = ['👤 *!perfil*', '🌆 *!shizukicity*', '🏡 *!casas*', '🔑 *!minhacasa*', '🚪 *!visitar*', '🎊 *!festaemcasa*', '🧹 *!faxina*', '🔐 *!cofre*', '🏪 *!petshop*', '🐾 *!meupet*', '😴 *!dormir*', '🎉 *!balada*', '🎂 *!aniversario*', '🎊 *!eventos*'];
const nova = S + '\n' + L.map((x, k) => '      `┃ ' + x + '`' + (k < L.length - 1 ? ',' : '')).join('\n') + '\n    ].map(l => l.replace(/!/g, p))),\n    ';
men = men.slice(0, i) + nova + men.slice(j);
fs.writeFileSync('sistemas/vida.js', vida);
fs.writeFileSync('sistemas/menu_shizuki.js', men);
fs.writeFileSync('index.js', idx);
console.log('OK: tudo aplicado');
