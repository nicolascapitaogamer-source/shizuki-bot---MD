import fs from 'fs';

const ARQ = 'shizuki_noticias.json';
const MIN = 60000, MAX = 100;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const barra = (v, m, n = 10) => { const c = Math.max(0, Math.min(n, Math.round(((v || 0) / m) * n))); return '▰'.repeat(c) + '▱'.repeat(n - c); };
const TAG = { crime: '🚨 CRIME', preso: '🚔 PRISÃO', tribunal: '⚖️ JUSTIÇA', emprego: '💼 EMPREGO', empresa: '🏢 NEGÓCIOS', vida: '🌴 CIDADE', faccao: '🏴 FACÇÃO', npc: '📡 PLANTÃO' };
const CRIMES = ['crime', 'preso', 'tribunal'];
const NPC = [
  '🏴 Seu Bololo reuniu o Morro e prometeu um fim de ano farto aos moradores.',
  '😈 Madame Maligna foi vista num carro blindado perto do centro. Ninguém quis comentar.',
  '💀 Don Kaos mandou recado: a DKC não aceita rivais na avenida principal.',
  '🤫 A Come Quieto segue sem deixar rastros. A polícia admite que está perdida.',
  '🌸 Rumor: Yurei, das Sombras de Sakura, foi vista nos telhados à noite.',
  '👮 Blitz da polícia fecha o acesso ao centro e prende 3 foragidos.',
  '🚒 Bombeiros controlam incêndio em galpão abandonado. Sem feridos.',
  '🚑 SAMU atende 12 ocorrências em apenas uma hora. Cidade agitada.',
  '📈 Comércio local aposta em movimento forte neste fim de semana.',
  '🕵️ Fontes dizem que uma grande facção prepara uma invasão nos próximos dias.',
  '🚓 Viaturas reforçam o patrulhamento depois de uma onda de furtos no bairro.',
  '🏦 Bancos do centro reforçam a segurança por causa de boatos de assalto.',
  '🌧️ Previsão de chuva forte à noite. A defesa civil pede atenção nas áreas de risco.',
  '📢 Prefeitura anuncia novas vagas de emprego e incentivo a pequenos empresários.',
  '🔥 Moradores relatam barulho de tiros perto do Morro. Polícia investiga.',
  '🛵 Entregadores fazem greve por mais segurança nas ruas da cidade.',
  '🧾 Receita intensifica a fiscalização em lojas e empresas da região.',
  '🎭 Criminosos usam máscaras em série de golpes. Polícia pede cuidado.'
];
let cache = null;
const carregar = () => {
  if (cache) return cache;
  try { cache = JSON.parse(fs.readFileSync(ARQ, 'utf8')); if (!Array.isArray(cache)) cache = []; } catch (e) { cache = []; }
  return cache;
};
const gravar = () => { try { fs.writeFileSync(ARQ, JSON.stringify(cache)); } catch (e) { console.log('[noticias]', e.message); } };
const ago = t => { const m = Math.floor((Date.now() - t) / MIN); return m < 1 ? 'agora mesmo' : m < 60 ? 'há ' + m + ' min' : m < 1440 ? 'há ' + Math.floor(m / 60) + ' h' : 'há ' + Math.floor(m / 1440) + ' d'; };
const hora = () => new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' •');

export function noticiar(tipo, a, frase, b) {
  try {
    const l = carregar();
    l.push({ t: Date.now(), k: tipo, a: a || null, b: b || null, f: String(frase || '') });
    while (l.length > MAX) l.shift();
    gravar();
  } catch (e) { console.log('[noticias]', e.message); }
}
globalThis.__noticiar = noticiar;

function movimento() {
  const l = carregar();
  const ult = [...l].reverse().find(x => x.k === 'npc');
  if (ult && Date.now() - ult.t < 20 * MIN) return;
  const n = rnd(1, 2);
  for (let i = 0; i < n; i++) {
    const f = NPC[rnd(0, NPC.length - 1)];
    if (!l.some(x => x.f === f && Date.now() - x.t < 90 * MIN)) noticiar('npc', null, f);
  }
}

function clima(l) {
  const n = l.filter(x => CRIMES.includes(x.k) && Date.now() - x.t < 60 * MIN).length;
  const pr = l.filter(x => x.k === 'preso' && Date.now() - x.t < 60 * MIN).length;
  const nome = n >= 9 ? '🟥 Caótica' : n >= 5 ? '🟧 Tensa' : n >= 2 ? '🟨 Agitada' : '🟩 Calma';
  return { n, pr, nome, b: barra(n, 10, 8) };
}

function montar(kind, jid, u) {
  movimento();
  const eu = key(jid), l = carregar();
  const meu = x => key(x.a) === eu || key(x.b) === eu;
  let f = l, tit = '🏙️ 𝐓𝐎𝐃𝐀𝐒 𝐀𝐒 𝐍𝐎𝐓𝐈́𝐂𝐈𝐀𝐒', n = 5;
  if (kind === 'cidade') n = 10;
  else if (kind === 'crime') { f = l.filter(x => CRIMES.includes(x.k)); tit = '🚨 𝐂𝐑𝐈𝐌𝐄𝐒 & 𝐏𝐎𝐋𝐈́𝐂𝐈𝐀'; n = 8; }
  else if (kind === 'eu') { f = l.filter(meu); tit = '🪞 𝐕𝐎𝐂𝐄̂ 𝐍𝐀 𝐌𝐈́𝐃𝐈𝐀'; n = 8; }
  const m = new Set();
  const fmt = x => {
    let s = x.f;
    if (x.a) { s = s.split('{a}').join('@' + key(x.a)); m.add(x.a); }
    if (x.b) { s = s.split('{b}').join('@' + key(x.b)); m.add(x.b); }
    return s;
  };
  const lista = f.slice(-n).reverse();
  const cap = lista[0];
  const resto = kind === 'home' ? lista.slice(1) : lista;
  const it = Math.min(100, (u && u.intelecto) || 0);
  const c = clima(l);
  const L = [];
  L.push('╔═══════════════════════╗', '║   📰 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐍𝐄𝐖𝐒', '║   _a voz da cidade_', '╚═══════════════════════╝');
  L.push('🔴 *AO VIVO* • ' + hora(), '');
  L.push('🌡️ *Clima da cidade:* ' + c.nome, '    ' + c.b + ' • 🚨 ' + c.n + ' crime(s) • 🚔 ' + c.pr + ' prisão(ões)', '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈');
  L.push('👤 *FICHA DO LEITOR*', '🧠 ' + barra(it, 100) + ' *' + it + '/100*');
  if (u && u.procurado) L.push('🚨 Procurado: *' + u.procurado + '*');
  L.push('🪞 Manchetes suas: *' + l.filter(meu).length + '*', '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈');
  if (kind === 'home' && cap) {
    L.push('🔥 *MANCHETE DO MOMENTO*', '', '❝ ' + fmt(cap) + ' ❞', '    ' + (TAG[cap.k] || '📰') + ' • 🕒 ' + ago(cap.t), '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈');
  }
  L.push(tit, '');
  if (!resto.length && !(kind === 'home' && cap)) L.push('😶 Nenhuma notícia por aqui ainda.', '');
  resto.forEach(x => L.push('▸ *' + (TAG[x.k] || '📰') + '* • 🕒 ' + ago(x.t), '   ' + fmt(x), ''));
  L.push('═════════════════════════', NUM[0] + ' 🏙️ *Cidade* (últimas 10)', NUM[1] + ' 🚨 *Crimes e polícia*', NUM[2] + ' 🪞 *Você nas notícias*', '',
    'Marque esta mensagem e', 'responda só o número:', '⏳ _Edição válida por 3 min._');
  return { txt: L.join('\n'), m: [...m] };
}

async function enviar(sock, from, msg, jid, kind, u) {
  const { txt, m } = montar(kind, jid, u);
  const env = await sock.sendMessage(from, { text: txt, mentions: m }, { quoted: msg });
  estados.set(env.key.id, { dono: key(jid), exp: Date.now() + 3 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

const pegaU = (shizukiUser, sender) => { try { return shizukiUser(sender) || {}; } catch (e) { return {}; } };

export async function abrirNoticias(sock, from, msg, sender, { shizukiUser }) {
  try { await enviar(sock, from, msg, sender, 'home', pegaU(shizukiUser, sender)); }
  catch (err) { console.log('[noticias]', err.stack); await sock.sendMessage(from, { text: '⚠️ Erro: ' + err.message }, { quoted: msg }); }
}

export async function tratarNoticias(sock, msg, from, sender, text, stanzaId, { shizukiUser }) {
  if (!stanzaId) return false;
  const S = estados.get(stanzaId);
  if (!S || key(sender) !== S.dono) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  try {
    estados.delete(stanzaId);
    if (Date.now() > S.exp) { await sock.sendMessage(from, { text: '⌛ Essa edição expirou. Use *!vernoticias* de novo.' }, { quoted: msg }); return true; }
    await enviar(sock, from, msg, sender, ['cidade', 'crime', 'eu'][Number(t) - 1], pegaU(shizukiUser, sender));
  } catch (err) { console.log('[noticias]', err.stack); await sock.sendMessage(from, { text: '⚠️ Erro: ' + err.message }, { quoted: msg }); }
  return true;
}
