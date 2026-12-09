import { resolverCasa } from './vida.js';

const MIN = 60000, HORA = 3600000, DIA = 24 * HORA;
const ANO = 7 * DIA; // 1 ano de pet = 7 dias reais
const PAG = 3, CUSTO_COMIDA = 30, CUSTO_BANHO = 60;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const barra = v => { const c = clamp(Math.round((v || 0) / 10), 0, 10); return '▰'.repeat(c) + '▱'.repeat(10 - c); };
const dur = ms => {
  const s = Math.max(1, Math.ceil(ms / 1000));
  if (s >= 86400) return Math.floor(s / 86400) + 'd ' + Math.floor((s % 86400) / 3600) + 'h';
  if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'min';
  if (s >= 60) return Math.floor(s / 60) + 'min ' + (s % 60) + 's';
  return s + 's';
};
const fel = (u, d) => { u.felicidade = clamp((u.felicidade ?? 50) + d, 0, 100); };
const gen = (u, d) => { const e = u.energia || 0; if (e <= 100) u.energia = clamp(e + d, 0, 100); };
const semEn = (u, n) => (u.energia || 0) <= 100 && (u.energia || 0) < n;
const NUM = ['0️⃣', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
const RODAPE = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];

const FR = {
  vitrine: { a: t => '╔═══ ' + t + ' ═══╗', s: '║ ', b: '╚══════════════════╝' },
  ficha: { a: t => '┏━━━〔 ' + t + ' 〕━━━┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━━━┛' },
  meu: { a: t => '╭──✦ ' + t + ' ✦──╮', s: '│ ', b: '╰──────────────────╯' },
  mais: { a: t => '╒═══ ' + t + ' ═══╕', s: '│ ', b: '╘══════════════════╛' },
  passeio: { a: t => '◈━━━[ ' + t + ' ]━━━◈', s: '❖ ', b: '◈━━━━━━━━━━━━━━━━━━◈' },
  festa: { a: t => '⋆｡°✩ ' + t + ' ✩°｡⋆', s: '✧ ', b: '⋆｡°✩━━━━━━━━━✩°｡⋆' },
  lapide: { a: t => '┌─── ' + t + ' ───┐', s: '│ ', b: '└──────────────────┘' },
  terapia: { a: t => '┏┅┅ ' + t + ' ┅┅┓', s: '┇ ', b: '┗┅┅┅┅┅┅┅┅┅┅┅┅┅┛' },
  aviso: { a: t => '▛▀▀ ' + t + ' ▀▀▜', s: '▌ ', b: '▙▄▄▄▄▄▄▄▄▄▄▄▄▄▟' }
};
const TIT = {
  vitrine: '🏪 𝐏𝐄𝐓𝐒𝐇𝐎𝐏', ficha: '🐾 𝐅𝐈𝐂𝐇𝐀', meu: '🐕 𝐌𝐄𝐔 𝐏𝐄𝐓', mais: '➕ 𝐌𝐀𝐈𝐒',
  passeio: '🌳 𝐏𝐀𝐒𝐒𝐄𝐈𝐎', festa: '🎂 𝐀𝐍𝐈𝐕𝐄𝐑𝐒𝐀́𝐑𝐈𝐎', lapide: '🪦 𝐃𝐄𝐒𝐏𝐄𝐃𝐈𝐃𝐀',
  terapia: '🧠 𝐓𝐄𝐑𝐀𝐏𝐈𝐀', aviso: '🐾 𝐏𝐄𝐓𝐒'
};
const box = (tp, t, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(t), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };

export const PETS = [
  { id: 'hamster', e: '🐹', nome: 'Hamster', preco: 800, vida: 4, renda: 0, seg: 0, fel: 4, raro: '⚪ Comum', frase: 'Pequenino e fofo: alegra o dia' },
  { id: 'coelho', e: '🐇', nome: 'Coelho', preco: 1500, vida: 9, renda: 10, seg: 0, fel: 3, raro: '⚪ Comum', frase: 'Pula de alegria e rende uns trocados' },
  { id: 'gato', e: '🐈', nome: 'Gato', preco: 2500, vida: 15, renda: 20, seg: 0.02, fel: 3, raro: '🟢 Incomum', frase: 'Independente e atento a barulhos' },
  { id: 'tartaruga', e: '🐢', nome: 'Tartaruga', preco: 3500, vida: 30, renda: 15, seg: 0.01, fel: 2, raro: '🟢 Incomum', frase: 'Vive muito e traz paz' },
  { id: 'cachorro', e: '🐕', nome: 'Cachorro', preco: 5000, vida: 13, renda: 25, seg: 0.05, fel: 4, raro: '🔵 Raro', frase: 'Fiel guardião da casa' },
  { id: 'furao', e: '🦡', nome: 'Furão', preco: 6000, vida: 8, renda: 40, seg: 0.01, fel: 3, raro: '🔵 Raro', frase: 'Esconde moedinhas pela casa' },
  { id: 'papagaio', e: '🦜', nome: 'Papagaio', preco: 9000, vida: 25, renda: 30, seg: 0.02, fel: 3, raro: '🔵 Raro', frase: 'Fala, canta e faz graça por moedas' },
  { id: 'cobra', e: '🐍', nome: 'Cobra', preco: 15000, vida: 20, renda: 60, seg: 0.04, fel: 2, raro: '🟣 Épico', frase: 'Ninguém se atreve a entrar' },
  { id: 'cavalo', e: '🐎', nome: 'Cavalo', preco: 40000, vida: 28, renda: 120, seg: 0.03, fel: 4, raro: '🟣 Épico', frase: 'Elegante, forte e muito querido' },
  { id: 'lobo', e: '🐺', nome: 'Lobo', preco: 80000, vida: 16, renda: 200, seg: 0.08, fel: 3, raro: '🟠 Lendário', frase: 'Guardião feroz e leal' },
  { id: 'tigre', e: '🐅', nome: 'Tigre', preco: 200000, vida: 20, renda: 450, seg: 0.10, fel: 4, raro: '🟠 Lendário', frase: 'O rei da selva morando na sua sala' },
  { id: 'georgie', e: '🐒', nome: 'Georgie Boy', esp: 'Macaco', preco: 500000, vida: 30, renda: 1200, seg: 0.06, fel: 8, raro: '👑 Mítico', frase: 'O macaco mais famoso da cidade: faz de tudo!' }
];
const getP = id => PETS.find(x => x.id === id) || null;
const xpPara = n => 40 + n * 30;
function ganharXp(p, n) {
  p.nivel = p.nivel || 1; p.xp = (p.xp || 0) + n; let sub = false;
  while (p.nivel < 10 && p.xp >= xpPara(p.nivel)) { p.xp -= xpPara(p.nivel); p.nivel++; sub = true; }
  if (p.nivel >= 10) p.xp = 0;
  return sub;
}

// estado calculado (sem gravar nada)
function proj(p, casa) {
  const agora = Date.now(), def = getP(p.tipo) || PETS[0];
  const h = Math.max(0, (agora - (p.t || agora)) / HORA), m = casa ? 1 : 2;
  const fome0 = p.fome ?? 100;
  const fome = clamp(fome0 - 5 * h * m, 0, 100);
  const hSem = fome0 <= 0 ? h : Math.max(0, h - fome0 / (5 * m));
  const zero = (p.zero || 0) + hSem;
  const afeto = clamp((p.afeto ?? 100) - 3 * h * m, 0, 100);
  const idade = Math.floor((agora - p.nasc) / ANO);
  const vida = Math.max(1, def.vida + (p.extra || 0) - (p.perda || 0));
  return { fome, afeto, zero, idade, vida, idoso: idade >= vida - 2, triste: fome < 20 || afeto < 20 };
}
export function petSeg(u) {
  try {
    if (!u || !u.pet) return 0;
    const d = getP(u.pet.tipo); if (!d) return 0;
    const s = proj(u.pet, true);
    if (s.idade >= s.vida || s.zero >= 36 || s.triste) return 0;
    return Math.min(0.12, d.seg * (s.idoso ? 0.5 : 1) * (1 + 0.05 * ((u.pet.nivel || 1) - 1)));
  } catch (e) { return 0; }
}
export const depressaoAtiva = u => !!(u && u.depressao && Date.now() < u.depressao.curaEm);
export function petTrab(u, emp) {
  try {
    if (!u || !u.pet) return 0;
    const d = getP(u.pet.tipo); if (!d) return 0;
    const s = proj(u.pet, true);
    if (s.idade >= s.vida || s.zero >= 36 || s.triste) return 0;
    let b = 0.03 + 0.005 * ((u.pet.nivel || 1) - 1);
    const t = u.pet.tipo;
    if (emp === 'veterinario') b += 0.07;
    if (emp === 'policial' && (t === 'cachorro' || t === 'lobo')) b += 0.08;
    if (emp === 'bombeiro' && t === 'cachorro') b += 0.08;
    if (emp === 'paramedico' && (t === 'cachorro' || t === 'gato')) b += 0.05;
    if (t === 'georgie') b += 0.08;
    if (s.idoso) b *= 0.5;
    return Math.min(0.2, b);
  } catch (e) { return 0; }
}

function rendaAcum(p, def, s) {
  if (s.triste) return 0;
  const horas = clamp((Date.now() - (p.coleta || p.nasc)) / HORA, 0, 6);
  return Math.floor(def.renda * horas * (1 + 0.1 * ((p.nivel || 1) - 1)) * (s.idoso ? 0.5 : 1));
}
function coletar(u, p, def, s) {
  const v = rendaAcum(p, def, s); p.coleta = Date.now();
  if (v > 0) u.reais = (u.reais || 0) + v;
  return v;
}

const EVENTOS = [
  { id: 'bolo', fn: (u, p) => { p.afeto = clamp((p.afeto || 0) + 15, 0, 100); ganharXp(p, 15); return '🎂 Ganhou um bolinho com velinha! Afeto *+15*, XP *+15*.'; } },
  { id: 'surpresa', fn: (u, p) => { fel(u, 10); p.afeto = clamp((p.afeto || 0) + 10, 0, 100); return '🎉 Festa surpresa em casa! Sua felicidade *+10*.'; } },
  { id: 'presente', fn: (u, p, d) => { const v = Math.floor(rnd(200, 800) * (1 + d.renda / 60)); u.reais = (u.reais || 0) + v; return '🎁 Trouxe um presente pra você: *+' + R(v) + '*'; } },
  { id: 'passeio', fn: (u, p) => { p.afeto = clamp((p.afeto || 0) + 10, 0, 100); ganharXp(p, 25); return '🌳 Passeio especial no parque! XP *+25*.'; } },
  { id: 'foto', fn: (u) => { fel(u, 8); return '📸 Tiraram uma foto de família linda! Felicidade *+8*.'; } },
  { id: 'spa', fn: (u, p) => { p.afeto = clamp((p.afeto || 0) + 20, 0, 100); return '💆 Dia de spa! Afeto *+20*.'; } },
  { id: 'travessura', fn: (u, p) => { const m = Math.min(u.reais || 0, rnd(50, 200)); u.reais = (u.reais || 0) - m; p.afeto = clamp((p.afeto || 0) + 5, 0, 100); return '🛋️ Aprontou e rasgou o sofá! Conserto: *-' + R(m) + '*'; } },
  { id: 'truque', fn: (u, p) => { ganharXp(p, 30); return '🎓 Aprendeu um truque novo! XP *+30*.'; } },
  { id: 'serenata', fn: (u, p) => { fel(u, 5); ganharXp(p, 10); return '🎶 Fez uma serenata pra você! Felicidade *+5*.'; } }
];
const PASSEIOS = [
  (u, p, d) => { const v = rnd(40, 160) * (1 + Math.floor(d.renda / 50)); u.reais = (u.reais || 0) + v; return '💰 Achou dinheiro caído na calçada: *+' + R(v) + '*'; },
  (u) => { fel(u, 6); return '🐾 Fez amizade com outro pet! Felicidade *+6*.'; },
  (u, p, d) => {
    if (d.seg >= 0.04) { fel(u, 4); return '🛡️ Espantou um suspeito na rua! Felicidade *+4*.'; }
    const m = Math.min(u.reais || 0, rnd(30, 120)); u.reais = (u.reais || 0) - m;
    return '💥 Confusão! Derrubou uma barraca de frutas: *-' + R(m) + '*';
  },
  (u, p) => { ganharXp(p, 10); return '🎾 Aprendeu a buscar a bolinha! XP *+10*.'; },
  (u) => { fel(u, 3); return '🌧️ Pegaram uma chuvinha e se divertiram. Felicidade *+3*.'; },
  (u, p, d) => { const v = rnd(300, 900) * (1 + Math.floor(d.renda / 100)); u.reais = (u.reais || 0) + v; return '🏴‍☠️ Desenterrou um *tesouro*: *+' + R(v) + '*'; }
];

async function enviar(C, tp, t, l, estado) {
  const env = await C.sock.sendMessage(C.from, { text: box(tp, t, l), mentions: [C.sender] }, { quoted: C.msg });
  if (estado && env && env.key) estados.set(env.key.id, { dono: key(C.sender), exp: Date.now() + 3 * MIN, ...estado });
  return env;
}
const aviso = (C, l) => enviar(C, 'aviso', TIT.aviso, l);
const SEMPET = ['🐾 Você ainda não tem um pet!', '', '💡 Veja *!petshop*'];
const SEMCASA = ['🏚️ Seu pet precisa morar em uma casa!', '', '💡 Veja *!casas*'];

function tick(u, getU) {
  const p = u.pet, av = [], fest = [];
  if (!p) return { av, fest, morte: null };
  const def = getP(p.tipo) || PETS[0];
  const s = proj(p, !!resolverCasa(u, getU));
  let vida = s.vida, morte = null;
  while (s.idade >= vida) {
    if ((p.extra || 0) < 2 && s.afeto >= 60 && s.fome >= 40 && Math.random() < 0.6) {
      p.extra = (p.extra || 0) + 1; vida++;
      av.push('🍀 Cuidado com amor rende frutos: *' + p.nome + '* ganhou mais 1 ano de vida!');
    } else { morte = 'velhice'; break; }
  }
  if (!morte && s.zero >= 36) morte = 'abandono';
  const ultimo = morte === 'velhice' ? vida - 1 : s.idade;
  const ini = p.anoVisto || 0, novos = [];
  for (let a = ini + 1; a <= Math.min(ultimo, s.idade); a++) novos.push(a);
  p.anoVisto = Math.max(ini, Math.min(ultimo, s.idade));
  p.fome = s.fome; p.afeto = s.afeto; p.zero = s.zero; p.t = Date.now();
  for (const a of novos.slice(-3)) {
    fest.push('🎂 *' + p.nome + '* completou *' + a + ' ano(s)*!');
    if (s.afeto < 30 || s.fome < 30) { p.perda = (p.perda || 0) + 1; fest.push('💔 Estava maltratado e perdeu 1 ano de vida.'); }
    const ev = pick(EVENTOS.filter(x => x.id !== p.ultEv)); p.ultEv = ev.id;
    fest.push(ev.fn(u, p, def), '');
    ganharXp(p, 10);
  }
  while (fest.length && fest[fest.length - 1] === '') fest.pop();
  return { av, fest, morte };
}

function morrer(u, causa) {
  const p = u.pet, def = getP(p.tipo) || PETS[0], s = proj(p, true);
  const anos = Math.min(s.idade, s.vida), dias = Math.max(1, Math.floor((Date.now() - p.nasc) / DIA));
  u.petsPartiu = u.petsPartiu || [];
  u.petsPartiu.push({ tipo: p.tipo, nome: p.nome, anos, nivel: p.nivel || 1, dias, causa, em: Date.now() });
  if (u.petsPartiu.length > 10) u.petsPartiu.shift();
  const l = [def.e + ' *' + p.nome + '* • ' + (def.esp || def.nome),
    '⏳ Viveu *' + anos + ' ano(s)* • ⭐ Nível *' + (p.nivel || 1) + '* • 🏡 *' + dias + ' dia(s)* com você', '',
    causa === 'velhice' ? '🕊️ Partiu em paz, de velhice, cercado de carinho.' : '😢 Partiu por abandono e falta de cuidados.'];
  const nivel = p.nivel || 1;
  u.pet = null; u.luto = { ate: Date.now() + DIA }; fel(u, -25);
  l.push('', '💔 Você entrou em *luto* por 24h (felicidade *-25*).');
  const risco = Math.min(0.85, 0.10 + 0.25 * (nivel / 10) + Math.min(0.25, anos * 0.025) + (causa === 'abandono' ? 0.25 : 0));
  if (!depressaoAtiva(u) && Math.random() < risco) {
    u.depressao = { desde: Date.now(), curaEm: Date.now() + 3 * DIA }; fel(u, -15);
    l.push('🧠 O luto pesou demais e você entrou em *depressão*.', '🏥 Procure ajuda: *!terapia*');
  } else l.push('💪 Você está abalado, mas vai superar.');
  return l;
}

async function sincronizar(C, u) {
  const t = tick(u, C.shizukiUser);
  if (u.depressao && Date.now() >= u.depressao.curaEm) { u.depressao = null; t.av.push('🌤️ Você se sente melhor: a depressão passou.'); }
  if (u.luto && Date.now() >= u.luto.ate) u.luto = null;
  if (t.fest.length) await enviar(C, 'festa', TIT.festa, t.fest);
  if (t.morte) { const l = morrer(u, t.morte); C.salvarShizuki(C.sender, u); await enviar(C, 'lapide', TIT.lapide, l); return { morreu: true, av: [] }; }
  C.salvarShizuki(C.sender, u);
  return { morreu: false, av: t.av };
}

async function mostrarMeu(C, u, av) {
  const p = u.pet, def = getP(p.tipo) || PETS[0], casa = resolverCasa(u, C.shizukiUser), s = proj(p, !!casa);
  const nv = p.nivel || 1, prox = p.nasc + (s.idade + 1) * ANO - Date.now();
  const l = [];
  if (av && av.length) l.push(...av, '');
  l.push(def.e + ' *' + p.nome + '* • ' + (def.esp || def.nome) + ' ' + def.raro.split(' ')[0],
    '🎂 *' + s.idade + '/' + s.vida + ' anos* • próximo em ' + dur(prox),
    '⭐ Nível *' + nv + '* ' + (nv >= 10 ? '*MAX*' : barra(100 * (p.xp || 0) / xpPara(nv))),
    '🍖 Fome: ' + barra(s.fome) + ' *' + Math.round(s.fome) + '%*',
    '💞 Afeto: ' + barra(s.afeto) + ' *' + Math.round(s.afeto) + '%*',
    s.idoso ? '👴 Idoso (perk reduzido)' : s.triste ? '😟 Triste (sem perk!)' : '😊 Feliz',
    '✨ ' + def.frase,
    '💰 Renda ' + R(def.renda) + '/h • acumulado *' + R(rendaAcum(p, def, s)) + '*',
    '🛡️ Segurança no sono: *+' + Math.round(petSeg(u) * 100) + '%*',
    '🏡 ' + (casa ? casa.c.emoji + ' ' + casa.c.nome : 'Sem casa: ele está sofrendo!'),
    '', '1️⃣ 🍖 *Alimentar* (' + R(CUSTO_COMIDA) + ')', '2️⃣ 🎾 *Brincar*', '3️⃣ ➕ *Mais*', ...RODAPE);
  return enviar(C, 'meu', TIT.meu, l, { tipo: 'meu' });
}
async function mostrarMais(C, u) {
  const p = u.pet;
  return enviar(C, 'mais', TIT.mais, [getP(p.tipo).e + ' *' + p.nome + '*', '',
    '1️⃣ 🌳 *Passear*', '2️⃣ 🛁 *Banho* (' + R(CUSTO_BANHO) + ')', '3️⃣ 👋 *Abandonar*', '0️⃣ 🔙 *Voltar*', ...RODAPE], { tipo: 'mais' });
}
async function confirmarAbandono(C, u) {
  return enviar(C, 'aviso', TIT.aviso, ['👋 Abandonar *' + u.pet.nome + '*?', '😔 Você vai se sentir culpado (felicidade *-10*).', '', '1️⃣ ✅ *Sim, abandonar*', '2️⃣ ❌ *Cancelar*', ...RODAPE], { tipo: 'conf' });
}
async function abandonar(C, u) {
  const p = u.pet, s = proj(p, true);
  u.petsPartiu = u.petsPartiu || [];
  u.petsPartiu.push({ tipo: p.tipo, nome: p.nome, anos: Math.min(s.idade, s.vida), nivel: p.nivel || 1, dias: Math.max(1, Math.floor((Date.now() - p.nasc) / DIA)), causa: 'abandonado', em: Date.now() });
  if (u.petsPartiu.length > 10) u.petsPartiu.shift();
  u.pet = null; fel(u, -10); C.salvarShizuki(C.sender, u);
  return aviso(C, ['👋 Você deixou *' + p.nome + '* num abrigo...', '😔 Felicidade *-10*', '', '💡 Quando quiser, veja *!petshop*']);
}

async function acaoAlimentar(C, u) {
  const p = u.pet, def = getP(p.tipo) || PETS[0], casa = !!resolverCasa(u, C.shizukiUser), s = proj(p, casa);
  if (s.fome >= 95) return mostrarMeu(C, u, ['🍖 *' + p.nome + '* está sem fome agora.']);
  if ((u.reais || 0) < CUSTO_COMIDA) return mostrarMeu(C, u, ['💸 A ração custa *' + R(CUSTO_COMIDA) + '*.']);
  u.reais -= CUSTO_COMIDA; p.fome = clamp(s.fome + 40, 0, 100); p.zero = 0; p.afeto = clamp(s.afeto + 3, 0, 100); p.t = Date.now();
  const sub = ganharXp(p, 5), v = coletar(u, p, def, proj(p, casa));
  const av = ['🍖 Comeu direitinho! Fome *+40* • 💸 *-' + R(CUSTO_COMIDA) + '*'];
  if (v > 0) av.push('💰 Renda coletada: *+' + R(v) + '*');
  if (sub) av.push('🆙 *' + p.nome + '* subiu para o nível *' + p.nivel + '*!');
  C.salvarShizuki(C.sender, u);
  return mostrarMeu(C, u, av);
}
async function acaoBrincar(C, u) {
  const p = u.pet, def = getP(p.tipo) || PETS[0], casa = !!resolverCasa(u, C.shizukiUser), s = proj(p, casa);
  const esp = (p.brincarCd || 0) + 3 * MIN - Date.now();
  if (esp > 0) return mostrarMeu(C, u, ['⏳ *' + p.nome + '* precisa descansar: *' + dur(esp) + '*.']);
  if (semEn(u, 5)) return mostrarMeu(C, u, ['😴 Sem energia! Use *!dormir*.']);
  gen(u, -5); p.brincarCd = Date.now(); p.afeto = clamp(s.afeto + 15, 0, 100); p.fome = s.fome; p.zero = s.zero; p.t = Date.now();
  const g = Math.round(def.fel * (s.idoso ? 0.5 : 1)); fel(u, g);
  const sub = ganharXp(p, 8), v = coletar(u, p, def, proj(p, casa));
  const av = ['🎾 Brincaram juntos! Afeto *+15* • Felicidade *+' + g + '* • ⚡ *-5*'];
  if (depressaoAtiva(u) && Date.now() - p.nasc > DIA) { u.depressao.curaEm -= HORA; av.push('🧠 A companhia do pet está te ajudando a melhorar.'); }
  if (v > 0) av.push('💰 Renda coletada: *+' + R(v) + '*');
  if (sub) av.push('🆙 *' + p.nome + '* subiu para o nível *' + p.nivel + '*!');
  C.salvarShizuki(C.sender, u);
  return mostrarMeu(C, u, av);
}
async function acaoPassear(C, u) {
  const p = u.pet, def = getP(p.tipo) || PETS[0], casa = !!resolverCasa(u, C.shizukiUser), s = proj(p, casa);
  const esp = (p.passeioCd || 0) + 20 * MIN - Date.now();
  if (esp > 0) return aviso(C, ['⏳ *' + p.nome + '* ainda está cansado do passeio.', 'Volte em *' + dur(esp) + '*.']);
  if (semEn(u, 10)) return aviso(C, ['😴 Sem energia pra passear! Use *!dormir*.']);
  gen(u, -10); p.passeioCd = Date.now(); p.fome = clamp(s.fome - 10, 0, 100); p.zero = s.zero; p.afeto = clamp(s.afeto + 10, 0, 100); p.t = Date.now();
  const sub = ganharXp(p, 12), ev = pick(PASSEIOS)(u, p, def), v = coletar(u, p, def, proj(p, casa));
  const l = [def.e + ' *' + p.nome + '* foi passear com você!', '', ev, '', '💞 Afeto *+10* • 🍖 Fome *-10* • ⚡ *-10* • XP *+12*'];
  if (v > 0) l.push('💰 Renda coletada: *+' + R(v) + '*');
  if (sub) l.push('🆙 Subiu para o nível *' + p.nivel + '*!');
  C.salvarShizuki(C.sender, u);
  return enviar(C, 'passeio', TIT.passeio, l);
}
async function acaoBanho(C, u) {
  const p = u.pet, def = getP(p.tipo) || PETS[0], casa = !!resolverCasa(u, C.shizukiUser), s = proj(p, casa);
  const esp = (p.banhoCd || 0) + 30 * MIN - Date.now();
  if (esp > 0) return aviso(C, ['🛁 *' + p.nome + '* já está limpinho. Volte em *' + dur(esp) + '*.']);
  if ((u.reais || 0) < CUSTO_BANHO) return aviso(C, ['💸 O banho custa *' + R(CUSTO_BANHO) + '*.']);
  u.reais -= CUSTO_BANHO; p.banhoCd = Date.now(); p.fome = s.fome; p.zero = s.zero; p.afeto = clamp(s.afeto + 10, 0, 100); p.t = Date.now();
  fel(u, 3); ganharXp(p, 5); C.salvarShizuki(C.sender, u);
  return aviso(C, ['🛁 ' + def.e + ' *' + p.nome + '* tomou banho e ficou cheiroso!', '💞 Afeto *+10* • 😊 Felicidade *+3* • 💸 *-' + R(CUSTO_BANHO) + '*']);
}

async function vitrine(C, u, pag) {
  const tot = Math.ceil(PETS.length / PAG), ini = pag * PAG, l = ['💰 Saldo: *' + R(u.reais) + '*'];
  if (u.pet) l.push('🐾 Você já tem um pet (1 por pessoa).');
  l.push('');
  PETS.slice(ini, ini + PAG).forEach((d, i) => {
    l.push(NUM[i + 1] + ' ' + d.e + ' *' + d.nome + '* ' + d.raro, '    💰 ' + R(d.preco) + ' • ⏳ ' + d.vida + ' anos', '');
  });
  if (pag < tot - 1) l.push('4️⃣ ▶️ *Próxima página*');
  if (pag > 0) l.push('5️⃣ ◀️ *Página anterior*');
  l.push('📄 Página ' + (pag + 1) + '/' + tot, ...RODAPE);
  return enviar(C, 'vitrine', TIT.vitrine, l, { tipo: 'vitrine', pag });
}
async function ficha(C, u, idx, pag) {
  const d = PETS[idx];
  return enviar(C, 'ficha', TIT.ficha, [d.e + ' *' + d.nome + '* ' + d.raro, '_' + d.frase + '_', '',
    '💰 Preço: *' + R(d.preco) + '*', '⏳ Vive cerca de *' + d.vida + ' anos* (1 ano = 7 dias)',
    '💵 Renda: *' + R(d.renda) + '/h*', '🛡️ Segurança no sono: *+' + Math.round(d.seg * 100) + '%*',
    '😊 Felicidade ao brincar: *+' + d.fel + '*', '🏡 Mora na sua casa', '', '💳 Seu saldo: *' + R(u.reais) + '*', '',
    '1️⃣ 🛒 *Comprar*', '2️⃣ 🔙 *Voltar*', ...RODAPE], { tipo: 'ficha', idx, pag });
}
async function comprar(C, u, idx) {
  const r = await sincronizar(C, u); if (r.morreu) return;
  const d = PETS[idx];
  if (u.pet) return aviso(C, ['🐾 Você já tem um pet! (1 por pessoa)']);
  if (u.luto && Date.now() < u.luto.ate) return aviso(C, ['💔 Muito cedo pra adotar outro...', 'Espere o luto passar: *' + dur(u.luto.ate - Date.now()) + '*.']);
  if (!resolverCasa(u, C.shizukiUser)) return aviso(C, SEMCASA);
  if ((u.reais || 0) < d.preco) return aviso(C, ['💸 Faltam *' + R(d.preco - (u.reais || 0)) + '* pra adotar ' + d.e + ' *' + d.nome + '*.']);
  u.reais -= d.preco;
  const agora = Date.now();
  u.pet = { tipo: d.id, nome: d.nome, nasc: agora, nivel: 1, xp: 0, fome: 100, afeto: 100, t: agora, coleta: agora, zero: 0, extra: 0, perda: 0, anoVisto: 0, ultEv: null };
  C.salvarShizuki(C.sender, u);
  return enviar(C, 'meu', TIT.meu, ['🎉 *Adoção concluída!*', '', d.e + ' *' + d.nome + '* agora mora na sua casa.', '💸 *-' + R(d.preco) + '*', '',
    '✏️ Dê um nome: *!nomearpet Nome*', '🐕 Cuide dele em *!meupet*']);
}

async function terapia(C, u) {
  const r = await sincronizar(C, u); if (r.morreu) return;
  const l = [];
  if (r.av.length) l.push(...r.av, '');
  if (!depressaoAtiva(u)) {
    l.push(u.luto && Date.now() < u.luto.ate ? '💔 Você está de luto (faltam *' + dur(u.luto.ate - Date.now()) + '*).' : '🌤️ Você está bem! Não precisa de tratamento.', '', '💡 Pets ajudam a manter a cabeça boa: *!petshop*');
    return enviar(C, 'terapia', TIT.terapia, l);
  }
  l.push('🧠 *Depressão* • melhora sozinha em *' + dur(u.depressao.curaEm - Date.now()) + '*', '😴 O sono rende só metade da energia', '',
    '1️⃣ 🛋️ *Terapia* (' + R(800) + ')', '    ✅ cura na hora', '',
    '2️⃣ 🏥 *Internação leve* (' + R(300) + ')', '    ⏱️ 20 min internado, depois alta curada', '',
    '3️⃣ 🌿 *Repouso em casa* (grátis)', '    ⏳ reduz a espera para 36h', ...RODAPE);
  return enviar(C, 'terapia', TIT.terapia, l, { tipo: 'terapia' });
}

async function nomear(C, u) {
  const nome = (C.args || []).join(' ').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 16);
  if (nome.length < 2) return aviso(C, ['✏️ Use: *!nomearpet Nome*', '(de 2 a 16 letras)']);
  u.pet.nome = nome; C.salvarShizuki(C.sender, u);
  return enviar(C, 'meu', TIT.meu, ['✏️ Agora ele se chama *' + nome + '* ' + (getP(u.pet.tipo) || PETS[0]).e, '', '🐕 Veja em *!meupet*']);
}

export async function petCmd(tipo, C) {
  const u = C.shizukiUser(C.sender);
  const r = await sincronizar(C, u);
  if (r.morreu) return;
  if (tipo === 'petshop') return vitrine(C, u, 0);
  if (tipo === 'terapia') return terapia(C, u);
  if (!u.pet) return aviso(C, SEMPET);
  if (tipo === 'nomear') return nomear(C, u);
  return mostrarMeu(C, u, r.av);
}

async function prep(C) {
  const u = C.shizukiUser(C.sender), r = await sincronizar(C, u);
  if (r.morreu) return null;
  if (!u.pet) { await aviso(C, SEMPET); return null; }
  return { u, av: r.av };
}
const TRATA = {
  async meu(C, n) {
    const x = await prep(C); if (!x) return;
    if (n === 1) return acaoAlimentar(C, x.u);
    if (n === 2) return acaoBrincar(C, x.u);
    if (n === 3) return mostrarMais(C, x.u);
    return mostrarMeu(C, x.u, x.av);
  },
  async mais(C, n) {
    const x = await prep(C); if (!x) return;
    if (n === 0) return mostrarMeu(C, x.u, x.av);
    if (n === 1) return acaoPassear(C, x.u);
    if (n === 2) return acaoBanho(C, x.u);
    if (n === 3) return confirmarAbandono(C, x.u);
    return mostrarMais(C, x.u);
  },
  async conf(C, n) {
    const x = await prep(C); if (!x) return;
    if (n === 1) return abandonar(C, x.u);
    return mostrarMeu(C, x.u, x.av);
  },
  async vitrine(C, n, st) {
    const u = C.shizukiUser(C.sender), tot = Math.ceil(PETS.length / PAG);
    if (n >= 1 && n <= 3 && PETS[st.pag * PAG + n - 1]) return ficha(C, u, st.pag * PAG + n - 1, st.pag);
    if (n === 4 && st.pag < tot - 1) return vitrine(C, u, st.pag + 1);
    if (n === 5 && st.pag > 0) return vitrine(C, u, st.pag - 1);
    return vitrine(C, u, st.pag);
  },
  async ficha(C, n, st) {
    const u = C.shizukiUser(C.sender);
    if (n === 1) return comprar(C, u, st.idx);
    if (n === 2) return vitrine(C, u, st.pag);
    return ficha(C, u, st.idx, st.pag);
  },
  async terapia(C, n) {
    const u = C.shizukiUser(C.sender), r = await sincronizar(C, u); if (r.morreu) return;
    if (!depressaoAtiva(u)) return terapia(C, u);
    let l;
    if (n === 1) {
      if ((u.reais || 0) < 800) return aviso(C, ['💸 A terapia custa *' + R(800) + '*.']);
      u.reais -= 800; u.depressao = null; fel(u, 10);
      l = ['🛋️ Sessão de terapia concluída!', '🌤️ Você está *curado*. Felicidade *+10*', '💸 *-' + R(800) + '*'];
    } else if (n === 2) {
      if (u.internado && Date.now() < u.internado.ate) return aviso(C, ['🛏️ Você já está internado.']);
      if ((u.reais || 0) < 300) return aviso(C, ['💸 A internação custa *' + R(300) + '*.']);
      u.reais -= 300; const ate = Date.now() + 20 * MIN; u.internado = { ate }; u.depressao.curaEm = ate;
      l = ['🏥 Internação leve iniciada!', '⏱️ Alta (e cura) em *20 min*', '💸 *-' + R(300) + '*'];
    } else if (n === 3) {
      if (u.depressao.repouso) return aviso(C, ['🌿 Você já está em repouso. Aguarde a melhora.']);
      u.depressao.repouso = true; u.depressao.curaEm = Math.min(u.depressao.curaEm, Date.now() + 36 * HORA);
      l = ['🌿 Repouso em casa iniciado.', '⏳ Melhora em *' + dur(u.depressao.curaEm - Date.now()) + '*'];
    } else return terapia(C, u);
    C.salvarShizuki(C.sender, u);
    return enviar(C, 'terapia', TIT.terapia, l);
  }
};

export async function tratarPets(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[0-5]$/.test(t)) return false;
  estados.delete(stanzaId);
  const C = { sock, from, msg, sender, shizukiUser: deps.shizukiUser, salvarShizuki: deps.salvarShizuki, args: [] };
  await TRATA[st.tipo](C, Number(t), st);
  return true;
}
