import fs from 'fs';

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const tag = j => '@' + String(j).split('@')[0];
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣'];

const CAT = {
  fraco:    { mult: 0.7, prec: 0.95, emoji: '🟢', rotulo: 'fraco' },
  medio:    { mult: 1.0, prec: 0.85, emoji: '🟡', rotulo: 'médio' },
  especial: { mult: 1.5, prec: 0.70, emoji: '🔴', rotulo: 'especial' }
};
const catDe = a => CAT[norm(a && a.dano)] || CAT.medio;

const FALLBACK = [
  { nome: 'Investida', comando: 'investida', dano: 'fraco' },
  { nome: 'Golpe Forte', comando: 'golpeforte', dano: 'medio' },
  { nome: 'Ataque Especial', comando: 'especial', dano: 'especial' }
];

export function ataquesDe(poke) {
  let l = Array.isArray(poke.ataques) ? poke.ataques.filter(a => a && (a.comando || a.nome)) : [];
  if (!l.length) {
    try { const ap = JSON.parse(fs.readFileSync('./ataques_pokemon.json', 'utf8')); l = ap[poke.id] || []; } catch (e) {}
  }
  if (!l.length) l = FALLBACK;
  return l.slice(0, 4).map(a => ({ nome: a.nome || a.comando, comando: a.comando || norm(a.nome), dano: a.dano || 'medio' }));
}

function barra(hp, max) {
  const p = max > 0 ? Math.max(0, Math.min(1, hp / max)) : 0;
  const c = Math.round(p * 10);
  return '█'.repeat(c) + '░'.repeat(10 - c);
}
function corHp(hp, max) {
  const p = max > 0 ? hp / max : 0;
  return p > 0.5 ? '🟢' : p > 0.25 ? '🟡' : '🔴';
}
function card(jid, p, ativo) {
  return [
    `┃ ${ativo ? '▶️' : '⏸️'} 👤 ${tag(jid)}`,
    `┃ ${p.emo || '⚪'} *${p.nome}* • Nv.${p.nivel || 1}`,
    `┃ ${corHp(p.hp, p.hpMax)} [${barra(p.hp, p.hpMax)}] ${p.hp}/${p.hpMax}`
  ];
}

export function telaTurno(bt, log = '') {
  const vezJ = bt.vez === 1 ? bt.j1 : bt.j2;
  const at = bt.vez === 1 ? bt.p1 : bt.p2;
  const ataques = ataquesDe(at);
  const L = [];
  if (log) L.push(String(log).trimEnd(), '');
  L.push(`╭━━━〔 ⚔️ 𝐁𝐀𝐓𝐀𝐋𝐇𝐀 • 𝐓𝐔𝐑𝐍𝐎 ${bt.turno} 〕━━━╮`, '┃');
  L.push(...card(bt.j1, bt.p1, bt.vez === 1), '┃', '┃ 🆚', '┃');
  L.push(...card(bt.j2, bt.p2, bt.vez === 2), '┃');
  L.push('┃ ━━━━━━━━━━━━━━━━━━━', '┃');
  L.push(`┃ 🎯 *Vez de ${tag(vezJ)}* • ${at.nome}`, '┃', '┃ ⚡ *Ataques:*');
  ataques.forEach((a, i) => L.push(`┃ ${NUM[i]} *${a.nome}* ${catDe(a).emoji} _(${a.comando})_`));
  L.push('┃ 🛡️ *defender* • reduz o próximo dano', '┃');
  L.push('┃ 🟢 fraco: preciso • 🟡 médio • 🔴 especial: forte, mas arriscado', '┃');
  L.push('┃ ✍️ _Marque esta mensagem e responda com o número ou o nome do ataque._', '┃');
  L.push('╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯');
  return L.join('\n');
}

export async function enviarTurno(sock, from, bt, log, quoted, salvar) {
  const env = await sock.sendMessage(from, { text: telaTurno(bt, log), mentions: [bt.j1, bt.j2] }, { quoted });
  bt.msgTurno = env.key.id;
  salvar();
}

export async function processarAtaqueBatalha(sock, msg, from, sender, text, stanzaId, U) {
  if (!stanzaId) return false;
  const db = U.pokeBatalhaDB();
  const chave = U.chaveBatalha(from);
  const bt = db[chave];
  if (!bt || bt.fase !== 'luta' || !bt.msgTurno || stanzaId !== bt.msgTurno) return false;
  if (sender !== bt.j1 && sender !== bt.j2) return false;

  const vezJ = bt.vez === 1 ? bt.j1 : bt.j2;
  if (sender !== vezJ) {
    await sock.sendMessage(from, { text: `⏳ Calma! Agora é a vez de ${tag(vezJ)}.`, mentions: [vezJ] }, { quoted: msg });
    return true;
  }

  const entrada = norm(text);
  if (!entrada) return false;

  const atacante = bt.vez === 1 ? bt.p1 : bt.p2;
  const defensor = bt.vez === 1 ? bt.p2 : bt.p1;
  const defIdx = bt.vez === 1 ? 2 : 1;
  const ataques = ataquesDe(atacante);
  const salvar = () => { db[chave] = bt; U.salvarPokeBatalha(db); };
  const passarVez = () => { bt.vez = bt.vez === 1 ? 2 : 1; bt.turno += 1; };

  // DEFENDER
  if (entrada === 'defender') {
    bt.defendendo = bt.defendendo || {};
    bt.defendendo[bt.vez] = true;
    const log = `🛡️ ${tag(sender)} mandou *${atacante.nome}* se defender!\n💠 O próximo golpe recebido causa metade do dano.`;
    passarVez();
    await enviarTurno(sock, from, bt, log, msg, salvar);
    return true;
  }

  // ATAQUE (número, comando ou nome)
  let atk = null;
  if (/^[1-4]$/.test(entrada)) atk = ataques[parseInt(entrada, 10) - 1];
  if (!atk) atk = ataques.find(a => norm(a.comando) === entrada || norm(a.nome) === entrada);
  if (!atk) {
    const lista = ataques.map((a, i) => `┃ ${NUM[i]} *${a.nome}* _(${a.comando})_`).join('\n');
    await sock.sendMessage(from, {
      text: `╭━━━〔 ⚠️ 𝐀𝐓𝐀𝐐𝐔𝐄 𝐈𝐍𝐕𝐀́𝐋𝐈𝐃𝐎 〕━━━╮\n┃\n┃ ❌ *${atacante.nome}* não sabe usar isso!\n┃\n┃ 💡 *Ataques disponíveis:*\n${lista}\n┃ 🛡️ *defender*\n┃\n┃ ✍️ _Marque a mensagem do turno de novo._\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
    }, { quoted: msg });
    return true;
  }

  const cat = catDe(atk);
  let log = `🥊 ${tag(sender)} • *${atacante.nome}* usou *${atk.nome}*! ${cat.emoji}\n`;

  if (Math.random() > cat.prec) {
    log += `\n💨 ...mas errou o ataque!`;
  } else {
    let d = U.calcularDano(atacante, defensor);
    if (!Number.isFinite(d)) d = 10;
    d = Math.max(1, Math.floor(d * cat.mult));
    const crit = Math.random() < 0.10;
    if (crit) d = Math.floor(d * 1.5);
    let amortecido = false;
    if (bt.defendendo && bt.defendendo[defIdx]) {
      d = Math.max(1, Math.floor(d / 2));
      bt.defendendo[defIdx] = false;
      amortecido = true;
    }
    defensor.hp = Math.max(0, defensor.hp - d);
    log += `\n💥 Dano: *${d}*${crit ? ' ✨ *CRÍTICO!*' : ''}`;
    if (amortecido) log += `\n🛡️ A defesa amorteceu o golpe!`;
    log += `\n❤️ ${defensor.nome}: *${defensor.hp}/${defensor.hpMax}*`;
  }

  // FIM DA BATALHA
  if (defensor.hp <= 0) {
    const jV = bt.vez === 1 ? bt.j1 : bt.j2;
    const jP = bt.vez === 1 ? bt.j2 : bt.j1;
    const uV = U.pokeUser(jV);
    const uP = U.pokeUser(jP);
    uV.pokecoins += 50;
    uV.vitorias += 1;
    uP.derrotas += 1;
    const pokeV = uV.time.find(p => p.nome === atacante.nome);
    if (pokeV) U.ganharXp(pokeV, 80);
    const pokeP = uP.time.find(p => p.nome === defensor.nome);
    if (pokeP) {
      pokeP.ataque = Math.max(5, Math.floor(pokeP.ataque * 0.95));
      pokeP.defesa = Math.max(5, Math.floor(pokeP.defesa * 0.95));
      U.ajustarFelicidade(pokeP, -10);
    }
    U.salvarPokeUser(jV, uV);
    U.salvarPokeUser(jP, uP);
    delete db[chave];
    U.salvarPokeBatalha(db);

    const fim = [
      log, '',
      '╭━━━〔 🏆 𝐅𝐈𝐌 𝐃𝐀 𝐁𝐀𝐓𝐀𝐋𝐇𝐀 〕━━━╮', '┃',
      `┃ 🥇 *Vencedor:* ${tag(jV)}`,
      `┃ ${atacante.emo || '⚪'} *${atacante.nome}* • ${corHp(atacante.hp, atacante.hpMax)} [${barra(atacante.hp, atacante.hpMax)}] ${atacante.hp}/${atacante.hpMax}`, '┃',
      `┃ 💀 *Derrotado:* ${tag(jP)}`,
      `┃ ${defensor.emo || '⚪'} *${defensor.nome}* desmaiou...`, '┃',
      '┃ ━━━━━━━━━━━━━━━━━━━', '┃',
      '┃ 🎁 *Recompensas*',
      '┃ 💰 +50 Pokécoins',
      `┃ ⭐ +80 XP para *${atacante.nome}*`,
      '┃ 📉 Derrotado: -5% ataque/defesa e -10 felicidade', '┃',
      `┃ 🔁 *Turnos:* ${bt.turno}`, '┃',
      '╰━━━━━━━━━━━━━━━━━━━━━━━━━━━╯'
    ].join('\n');
    await sock.sendMessage(from, { text: fim, mentions: [jV, jP] }, { quoted: msg });
    return true;
  }

  passarVez();
  await enviarTurno(sock, from, bt, log, msg, salvar);
  return true;
}
