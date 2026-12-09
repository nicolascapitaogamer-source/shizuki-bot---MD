import { resolverCasa, efeitosCasa as fx } from './vida.js';
import { petSeg, depressaoAtiva } from './pets.js';
const MIN = 60000;
const CD = 10 * MIN;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const barra = v => { const c = Math.max(0, Math.min(10, Math.round(((v || 0) / 100) * 10))); return '▰'.repeat(c) + '▱'.repeat(10 - c); };
const fmt = ms => { const s = Math.max(1, Math.ceil(ms / 1000)); const m = Math.floor(s / 60), r = s % 60; return m ? m + 'min ' + String(r).padStart(2, '0') + 's' : r + 's'; };
const box = (t, l) => ['╭☾━━〔 ' + t + ' 〕━━☽╮', '┃', ...l.map(x => '┃ ' + x), '┃', '╰━━━━━━━━━━━━━━━━━━━━━━━━╯'].join('\n');
let __G = null;
const casaOk = u => { const r = resolverCasa(u, __G); return r ? r.k : null; };
const presoMin = u => { try { return globalThis.__presoMin ? globalThis.__presoMin(u) : 0; } catch (e) { return 0; } };
const TIT = '😴 𝐃𝐎𝐑𝐌𝐈𝐑';

function menu(u, av) {
  const k = casaOk(u), conf = k ? (k.conforto || 0) : 0;
  const risco = k ? Math.max(0, 12 - 4 * conf - Math.round((fx(k).seg + petSeg(u)) * 100)) : 30;
  const l = [];
  if (av) l.push(av, '');
  l.push('⚡ Energia: ' + barra(u.energia) + ' *' + Math.min(100, u.energia || 0) + '/100*');
  l.push(k ? '🏠 Casa: *conforto ' + conf + '/3*' : '🏠 Sem casa: você dorme na rua!');
  l.push('', '1️⃣ 😪 *Soneca*', '    ⚡ +' + (35 + conf * 5 + fx(k).en) + ' • sem risco', '',
    '2️⃣ 😴 *Sono normal*', '    ⚡ +' + (70 + conf * 5 + fx(k).en) + ' • 💭 sonhos', '',
    '3️⃣ 🛌 *Sono profundo*', '    ⚡ energia cheia • 🥷 risco de assalto: *' + risco + '%*', '',
    'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._');
  return box(TIT, l);
}
function espera(u, ms) {
  return box('😴 𝐃𝐄𝐒𝐂𝐀𝐍𝐒𝐀𝐍𝐃𝐎', ['💤 Você acabou de dormir!', '⚡ Energia: ' + barra(u.energia) + ' *' + Math.min(100, u.energia || 0) + '/100*', '', '⏳ Próximo sono em *' + fmt(ms) + '*']);
}
function dormirOp(u, op) {
  const k = casaOk(u), conf = k ? (k.conforto || 0) : 0;
  const ganho = [35, 70, 999][op - 1] + (op < 3 ? conf * 5 + fx(k).en : 0);
  const antes = u.energia || 0;
  if (antes < 100) u.energia = Math.min(100, antes + (depressaoAtiva(u) && op < 3 ? Math.floor(ganho / 2) : ganho));
  u.ultimoSono = Date.now();
  const nome = ['😪 Soneca', '😴 Sono normal', '🛌 Sono profundo'][op - 1];
  const l = ['💤 Zzz...'];
  if (op === 2) {
    const r = Math.random();
    if (r < 0.2 + fx(k).sonho) { u.felicidade = Math.min(100, (u.felicidade || 50) + 10); l.push('🌈 Teve um sonho lindo! Felicidade *+10*.'); }
    else if (r < 0.35 + fx(k).sonho) { u.felicidade = Math.max(0, (u.felicidade || 50) - 5); l.push('😱 Pesadelo horrível... Felicidade *-5*.'); }
  }
  if (op === 3) {
    const ch = k ? Math.max(0, 0.12 - 0.04 * conf - fx(k).seg - petSeg(u)) : 0.30;
    if (Math.random() < ch && (u.reais || 0) > 0) {
      const perda = Math.min(u.reais, 500, Math.max(50, Math.floor(u.reais * 0.05)));
      u.reais -= perda;
      l.push('🥷 Um ladrão te roubou dormindo! *-' + R(perda) + '*');
      if (!k) l.push('💡 _Com uma casa isso seria menos provável._');
    } else l.push('🛡️ Dormiu tranquilo, sem sustos.');
  }
  l.push('', '⚡ Energia: ' + barra(u.energia) + ' *' + Math.min(100, u.energia || 0) + '/100*', '⏳ Próximo sono em *' + fmt(CD) + '*');
  return box(nome.toUpperCase().includes('SONECA') ? '😪 𝐒𝐎𝐍𝐄𝐂𝐀' : op === 2 ? '😴 𝐒𝐎𝐍𝐎 𝐍𝐎𝐑𝐌𝐀𝐋' : '🛌 𝐒𝐎𝐍𝐎 𝐏𝐑𝐎𝐅𝐔𝐍𝐃𝐎', l);
}

export async function dormirCmd(C) {
  const u = C.shizukiUser(C.sender); __G = C.shizukiUser;
  const pm = presoMin(u);
  if (pm) { await C.sock.sendMessage(C.from, { text: '⛓️ Você está preso! Faltam *' + pm + ' min*.' }, { quoted: C.msg }); return; }
  const falta = (u.ultimoSono || 0) + CD - Date.now();
  if (falta > 0) { await C.sock.sendMessage(C.from, { text: espera(u, falta), mentions: [C.sender] }, { quoted: C.msg }); return; }
  const env = await C.sock.sendMessage(C.from, { text: menu(u), mentions: [C.sender] }, { quoted: C.msg });
  estados.set(env.key.id, { dono: key(C.sender), exp: Date.now() + 3 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

export async function tratarDormir(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  estados.delete(stanzaId);
  const u = deps.shizukiUser(sender); __G = deps.shizukiUser;
  const pm = presoMin(u);
  if (pm) { await sock.sendMessage(from, { text: '⛓️ Você está preso! Faltam *' + pm + ' min*.' }, { quoted: msg }); return true; }
  const falta = (u.ultimoSono || 0) + CD - Date.now();
  if (falta > 0) { await sock.sendMessage(from, { text: espera(u, falta), mentions: [sender] }, { quoted: msg }); return true; }
  const out = dormirOp(u, Number(t));
  deps.salvarShizuki(sender, u);
  await sock.sendMessage(from, { text: out, mentions: [sender] }, { quoted: msg });
  return true;
}
