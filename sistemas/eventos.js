const MIN = 60000;
const estados = new Map();
const FILE = './shizuki_eventos.json';
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const box = (t, l) => ['┏━━━〔 ' + t + ' 〕━━━┓', '┃', ...l.map(x => '┃ ' + x), '┃', '┗━━━━━━━━━━━━━━━━━━━━━━━┛'].join('\n');
const TIT = '🚨 𝐄𝐕𝐄𝐍𝐓𝐎𝐒';
const ult = ts => { if (!ts) return '_ainda nenhum_'; const m = Math.max(1, Math.round((Date.now() - ts) / MIN)); return m >= 60 ? 'há ' + Math.floor(m / 60) + 'h ' + (m % 60) + 'min' : 'há ' + m + ' min'; };

function painel(db, from, adm, av) {
  const g = db[from] || {}, on = !!g.ativo;
  const l = [];
  if (av) l.push(av, '');
  l.push('📡 Status: ' + (on ? '🟢 *LIGADOS*' : '🔴 *DESLIGADOS*'));
  l.push('', 'Marque esta mensagem e', 'responda só o número:', '');
  l.push('1️⃣ 🔔 *Ligar* ' + (adm ? '' : '🔒 _só admin_'));
  l.push('2️⃣ 🔕 *Desligar* ' + (adm ? '' : '🔒 _só admin_'));
  l.push('3️⃣ 📋 *Ver status*', '', '⏳ _Você tem 3 minutos._');
  return box(TIT, l);
}
function status(db, from) {
  const g = db[from] || {}, on = !!g.ativo;
  const l = ['📡 Status: ' + (on ? '🟢 *LIGADOS*' : '🔴 *DESLIGADOS*'), '', '🚧 Blitz e encostamentos', '🕶️ Ladrões e assaltos', '🏦 Alarmes de banco e golpes', ''];
  l.push('🕒 Último evento: ' + ult(g.ultimoEvento));
  return box('📋 𝐒𝐓𝐀𝐓𝐔𝐒', l);
}

export async function eventosCmd(C) {
  const db = C.carregarJSON(FILE);
  const env = await C.sock.sendMessage(C.from, { text: painel(db, C.from, C.adm), mentions: [C.sender] }, { quoted: C.msg });
  estados.set(env.key.id, { dono: key(C.sender), adm: !!C.adm, exp: Date.now() + 3 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

export async function tratarEventos(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  estados.delete(stanzaId);
  const db = deps.carregarJSON(FILE);
  let out;
  if (t === '3') out = status(db, from);
  else if (!st.adm) out = box(TIT, ['🚫 Só admins podem ligar ou desligar.', '', '💡 Use a opção 3 pra ver o status.']);
  else if (t === '1') {
    db[from] = db[from] || {}; db[from].ativo = true; db[from].ultimoEvento = 0;
    deps.salvarJSON(FILE, db);
    out = box('🔔 𝐋𝐈𝐆𝐀𝐃𝐎𝐒', ['🟢 Eventos de rua *ligados*!', '', '🚧 Blitz e encostamentos', '🕶️ Ladrões e assaltos', '🏦 Alarmes de banco e golpes', '', '🔕 Pra parar: *!eventos* e opção 2']);
  } else {
    if (db[from]) db[from].ativo = false;
    deps.salvarJSON(FILE, db);
    out = box('🔕 𝐃𝐄𝐒𝐋𝐈𝐆𝐀𝐃𝐎𝐒', ['😴 A rua ficou tranquila.', 'Sem blitz, ladrões ou golpes.', '', '🔔 Ligar de novo: *!eventos* e opção 1']);
  }
  await sock.sendMessage(from, { text: out, mentions: [sender] }, { quoted: msg });
  return true;
}
