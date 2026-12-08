import fs from 'fs';
import { perderVida, vidaAtual, blocoVida } from './hospital.js';
const PENAS = { roubo: 20, assalto: 35, sequestro: 60, carro: 25, contrabando: 45, hack: 30, incendio: 70, golpe: 20 };
const NOME = { roubo: 'Roubo', assalto: 'Assalto', sequestro: 'Sequestro', carro: 'Furto de carro', contrabando: 'Contrabando', hack: 'Hackeamento', incendio: 'Incêndio criminoso', golpe: 'Golpe' };
const SOBE = { roubo: 12, assalto: 18, sequestro: 25, carro: 14, contrabando: 20, hack: 16, incendio: 28, golpe: 12 };
const POLICIAIS = ['Sgt. Tanaka', 'Cb. Oliveira', 'Ten. Matsuda', 'Sd. Ferreira', 'Insp. Kobayashi', 'Cb. Santos'];
const PROF = { baixo: '🟢 Baixo', medio: '🟡 Médio', alto: '🔴 Alto' };
const estado = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');

export function procuradoAtual(u) {
  const p = u.procurado || 0;
  const dt = (Date.now() - (u.procuradoEm || Date.now())) / 120000;
  return Math.max(0, Math.round(p - dt));
}
function subirProcurado(u, n) { u.procurado = Math.min(100, procuradoAtual(u) + n); u.procuradoEm = Date.now(); }
export function nivelProcurado(p) {
  if (p >= 80) return ['💀', 'Inimigo Público'];
  if (p >= 60) return ['🔴', 'Caçado'];
  if (p >= 40) return ['🟠', 'Perigoso'];
  if (p >= 20) return ['🟡', 'Suspeito'];
  return ['🟢', 'Fraco'];
}
export function barraProcurado(u) {
  const p = procuradoAtual(u);
  const n = Math.round(p / 10);
  const cores = ['🟩', '🟩', '🟩', '🟨', '🟨', '🟧', '🟧', '🟥', '🟥', '🟥'];
  return cores.map((c, i) => (i < n ? c : '⬛')).join('');
}
export function caixaProcurado(u) {
  return '╭━━━〔 🕵️ 𝐏𝐑𝐎𝐂𝐔𝐑𝐀𝐃𝐎 〕━━━╮\n┃\n' + blocoProcurado(u) + '\n┃\n┃ 🤫 Ninguém te viu... por enquanto.\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
}
export function blocoProcurado(u) {
  const p = procuradoAtual(u);
  const [ic, nome] = nivelProcurado(p);
  return '┃ 🔎 *Procurado*\n┃ ' + barraProcurado(u) + '\n┃ ' + ic + ' *' + nome + '* • ' + p + '%';
}
export function presoMin(u) {
  if (!u || !u.preso || !u.preso.ate) return 0;
  const r = u.preso.ate - Date.now();
  return r > 0 ? Math.ceil(r / 60000) : 0;
}
globalThis.__presoMin = presoMin;

function sortearPolicial() {
  const r = Math.random();
  const prof = r < 0.4 ? 'baixo' : r < 0.75 ? 'medio' : 'alto';
  return { prof, nome: POLICIAIS[Math.floor(Math.random() * POLICIAIS.length)] };
}
function calcPena(u, tipo, fator) {
  const reinc = (u.histPrisao || []).filter(x => Date.now() - x < 21600000).length;
  const mult = (1 + procuradoAtual(u) / 100) * (1 + 0.3 * reinc);
  return Math.min(240, Math.max(5, Math.round(PENAS[tipo] * fator * mult)));
}
export function prender(u, tipo, fator) {
  const min = calcPena(u, tipo, fator);
  u.histPrisao = (u.histPrisao || []).filter(x => Date.now() - x < 21600000).concat(Date.now());
  u.preso = { ate: Date.now() + min * 60000, fianca: min * 60, tipo };
  return min;
}

export async function crimeFinal({ sock, from, msg, sender, u, salvarShizuki, tipo, sucesso, ganho = 0, antes = null, resumo = null, mencoes = [] }) {
  subirProcurado(u, SOBE[tipo]);
  if (!sucesso) perderVida(u, 5 + Math.floor(Math.random() * 8));
  const chance = sucesso ? Math.min(90, 25 + procuradoAtual(u) * 0.4) : 100;
  if (Math.random() * 100 >= chance) { salvarShizuki(sender, u); return false; }
  const pol = sortearPolicial();
  const pena = calcPena(u, tipo, 0.6);
  const suborno = Math.min(5000, Math.max(100, Math.floor((u.reais || 0) * 0.3)));
  salvarShizuki(sender, u);
  const txt = `╭━━━〔 🚨 𝐏𝐎𝐋𝐈́𝐂𝐈𝐀! 🚨 〕━━━╮
┃
┃ 👮 *${pol.nome}* te pegou!
┃ 📋 Crime: *${NOME[tipo]}*${resumo ? '\n┃ ' + resumo : ''}
┃ 🎖️ Profissionalismo: *${PROF[pol.prof]}*
${blocoProcurado(u)}
┃
┃ Marque esta mensagem e
┃ responda só o número:
┃
┃ 1️⃣ 💵 *Subornar* (${R(suborno)})
┃ 2️⃣ 🙋 *Se render* (pena ${pena} min)
┃
┃ ⏳ _Você tem 5 minutos._
╰━━━━━━━━━━━━━━━━━━━━━━━━╯`;
  if (antes) await antes();
  const env = await sock.sendMessage(from, { text: txt, mentions: [sender].concat(mencoes) }, { quoted: msg });
  estado.set(key(sender), { kind: 'policia', msgId: env.key.id, tipo, pol, ganho, exp: Date.now() + 300000 });
  return true;
}

const FUGA_NOMES = ['A cela', 'O pátio', 'O muro'];
const FUGA = [
  [
    { cena: 'A cela está trancada e o guarda cochila na cadeira.', ops: [
      ['🔧', 'Serrar a grade', 40, 'A grade cedeu sem fazer barulho.', 'O barulho acordou o guarda!'],
      ['🎭', 'Fingir que passou mal', 55, 'O guarda abriu a cela pra ajudar e você passou por ele.', 'O guarda não caiu na história.'],
      ['🗝️', 'Roubar as chaves', 35, 'As chaves estavam ao seu alcance!', 'O guarda sentiu a sua mão e acordou.']
    ] },
    { cena: 'Troca de turno. Os guardas estão confusos.', ops: [
      ['🧺', 'Esconder no carrinho de roupa', 50, 'O carrinho rolou pra fora sem ninguém ver.', 'Um guarda mexeu na roupa e te achou.'],
      ['🔥', 'Causar um tumulto', 45, 'A confusão abriu um corredor livre.', 'O tumulto foi contido rápido demais.'],
      ['🤝', 'Subornar o carcereiro', 40, 'O carcereiro olhou pro outro lado.', 'O carcereiro te entregou.']
    ] }
  ],
  [
    { cena: 'O pátio está cheio e dois guardas vigiam.', ops: [
      ['👕', 'Roubar um uniforme', 45, 'Com o uniforme, ninguém te parou.', 'O uniforme era pequeno demais e chamou atenção.'],
      ['🏃', 'Correr pelas sombras', 35, 'Você cruzou o pátio sem ser visto.', 'Um holofote te pegou em cheio.'],
      ['🎲', 'Misturar na multidão', 55, 'Você sumiu no meio dos presos.', 'Um preso gritou o seu nome.']
    ] },
    { cena: 'Chove forte e a visão está ruim.', ops: [
      ['🌧️', 'Aproveitar a chuva', 55, 'A chuva escondeu cada passo seu.', 'Você escorregou na lama e fez barulho.'],
      ['🚚', 'Entrar no caminhão de entrega', 40, 'Você se escondeu entre as caixas.', 'O motorista olhou a carga e te viu.'],
      ['🪜', 'Escalar pela escada', 35, 'A escada te levou até o outro lado.', 'A escada quebrou com você em cima.']
    ] }
  ],
  [
    { cena: 'O muro é alto e os holofotes giram sem parar.', ops: [
      ['🧗', 'Escalar o muro', 35, 'Você passou pelo arame e pulou!', 'O arame te prendeu e os guardas chegaram.'],
      ['🚪', 'Forçar o portão', 30, 'O portão cedeu e você saiu correndo!', 'O alarme do portão disparou.'],
      ['🚗', 'Carro do comparsa', 50, 'O comparsa chegou na hora certa!', 'O comparsa não apareceu.']
    ] },
    { cena: 'Só falta o portão dos fundos.', ops: [
      ['📦', 'Esconder numa caixa de entrega', 45, 'A caixa te levou pra fora.', 'A caixa foi inspecionada.'],
      ['🔦', 'Esperar o holofote virar', 55, 'Você atravessou no ponto cego.', 'O holofote voltou mais rápido que o esperado.'],
      ['💥', 'Estourar o cadeado', 30, 'O cadeado quebrou sem barulho.', 'O estouro acordou a prisão inteira.']
    ] }
  ]
];
const riscoFuga = c => c >= 55 ? '🟢 baixo' : c >= 40 ? '🟡 médio' : '🔴 alto';

function caixaFuga(u, etapa, cen, antes) {
  const prog = [0, 1, 2].map(i => (i < etapa - 1 ? '🟩' : i === etapa - 1 ? '🟨' : '⬛')).join('');
  const ops = cen.ops.map((o, i) => '┃ ' + NUM[i] + ' ' + o[0] + ' *' + o[1] + '*\n┃     risco: ' + riscoFuga(o[2])).join('\n');
  return '╭━━━〔 🏃 𝐅𝐔𝐆𝐀 〕━━━╮\n┃\n┃ ⛓️ Faltam *' + presoMin(u) + ' min* de pena\n┃ 🧭 Etapa *' + etapa + '/3* • ' + FUGA_NOMES[etapa - 1] + '\n┃ ' + prog + '\n┃\n' +
    (antes ? '┃ ' + antes + '\n┃\n' : '') + '┃ ' + cen.cena + '\n┃\n┃ Marque esta mensagem e\n┃ responda só o número:\n┃\n' + ops +
    '\n┃\n┃ ⚠️ Errar = mais pena e perde vida\n┃ ⏳ _Você tem 5 minutos._\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
}

function caixaOcorr(titulo, linhas, u) {
  const preso = presoMin(u);
  const topo = ['╭━━━〔 ' + titulo + ' 〕━━━╮', '┃'].concat(linhas.map(l => '┃ ' + l));
  if (preso) topo.push('┃', '┃ ⏳ Pena: *' + preso + ' min*', '┃ 💵 Fiança: *' + R(u.preso.fianca) + '*');
  topo.push('┃', blocoProcurado(u));
  if (preso) topo.push('┃', blocoVida(u), '┃', '┃ 💡 *!cadeia* • *!fugir* • *!fianca*', '┃ 🤝 *!pagarfianca @você*');
  topo.push('╰━━━━━━━━━━━━━━━━━━━━━━━━╯');
  return topo.join('\n');
}

export function caixaPreso(u) {
  const f = u.preso ? u.preso.fianca : 0;
  const din = (u.reais || 0) >= f ? '┃ ✅ Você tem grana pra pagar!' : '┃ 💸 Faltam *' + R(f - (u.reais || 0)) + '* pra pagar a fiança';
  return [
    '╭━━━〔 🚔 𝐏𝐑𝐄𝐒𝐎 〕━━━╮', '┃',
    '┃ ⏳ Pena restante: *' + presoMin(u) + ' min*',
    '┃ 💵 Fiança: *' + R(f) + '*', din, '┃',
    blocoVida(u), '┃',
    '┃ 💡 *O que você pode fazer:*', '┃',
    '┃ 🧱 *!cadeia*', '┃     trabalhar, subornar, brigar, delatar...',
    '┃ 🏃 *!fugir*', '┃     fuga em 3 etapas (arriscada)',
    '┃ 💵 *!fianca*', '┃     paga e sai na hora',
    '┃ 🤝 *!pagarfianca @você*', '┃     peça pra um amigo pagar',
    '┃ 🏥 *!hp* • *!consulta* • *!internar*', '┃',
    '┃ 🚫 Crimes bloqueados até sair.',
    '╰━━━━━━━━━━━━━━━━━━━━━━━━╯'
  ].join('\n');
}

export async function abrirFuga(sock, from, msg, sender, u, salvarShizuki) {
  const dizer = t => sock.sendMessage(from, { text: t, mentions: [sender] }, { quoted: msg });
  if (!presoMin(u)) return dizer('✅ Você não está preso.');
  const falta = (u.fugaCd || 0) - Date.now();
  if (falta > 0) return dizer('🚨 Os guardas reforçaram a vigilância.\n⏳ Espere *' + Math.ceil(falta / 60000) + ' min* pra tentar fugir de novo.');
  if (vidaAtual(u) < 20) return dizer('🤕 Você está fraco demais pra fugir.\n💡 Cure-se: *!consulta* ou *!internar*');
  const cen = pick(FUGA[0]);
  const env = await sock.sendMessage(from, { text: caixaFuga(u, 1, cen, null), mentions: [sender] }, { quoted: msg });
  estado.set(key(sender), { kind: 'fuga', msgId: env.key.id, etapa: 1, cen, exp: Date.now() + 300000 });
}

async function resolverFuga(e, t, u, sender, resp, salvarShizuki) {
  if (!presoMin(u)) { await resp('✅ Você já está livre.'); return true; }
  const op = e.cen.ops[Number(t) - 1];
  let ch = op[2];
  if (vidaAtual(u) < 40) ch -= 10;
  if (procuradoAtual(u) >= 60) ch -= 10;
  ch = Math.max(5, Math.min(90, ch));
  if (Math.random() * 100 < ch) {
    if (e.etapa >= 3) {
      u.preso = null; subirProcurado(u, 15); u.fugaCd = 0; salvarShizuki(sender, u);
      await resp('╭━━━〔 🏃💨 𝐅𝐔𝐆𝐀 𝐏𝐄𝐑𝐅𝐄𝐈𝐓𝐀 〕━━━╮\n┃\n┃ ✅ ' + op[3] + '\n┃\n┃ 🎉 *Você escapou da cadeia!*\n┃ 🔎 O procurado subiu *+15%*\n┃\n' + blocoProcurado(u) + '\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯');
      return true;
    }
    const cen = pick(FUGA[e.etapa]);
    const env = await resp(caixaFuga(u, e.etapa + 1, cen, '✅ ' + op[3]));
    estado.set(key(sender), { kind: 'fuga', msgId: env.key.id, etapa: e.etapa + 1, cen, exp: Date.now() + 300000 });
    return true;
  }
  const min = 10 + 5 * e.etapa;
  const vd = 8 + 4 * e.etapa;
  u.preso.ate += min * 60000;
  u.preso.fianca += 300 + 300 * e.etapa;
  perderVida(u, vd);
  u.fugaCd = Date.now() + 3 * 60000;
  salvarShizuki(sender, u);
  await resp('╭━━━〔 🚨 𝐅𝐔𝐆𝐀 𝐅𝐀𝐋𝐇𝐎𝐔 〕━━━╮\n┃\n┃ ❌ ' + op[4] + '\n┃\n┃ ⛓️ *+' + min + ' min* de pena (faltam *' + presoMin(u) + ' min*)\n┃ 💵 Fiança subiu pra *' + R(u.preso.fianca) + '*\n┃ ❤️ *-' + vd + ' de vida*\n┃ ⏳ Nova tentativa em *3 min*\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯');
  return true;
}


export async function tratarOcorrencia(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  const e = estado.get(key(sender));
  if (/^[123]$/.test(String(text || '').trim())) console.log('[rua-dbg]', key(sender), 'estado:', e ? e.kind + '/' + e.ev : 'NENHUM', '| stanza:', stanzaId, '| esperado:', e && e.msgId);
  if (!e || !stanzaId || stanzaId !== e.msgId) return false;
  const t = String(text || '').trim();
  const ok = e.kind === 'policia' ? /^[12]$/.test(t) : /^[123]$/.test(t);
  if (!ok) return false;
  estado.delete(key(sender));
  const resp = x => sock.sendMessage(from, { text: x, mentions: [sender] }, { quoted: msg });
  if (Date.now() > e.exp) { await resp('⌛ Essa ocorrência expirou.'); return true; }
  const u = shizukiUser(sender);

  if (e.kind === 'rua') { try { await resolverRua(e, t, u, sender, resp, salvarShizuki); } catch (err) { console.log('[rua-resp]', err.stack); await resp('⚠️ Deu ruim nesse evento.'); } return true; }
  if (e.kind === 'fuga') return await resolverFuga(e, t, u, sender, resp, salvarShizuki);
  if (e.kind === 'fuga') {
    if (!presoMin(u)) { await resp('✅ Você já está livre.'); return true; }
    if (Number(t) === e.certa) {
      u.preso = null; subirProcurado(u, 10); salvarShizuki(sender, u);
      await resp('🏃💨 *Fuga perfeita!* Você escapou da cadeia.\n🔎 Seu procurado subiu.');
    } else {
      u.preso.ate += 15 * 60000; u.preso.fianca += 900; perderVida(u, 15); salvarShizuki(sender, u);
      await resp(`🚨 *Pegaram você na fuga!*\n⛓️ +15 min de pena (faltam *${presoMin(u)} min*).\n❤️ *-15 de vida*`);
    }
    return true;
  }

  if (t === '1') {
    const custo = Math.min(5000, Math.max(100, Math.floor((u.reais || 0) * 0.3)));
    const chance = e.pol.prof === 'baixo' ? 0.85 : e.pol.prof === 'medio' ? 0.35 : 0;
    if ((u.reais || 0) >= custo && Math.random() < chance) {
      u.reais -= custo; salvarShizuki(sender, u);
      await resp(caixaOcorr('💵 𝐒𝐔𝐁𝐎𝐑𝐍𝐎', ['✅ *Suborno aceito!*', '👮 ' + e.pol.nome + ' fingiu que não viu nada.', '💸 Você pagou *' + R(custo) + '*'], u));
      return true;
    }
    u.reais = Math.max(0, (u.reais || 0) - e.ganho);
    const min = prender(u, e.tipo, 1);
    salvarShizuki(sender, u);
    await resp(caixaOcorr('🚔 𝐒𝐔𝐁𝐎𝐑𝐍𝐎 𝐑𝐄𝐂𝐔𝐒𝐀𝐃𝐎', ['❌ ' + e.pol.nome + ' te algemou.', '⛓️ Pena de *' + min + ' min*', '💼 Dinheiro do crime confiscado'], u));
    return true;
  }
  u.reais = Math.max(0, (u.reais || 0) - e.ganho);
  const min = prender(u, e.tipo, 0.6);
  salvarShizuki(sender, u);
  await resp(caixaOcorr('🙋 𝐑𝐄𝐍𝐃𝐈𝐂̧𝐀̃𝐎', ['✅ *Você se rendeu.*', '📉 Pena reduzida: *' + min + ' min*', '💼 Dinheiro do crime confiscado'], u));
  return true;
}

// ═══ EVENTOS DE RUA ═══
const RUA_CHANCE = 0.35;
const RUA_CD_USER = 4 * 60000;
const RUA_CD_GRUPO = 2 * 60000;
const cdUserRua = new Map();
const cdGrupoRua = new Map();
const pick = a => a[Math.floor(Math.random() * a.length)];
const veiculosDe = u => (u.itens || []).filter(x => x && typeof x === 'object' && x.vida !== undefined && x.vida > 0);
const melhorVeiculo = u => veiculosDe(u).sort((a, b) => b.vida - a.vida)[0];
const chanceSuborno = prof => prof === 'baixo' ? 0.85 : prof === 'medio' ? 0.35 : 0;
const tirar = (u, v) => { const t = Math.min(Math.max(0, u.reais || 0), Math.max(0, Math.floor(v))); u.reais = (u.reais || 0) - t; return t; };
const pct = (u, p, min, max) => Math.max(min, Math.min(max, Math.floor((u.reais || 0) * p)));
const dar = (u, v) => { u.reais = (u.reais || 0) + v; return v; };
const baixarProcurado = (u, n) => { u.procurado = Math.max(0, procuradoAtual(u) - n); u.procuradoEm = Date.now(); };
function premioAjuda(u) {
  u.ajudasPolicia = (u.ajudasPolicia || 0) + 1;
  const n = u.ajudasPolicia;
  if (n % 5 !== 0) return `\n🏅 Ajudas à polícia: *${n}* (bônus a cada 5)`;
  const b = dar(u, 5000);
  return `\n🏅 *Policial honorário!* ${n} ajudas: bônus de *${R(b)}*.`;
}
const NUM = ['1️⃣', '2️⃣', '3️⃣'];

function caixa(titulo, linhas, ops) {
  return `╭━━━〔 ${titulo} 〕━━━╮\n┃\n` + linhas.map(l => `┃ ${l}`).join('\n') +
    `\n┃\n┃ Marque esta mensagem e\n┃ responda só o número:\n┃\n` +
    ops.map((o, i) => `┃ ${NUM[i]} ${o}`).join('\n') +
    `\n┃\n┃ ⏳ _Você tem 5 minutos._\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯`;
}

export async function sortearRua(sock, msg, from, sender, text, prefixo, { shizukiUser, salvarShizuki }) {
  try {
    const t = String(text || '').trim();
    if (!t || t.length < 3 || t.startsWith(prefixo)) return false;
    if (msg.message?.extendedTextMessage?.contextInfo?.stanzaId) return false;
    if (Math.random() > RUA_CHANCE) return false;
    try { if (!JSON.parse(fs.readFileSync('./shizuki_eventos.json', 'utf8'))[from]?.ativo) return false; } catch (e) { return false; }
    const k = key(sender);
    const pend = estado.get(k);
    if (pend && Date.now() < pend.exp) return false;
    const agora = Date.now();
    if (agora - (cdUserRua.get(k) || 0) < RUA_CD_USER) return false;
    if (agora - (cdGrupoRua.get(from) || 0) < RUA_CD_GRUPO) return false;
    const u = shizukiUser(sender);
    if (!u || presoMin(u)) return false;

    const pr = procuradoAtual(u);
    const vs = veiculosDe(u);
    const gasto = vs.some(v => v.vida < 60);
    const pesos = [['ladrao', 2], ['achado', 1]];
    if (vs.length) { pesos.push(['baliza', 3]); pesos.push(['encosta', 1 + pr / 20 + (gasto ? 3 : 0)]); pesos.push(['sequestro', 1]); }
    if (pr >= 40) pesos.push(['abordagem', pr / 15]);
    if (pr < 60) pesos.push(['assalto_pm', 2.5]);
    for (const x of EXTRAS) { try { if (x.ok(u, { pr, vs })) pesos.push([x.id, x.peso]); } catch (e) {} }
    let r = Math.random() * pesos.reduce((s, p) => s + p[1], 0), ev = 'ladrao';
    for (const [nome, peso] of pesos) { if (r < peso) { ev = nome; break; } r -= peso; }

    const pol = sortearPolicial();
    const v = melhorVeiculo(u);
    const tag = `@${sender.split('@')[0]}`;
    let txt, extra = {};
    const X = EXTRAS.find(x => x.id === ev);
    if (X) { txt = X.caixa(tag, pol, extra, u); }
    else if (ev === 'baliza') {
      txt = caixa('🚧 𝐁𝐋𝐈𝐓𝐙 🚧', [
        pick([`${tag}, uma blitz fechou a rua`, `${tag}, a lanterna do guarda bateu no seu para-brisa`, `${tag}, cone na pista e apito no ar`]),
        `🚗 ${v.emoji || '🚗'} *${v.nome}* (${v.vida}%)`,
        `👮 ${pol.nome} (${PROF[pol.prof]})`,
        pick(['"Documento e sorriso, por favor."', '"Já bebeu hoje? Só água vale."', '"Isso aí é carro ou carroça?"']),
        '🎁 Motorista exemplar pode ganhar prêmio'
      ], ['📄 *Obedecer*', '💵 *Subornar*', '💨 *Furar a blitz*']);
    } else if (ev === 'encosta') {
      const motivo = gasto ? pick(['seu veículo tá soltando fumaça', 'a lanterna tá piscando igual boate', 'o escapamento acordou o bairro'])
        : pick(['você passou devagar demais, suspeito', 'denúncia anônima de um pombo', 'rotina de fiscalização']);
      txt = caixa('🚓 𝐄𝐍𝐂𝐎𝐒𝐓𝐀𝐌𝐄𝐍𝐓𝐎 🚓', [
        `${tag}, a sirene ligou atrás de você`,
        `👮 ${pol.nome} (${PROF[pol.prof]})`,
        `📋 Motivo: ${motivo}`,
        `🔎 Procurado: ${pr}%`
      ], ['🛑 *Encostar*', '💵 *Subornar*', '🏎️ *Acelerar* (perseguição)']);
      extra.motivo = motivo; extra.gasto = gasto;
    } else if (ev === 'abordagem') {
      txt = caixa('👮 𝐀𝐁𝐎𝐑𝐃𝐀𝐆𝐄𝐌 👮', [
        `${tag}, um policial te reconheceu na rua`,
        `👮 ${pol.nome} (${PROF[pol.prof]})`,
        `🔎 Procurado: ${pr}%`,
        pick(['"Esse rosto tá no cartaz, né?"', '"Você é a cara do retrato falado."'])
      ], ['🪪 *Se identificar*', '💵 *Subornar*', '🏃 *Correr*']);
    } else if (ev === 'assalto_pm') {
      const bandido = pick(['Cara de Gato', 'Tonho Relâmpago', 'Madame Furtiva', 'Bino Sem-Freio']);
      const vitima = pick(['uma senhora com sacola de pão', 'um entregador de pizza', 'um tiozinho do bingo', 'um turista perdido']);
      txt = caixa('🚨 𝐀𝐒𝐒𝐀𝐋𝐓𝐎 𝐄𝐌 𝐀𝐍𝐃𝐀𝐌𝐄𝐍𝐓𝐎 🚨', [
        `${tag}, *${bandido}* está assaltando ${vitima}!`,
        `👮 ${pol.nome}: "Civil, preciso de ajuda!"`,
        '🏅 Ajudar a polícia rende recompensa'
      ], ['🚔 *Perseguir o bandido*', '📞 *Ligar pro 190*', '😈 *Entrar no assalto*']);
      extra.bandido = bandido; extra.vitima = vitima;
    } else if (ev === 'sequestro') {
      const bandidos = pick(['dois encapuzados', 'um trio de motoqueiros', 'uma van preta suspeita']);
      txt = caixa('🚗 𝐒𝐄𝐐𝐔𝐄𝐒𝐓𝐑𝐎-𝐑𝐄𝐋𝐀̂𝐌𝐏𝐀𝐆𝐎 🚗', [
        `${tag}, ${bandidos} bloquearam seu carro!`,
        `🚗 ${v.emoji || '🚗'} *${v.nome}* (${v.vida}%)`,
        '"Desce devagar e ninguém se machuca."'
      ], ['🏎️ *Atropelar a barreira*', '💸 *Pagar o resgate*', '📞 *Ligar pro 190 escondido*']);
      extra.bandidos = bandidos;
    } else if (ev === 'achado') {
      const dono = pick(['Seu Haruto', 'Dona Marlene', 'o Kenji', 'a Bia da padaria']);
      txt = caixa('👛 𝐂𝐀𝐑𝐓𝐄𝐈𝐑𝐀 𝐍𝐎 𝐂𝐇𝐀̃𝐎 👛', [
        `${tag}, você achou uma carteira recheada!`,
        `📇 Documento: *${dono}*`,
        pick(['Ninguém na rua viu nada...', 'Tem uma câmera piscando num poste.'])
      ], ['🤝 *Devolver ao dono*', '🤫 *Ficar com ela*', '🏛️ *Entregar na delegacia*']);
      extra.dono = dono;
    } else {
      const ladrao = pick(['Zé Pilantra', 'Mão-de-Seda', 'Dona Gatuna', 'Ratinho do Beco', 'Sombra Fina']);
      txt = caixa('🕶️ 𝐋𝐀𝐃𝐑𝐀̃𝐎 𝐍𝐀 𝐑𝐔𝐀 🕶️', [
        `${tag}, *${ladrao}* surgiu do nada`,
        pick(['"Passa a carteira, sem gracinha."', '"Isso é um assalto, mas educado."', '"Perdi o emprego, ajuda aí."'])
      ], ['🥊 *Reagir*', '🙌 *Entregar*', '🏃 *Correr*']);
      extra.ladrao = ladrao;
    }
    const env = await sock.sendMessage(from, { text: txt, mentions: [sender] }, { quoted: msg });
    estado.set(k, { kind: 'rua', ev, msgId: env.key.id, pol, exp: Date.now() + 300000, ...extra });
    cdUserRua.set(k, Date.now());
    cdGrupoRua.set(from, Date.now());
    return true;
  } catch (err) { console.log('[rua]', err.stack); return false; }
}

async function resolverRua(e, t, u, sender, resp, salvarShizuki) {
  const op = Number(t);
  const pol = e.pol;
  const v = melhorVeiculo(u);
  const pr = procuradoAtual(u);
  const bonus = Math.min(0.2, (u.ajudasPolicia || 0) * 0.02);
  const multa = pct(u, 0.08, 150, 8000);
  const desgaste = n => { if (v) v.vida = Math.max(0, v.vida - n); };
  const fim = txt => { salvarShizuki(sender, u); return resp(txt); };
  const pegar = (fator, titulo, tipo = 'roubo') => {
    const min = prender(u, tipo, fator);
    return fim(`${titulo}\n⛓️ Pena: *${min} min* | 💰 Fiança: *${R(u.preso.fianca)}*\n💡 !fianca | !fugir`);
  };
  const subornar = () => {
    const custo = pct(u, 0.2, 100, 20000);
    if ((u.reais || 0) >= custo && Math.random() < chanceSuborno(pol.prof)) {
      u.reais -= custo;
      return fim(`💵 *Suborno aceito!*\n👮 ${pol.nome} olhou pro lado e assobiou.\n💸 Você pagou *${R(custo)}*.`);
    }
    const pago = tirar(u, multa * 2); subirProcurado(u, 5);
    return fim(`🚫 *Suborno recusado!*\n👮 ${pol.nome}: "Tentando me comprar? Multa em dobro."\n💸 Você pagou *${R(pago)}* | 🔎 Procurado +5.`);
  };

  const X = EXTRAS.find(x => x.id === e.ev);
  if (X) return X.resolve({ e, op, u, pol, v, pr, bonus, multa, fim, pegar, subornar, desgaste });

  if (e.ev === 'baliza') {
    if (op === 1) {
      if (pr >= 50) return pegar(0.6, `📄 *Você obedeceu...* mas o sistema piscou vermelho.\n👮 ${pol.nome}: "Procurado, né?"`);
      if (pr < 20 && v && v.vida >= 60) {
        if (Math.random() < 0.5) {
          const g = dar(u, pct(u, 0.02, 300, 6000));
          return fim(`🌟 *Motorista exemplar!*\n👮 ${pol.nome} bateu continência e te deu *${R(g)}* de prêmio de segurança.`);
        }
        return fim(`📄 *Documentos em dia!*\n👮 ${pol.nome} te liberou sem multa. Passou liso.`);
      }
      const pago = tirar(u, multa);
      return fim(`📄 *Você obedeceu.*\n👮 ${pol.nome} multou em *${R(pago)}* e te liberou.`);
    }
    if (op === 2) return subornar();
    if (Math.random() < 0.25 + (v ? v.vida : 0) / 200) {
      subirProcurado(u, 10); desgaste(10);
      return fim('💨 *Furou a blitz!* O guarda ficou só olhando a poeira.\n🔎 Procurado +10 | 🔧 Veículo -10% de vida.');
    }
    desgaste(15);
    return pegar(0.6, `🚨 *A blitz te cercou!* ${pol.nome} te algemou no capô.\n🔧 Veículo -15% de vida.`);
  }

  if (e.ev === 'encosta') {
    if (op === 1) {
      if (pr >= 50) return pegar(0.6, `🛑 *Você encostou.*\n👮 ${pol.nome} checou seu nome no sistema e sorriu.`);
      if (!e.gasto && pr < 30 && v && Math.random() < 0.35) {
        v.vida = Math.min(100, v.vida + 15);
        return fim(`🛑 *Você encostou.*\n👮 ${pol.nome} gostou de você e deu um *vale-reparo* de mecânico.\n🔧 Veículo +15% de vida.`);
      }
      const pago = tirar(u, multa);
      return fim(`🛑 *Você encostou.*\n👮 ${pol.nome} te multou por *${R(pago)}* (${e.motivo}) e liberou.`);
    }
    if (op === 2) return subornar();
    if (Math.random() < 0.3 + (v ? v.vida : 0) / 250) {
      subirProcurado(u, 12); desgaste(15);
      return fim('🏎️💨 *Perseguição!* Você sumiu numa curva fechada.\n🔎 Procurado +12 | 🔧 Veículo -15% de vida.');
    }
    desgaste(20);
    return pegar(0.6, '🚨 *O motor engasgou!* A viatura te alcançou.\n🔧 Veículo -20% de vida.', 'assalto');
  }

  if (e.ev === 'abordagem') {
    if (op === 1) {
      if (Math.random() < pr / 120) return pegar(0.6, `🪪 *Você se identificou.*\n👮 ${pol.nome}: "Ah, é você mesmo."`);
      const g = dar(u, pct(u, 0.01, 200, 3000));
      return fim(`🪪 *Você se identificou.*\n👮 ${pol.nome} confundiu você com outra pessoa e pagou *${R(g)}* de indenização. Sorte!`);
    }
    if (op === 2) return subornar();
    if (Math.random() < 0.45) {
      subirProcurado(u, 8);
      return fim('🏃💨 *Você correu!* Pulou muro, cerca e um cachorro.\n🔎 Procurado +8.');
    }
    return pegar(0.8, '🏃 *Tropeçou numa lixeira!* O policial te alcançou.');
  }

  if (e.ev === 'assalto_pm') {
    if (op === 1) {
      if (Math.random() < 0.55 + bonus) {
        const g = dar(u, pct(u, 0.08, 1000, 40000)); baixarProcurado(u, 8);
        return fim(`🚔 *Bandido capturado!*\nVocê derrubou *${e.bandido}* com um carrinho de supermercado.\n💰 Recompensa: *${R(g)}* | 🔎 Procurado -8${premioAjuda(u)}`);
      }
      const pago = tirar(u, pct(u, 0.02, 100, 5000));
      return fim(`🥴 *Você caiu na perseguição.*\n${e.bandido} escapou e você pagou *${R(pago)}* de pronto-socorro.`);
    }
    if (op === 2) {
      const g = dar(u, pct(u, 0.02, 500, 8000)); baixarProcurado(u, 3);
      return fim(`📞 *Denúncia certeira!*\nA viatura chegou e prendeu *${e.bandido}*.\n💰 Recompensa: *${R(g)}* | 🔎 Procurado -3${premioAjuda(u)}`);
    }
    if (Math.random() < 0.5) {
      const g = dar(u, pct(u, 0.12, 1500, 50000)); subirProcurado(u, 20);
      return fim(`😈 *Você entrou no assalto!*\nA divisão rendeu *${R(g)}*, mas as câmeras viram tudo.\n🔎 Procurado +20`);
    }
    return pegar(0.6, `🚨 *A viatura chegou na hora errada!*\n👮 ${pol.nome} te algemou junto com ${e.bandido}.`, 'assalto');
  }

  if (e.ev === 'sequestro') {
    if (op === 1) {
      if (Math.random() < 0.3 + (v ? v.vida : 0) / 250) {
        const g = dar(u, pct(u, 0.04, 800, 20000)); desgaste(20); baixarProcurado(u, 5);
        return fim(`🏎️💥 *Furou a barreira!* ${e.bandidos} ficaram para trás.\n👮 A polícia elogiou e pagou *${R(g)}*.\n🔧 Veículo -20% | 🔎 Procurado -5`);
      }
      const pago = tirar(u, pct(u, 0.15, 500, 30000)); desgaste(25);
      return fim(`💥 *Bateu na barreira!* Eles levaram *${R(pago)}* de resgate.\n🔧 Veículo -25% de vida.`);
    }
    if (op === 2) {
      const pago = tirar(u, pct(u, 0.08, 300, 15000));
      return fim(`💸 *Resgate pago.* ${e.bandidos} sumiram com *${R(pago)}*.\n😮‍💨 Pelo menos saiu inteiro.`);
    }
    if (Math.random() < 0.6 + bonus) {
      const g = dar(u, pct(u, 0.1, 1500, 40000));
      return fim(`📞 *Ligou escondido e deu certo!*\nA polícia prendeu ${e.bandidos} em flagrante.\n💰 Recompensa: *${R(g)}*${premioAjuda(u)}`);
    }
    const pago = tirar(u, pct(u, 0.12, 400, 25000)); desgaste(15);
    return fim(`📵 *Te viram ligando!* Levaram *${R(pago)}* e deram um tapa no capô.\n🔧 Veículo -15% de vida.`);
  }

  if (e.ev === 'achado') {
    if (op === 1) {
      const g = dar(u, pct(u, 0.03, 300, 8000)); baixarProcurado(u, 5);
      return fim(`🤝 *Você devolveu!* ${e.dono} chorou de alegria e deu *${R(g)}* de recompensa.\n🔎 Procurado -5`);
    }
    if (op === 2) {
      if (Math.random() < 0.5) {
        const g = dar(u, pct(u, 0.04, 400, 10000));
        return fim(`🤫 *Ninguém viu!* Tinha *${R(g)}* na carteira.`);
      }
      const pago = tirar(u, multa); subirProcurado(u, 8);
      return fim(`📸 *Era isca da polícia!*\nVocê perdeu *${R(pago)}* de multa.\n🔎 Procurado +8`);
    }
    const g = dar(u, pct(u, 0.02, 300, 6000)); baixarProcurado(u, 10);
    return fim(`🏛️ *Entregue na delegacia!*\n👮 ${pol.nome} agradeceu e pagou *${R(g)}*.\n🔎 Procurado -10${premioAjuda(u)}`);
  }

  const amt = pct(u, 0.1, 100, 20000);
  if (op === 1) {
    if (Math.random() < 0.45 + bonus) {
      const g = dar(u, pct(u, 0.06, 500, 25000));
      return fim(`🥊 *Você reagiu e deu certo!*\n${e.ladrao} fugiu sem a sandália e deixou *${R(g)}* pra trás.\n🏅 A polícia ainda pagou recompensa pela captura.`);
    }
    const pago = tirar(u, amt * 2);
    return fim(`🥊 *Você reagiu... e apanhou.*\n${e.ladrao} levou *${R(pago)}* e ainda riu.`);
  }
  if (op === 2) {
    const pago = tirar(u, Math.floor(amt * 0.5));
    return fim(`🙌 *Você entregou.*\n${e.ladrao} agradeceu com educação e levou *${R(pago)}*.`);
  }
  if (Math.random() < 0.5) return fim(`🏃💨 *Você correu!* ${e.ladrao} desistiu cansado, sem levar nada.`);
  const pago = tirar(u, amt);
  return fim(`🏃 *Não deu pra correr.* ${e.ladrao} te alcançou e levou *${R(pago)}*.`);
}

// ═══ EVENTOS EXTRAS ═══
const EXTRAS = [
  { id: 'bicho', peso: 1.5, ok: () => true,
    caixa: (tag, pol, x) => { x.banca = pick(['Seu Beto', 'Tia Zefa', 'Careca do Bicho']);
      return caixa('🎰 𝐁𝐀𝐍𝐂𝐀 𝐃𝐎 𝐁𝐈𝐂𝐇𝐎 🎰', [`${tag}, tem uma banca clandestina na esquina`, `🎲 Dono: *${x.banca}*`, '"Palpite quente, aposta rápida!"'], ['🎲 *Apostar*', '📞 *Denunciar*', '🚶 *Ignorar*']); },
    resolve: ({ e, op, u, pol, fim, pegar }) => {
      if (op === 1) {
        if (Math.random() < 0.1) return pegar(0.5, `🚨 *Batida policial!* ${pol.nome} caiu em cima da banca de ${e.banca} e te levou junto.`);
        if (Math.random() < 0.4) { const g = dar(u, pct(u, 0.05, 300, 15000)); return fim(`🦁 *Deu leão!* Você acertou o palpite e levou *${R(g)}*.`); }
        const p = tirar(u, pct(u, 0.03, 100, 8000)); return fim(`🐸 *Deu sapo.* ${e.banca} ficou com *${R(p)}*.`);
      }
      if (op === 2) { const g = dar(u, pct(u, 0.03, 400, 10000)); baixarProcurado(u, 4); return fim(`📞 *Denúncia anônima!* A banca foi fechada.\n💰 Recompensa: *${R(g)}* | 🔎 Procurado -4${premioAjuda(u)}`); }
      return fim(`🚶 *Você ignorou.* ${e.banca} resmungou e voltou a gritar palpite.`);
    } },
  { id: 'cao', peso: 1.5, ok: () => true,
    caixa: (tag) => caixa('🐕 𝐂𝐀𝐂𝐇𝐎𝐑𝐑𝐎 𝐏𝐄𝐑𝐃𝐈𝐃𝐎 🐕', [`${tag}, um cachorro de raça te seguiu até aqui`, 'Ele tem coleira com telefone...', 'Parece muito valioso.'], ['🤝 *Devolver*', '💰 *Vender*', '🚶 *Ignorar*']),
    resolve: ({ op, u, fim }) => {
      if (op === 1) { const g = dar(u, pct(u, 0.02, 200, 5000)); baixarProcurado(u, 3); return fim(`🤝 *Devolvido!* O dono chorou e deu *${R(g)}* de achado e perdido.\n🔎 Procurado -3`); }
      if (op === 2) {
        if (Math.random() < 0.5) { const g = dar(u, pct(u, 0.04, 400, 10000)); return fim(`💰 *Vendido!* Um colecionador pagou *${R(g)}*.`); }
        const p = tirar(u, pct(u, 0.06, 300, 10000)); subirProcurado(u, 6); return fim(`📸 *Era o cão de uma delegada!*\nMulta de *${R(p)}* por apropriação.\n🔎 Procurado +6`);
      }
      return fim('🚶 *Você ignorou.* O cachorro suspirou e foi atrás de outro.');
    } },
  { id: 'banco', peso: 1.5, ok: (u, c) => c.pr < 60,
    caixa: (tag, pol, x) => { x.bandidos = pick(['três mascarados', 'um bando de palhaços', 'dois irmãos atrapalhados']);
      return caixa('🏦 𝐀𝐋𝐀𝐑𝐌𝐄 𝐃𝐄 𝐁𝐀𝐍𝐂𝐎 🏦', [`${tag}, o alarme do banco disparou!`, `🔫 ${x.bandidos} estão lá dentro`, `👮 ${pol.nome}: "Quem for corajoso, apareça!"`], ['🦸 *Entrar de herói*', '📞 *Ligar pro 190*', '😈 *Aproveitar o caos*']); },
    resolve: ({ e, op, u, pol, pegar, fim, bonus }) => {
      if (op === 1) {
        if (Math.random() < 0.5 + bonus) { const g = dar(u, pct(u, 0.1, 1500, 50000)); baixarProcurado(u, 10); return fim(`🦸 *Herói do dia!* Você rendeu ${e.bandidos}.\n💰 Recompensa: *${R(g)}* | 🔎 Procurado -10${premioAjuda(u)}`); }
        const p = tirar(u, pct(u, 0.03, 200, 8000)); return fim(`🥴 *Você escorregou no piso molhado.* ${e.bandidos} fugiram e você pagou *${R(p)}* de curativo.`);
      }
      if (op === 2) { const g = dar(u, pct(u, 0.03, 600, 12000)); return fim(`📞 *Ligação salvadora!* A polícia cercou o banco.\n💰 Recompensa: *${R(g)}*${premioAjuda(u)}`); }
      if (Math.random() < 0.5) { const g = dar(u, pct(u, 0.15, 2000, 60000)); subirProcurado(u, 25); return fim(`😈 *No meio da confusão você pegou uma sacola!*\n💰 *${R(g)}*, mas as câmeras te pegaram.\n🔎 Procurado +25`); }
      return pegar(0.8, `🚨 *${pol.nome} te viu com a mão na massa!*`, 'assalto');
    } },
  { id: 'reboque', peso: 1.5, ok: (u) => veiculosDe(u).length > 0,
    caixa: (tag, pol, x, u) => { const v = melhorVeiculo(u);
      return caixa('🚙 𝐂𝐀𝐑𝐑𝐎 𝐐𝐔𝐄𝐁𝐑𝐀𝐃𝐎 🚙', [`${tag}, um carro enguiçou na pista`, `🚗 O seu: ${v.emoji || '🚗'} *${v.nome}* (${v.vida}%)`, 'O motorista acena desesperado.'], ['🪢 *Rebocar*', '💵 *Cobrar pelo reboque*', '🚶 *Passar direto*']); },
    resolve: ({ op, u, fim, desgaste }) => {
      if (op === 1) { const g = dar(u, pct(u, 0.02, 300, 6000)); desgaste(5); baixarProcurado(u, 2); return fim(`🪢 *Rebocou!* O motorista deu *${R(g)}* de gorjeta.\n🔧 Veículo -5% | 🔎 Procurado -2`); }
      if (op === 2) {
        if (Math.random() < 0.5) { const g = dar(u, pct(u, 0.04, 400, 9000)); desgaste(5); return fim(`💵 *Negócio fechado!* Você cobrou *${R(g)}* pelo reboque.\n🔧 Veículo -5%`); }
        return fim('😤 *O motorista xingou, chamou o guincho e você perdeu a viagem.*');
      }
      return fim('🚶 *Você passou direto.* Karma pendente.');
    } },
  { id: 'artista', peso: 1.2, ok: () => true,
    caixa: (tag) => caixa('🎤 𝐀𝐑𝐓𝐈𝐒𝐓𝐀 𝐃𝐄 𝐑𝐔𝐀 🎤', [`${tag}, um artista toca na calçada`, 'A plateia está animada.', '"Quem quer subir e cantar comigo?"'], ['💸 *Dar gorjeta*', '🎶 *Batalha de rima*', '🚶 *Passar*']),
    resolve: ({ op, u, fim }) => {
      if (op === 1) {
        const p = tirar(u, pct(u, 0.005, 50, 1000));
        if (Math.random() < 0.3) { const g = dar(u, pct(u, 0.05, 500, 15000)); return fim(`💸 *Gorjeta de *${R(p)}*...*\nEra um famoso incógnito e te deu *${R(g)}* de volta!`); }
        return fim(`💸 *Você deu *${R(p)}*.* O artista dedicou uma música a você.`);
      }
      if (op === 2) {
        if (Math.random() < 0.5) { const g = dar(u, pct(u, 0.03, 300, 9000)); return fim(`🎶 *Você destruiu na rima!* A plateia jogou *${R(g)}* no chapéu pra você.`); }
        const p = tirar(u, pct(u, 0.02, 100, 5000)); return fim(`🎶 *Rima fraca...* A plateia vaiou e você pagou *${R(p)}* pelo vexame.`);
      }
      return fim('🚶 *Você passou.* O artista cantou "volta aqui" pra você.');
    } },
  { id: 'pacote', peso: 1.2, ok: () => true,
    caixa: (tag) => caixa('📦 𝐏𝐀𝐂𝐎𝐓𝐄 𝐌𝐈𝐒𝐓𝐄𝐑𝐈𝐎𝐒𝐎 📦', [`${tag}, tem um pacote sem remetente no banco da praça`, 'Está meio quentinho e faz barulho.'], ['📬 *Abrir*', '👮 *Entregar à polícia*', '🚶 *Deixar lá*']),
    resolve: ({ op, u, fim }) => {
      if (op === 1) {
        const r = Math.random();
        if (r < 0.4) { const g = dar(u, pct(u, 0.05, 400, 12000)); return fim(`📬 *Jackpot!* Tinha *${R(g)}* dentro.`); }
        if (r < 0.7) return fim('📬 *Era só um bolo de aniversário esquecido.* Pelo menos estava gostoso.');
        const p = tirar(u, pct(u, 0.04, 300, 8000)); subirProcurado(u, 8); return fim(`📸 *Pegadinha da polícia!*\nMulta de *${R(p)}*.\n🔎 Procurado +8`);
      }
      if (op === 2) { const g = dar(u, pct(u, 0.02, 300, 6000)); baixarProcurado(u, 6); return fim(`👮 *Entregue!* Era evidência de um caso.\n💰 Recompensa: *${R(g)}* | 🔎 Procurado -6${premioAjuda(u)}`); }
      return fim('🚶 *Você deixou lá.* Um pombo bicou o pacote e ficou tonto.');
    } },
  { id: 'racha', peso: 1.5, ok: (u) => veiculosDe(u).length > 0,
    caixa: (tag, pol, x, u) => { const v = melhorVeiculo(u);
      return caixa('🏁 𝐑𝐀𝐂𝐇𝐀 𝐂𝐋𝐀𝐍𝐃𝐄𝐒𝐓𝐈𝐍𝐎 🏁', [`${tag}, um carro emparelhou e acelerou`, `🚗 O seu: ${v.emoji || '🚗'} *${v.nome}* (${v.vida}%)`, '"Duvido você passar o semáforo!"'], ['🏎️ *Correr*', '💰 *Apostar de fora*', '📞 *Denunciar*']); },
    resolve: ({ op, u, v, fim, desgaste }) => {
      if (op === 1) {
        if (Math.random() < 0.3 + (v ? v.vida : 0) / 200) { const g = dar(u, pct(u, 0.06, 500, 20000)); desgaste(10); subirProcurado(u, 6); return fim(`🏁 *Você venceu o racha!* Prêmio de *${R(g)}*.\n🔧 Veículo -10% | 🔎 Procurado +6`); }
        const p = tirar(u, pct(u, 0.03, 200, 8000)); desgaste(20); return fim(`💥 *Você perdeu e bateu na lixeira.* Pagou *${R(p)}* pela pista.\n🔧 Veículo -20%`);
      }
      if (op === 2) {
        if (Math.random() < 0.5) { const g = dar(u, pct(u, 0.03, 300, 9000)); return fim(`💰 *Apostou certo!* Ganhou *${R(g)}*.`); }
        const p = tirar(u, pct(u, 0.03, 300, 9000)); return fim(`💸 *Apostou errado.* Perdeu *${R(p)}*.`);
      }
      const g = dar(u, pct(u, 0.03, 400, 9000)); baixarProcurado(u, 4); return fim(`📞 *Denunciou!* A viatura encerrou o racha.\n💰 *${R(g)}* | 🔎 Procurado -4${premioAjuda(u)}`);
    } },
  { id: 'golpe', peso: 1.2, ok: () => true,
    caixa: (tag) => caixa('🎟️ 𝐁𝐈𝐋𝐇𝐄𝐓𝐄 𝐏𝐑𝐄𝐌𝐈𝐀𝐃𝐎 🎟️', [`${tag}, um senhor sussurra:`, '"Ganhei na loteria, mas não posso cobrar."', '"Te vendo o bilhete baratinho."'], ['🎟️ *Comprar*', '🕵️ *Desmascarar o golpe*', '🚶 *Ignorar*']),
    resolve: ({ op, u, fim, bonus }) => {
      if (op === 1) {
        const p = tirar(u, pct(u, 0.03, 200, 8000));
        if (Math.random() < 0.15) { const g = dar(u, pct(u, 0.2, 2000, 60000)); return fim(`🎟️ *Era verdadeiro!* Você pagou *${R(p)}* e levou *${R(g)}*!`); }
        return fim(`🎟️ *Era golpe.* O senhor sumiu com *${R(p)}*.`);
      }
      if (op === 2) {
        if (Math.random() < 0.6 + bonus) { const g = dar(u, pct(u, 0.04, 400, 10000)); return fim(`🕵️ *Golpista desmascarado!* A polícia pagou *${R(g)}*.${premioAjuda(u)}`); }
        const p = tirar(u, pct(u, 0.02, 100, 5000)); return fim(`🕵️ *Ele era mais esperto.* Te distraiu e levou *${R(p)}*.`);
      }
      return fim('🚶 *Você ignorou.* O senhor foi tentar a sorte com outro.');
    } },
  { id: 'informante', peso: 1.2, ok: (u, c) => c.pr < 50,
    caixa: (tag, pol) => caixa('🕵️ 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐍𝐓𝐄 🕵️', [`${tag}, ${pol.nome} te puxou pro beco`, '"Preciso de alguém que conheça a rua."', '"Passa uma informação e eu pago."'], ['🤝 *Ajudar a polícia*', '🙅 *Recusar*', '😈 *Vender pro bandido*']),
    resolve: ({ op, u, pol, fim }) => {
      if (op === 1) { const g = dar(u, pct(u, 0.04, 500, 12000)); baixarProcurado(u, 6); return fim(`🤝 *Informação valiosa!* ${pol.nome} pagou *${R(g)}*.\n🔎 Procurado -6${premioAjuda(u)}`); }
      if (op === 2) return fim(`🙅 *Você recusou.* ${pol.nome} anotou seu nome na caderneta.`);
      if (Math.random() < 0.5) { const g = dar(u, pct(u, 0.08, 800, 25000)); subirProcurado(u, 15); return fim(`😈 *O bandido pagou bem!* *${R(g)}* no bolso.\n🔎 Procurado +15`); }
      const p = tirar(u, pct(u, 0.05, 300, 12000)); subirProcurado(u, 10); return fim(`🪤 *Era armadilha dos dois lados!* Você pagou *${R(p)}*.\n🔎 Procurado +10`);
    } }
];
