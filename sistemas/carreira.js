import { perderVida } from './hospital.js';
import { noticiar } from './noticias.js';

const MIN = 60000;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pct = p => Math.random() < p;
const barra = (v, m, n = 10) => { const c = Math.max(0, Math.min(n, Math.round(((v || 0) / m) * n))); return '▰'.repeat(c) + '▱'.repeat(n - c); };
const cr = u => (u.cr = u.cr || {});
const falta = ts => Math.max(0, Math.ceil(((ts || 0) - Date.now()) / MIN));
const dur = ms => { const m = Math.ceil(ms / MIN); return m >= 1440 ? Math.ceil(m / 1440) + ' dia(s)' : m >= 60 ? Math.ceil(m / 60) + ' h' : m + ' min'; };
const presoMin = u => { try { return globalThis.__presoMin ? globalThis.__presoMin(u) : 0; } catch (e) { return 0; } };
const av = a => (a ? [a, ''] : []);
const addInt = (u, n) => { u.intelecto = Math.min(100, (u.intelecto || 0) + n); };
const ganhaEn = (u, n) => { if ((u.energia || 0) < 100) u.energia = Math.min(100, (u.energia || 0) + n); };
const INT_PAD = { 1: 10, 2: 25, 3: 45, 4: 60, 5: 80 };
const reqInt = e => e.int ?? (globalThis.__INT_LISTA || INT_PAD)[e.nivel] ?? 0;
const emprego = (u, C) => C.D.empregos.find(e => e.id === u.emprego);

const FR = {
  promo: { a: t => '┏━━━〔 ' + t + ' 〕━━━┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━━━━━━━━┛' },
  ferias: { a: t => '╭┄┄┄〔 ' + t + ' 〕┄┄┄╮', s: '┊ ', b: '╰┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄╯' },
  demitir: { a: t => '╔═══〔 ' + t + ' 〕═══╗', s: '║ ', b: '╚═══════════════════════╝' },
  aposentar: { a: t => '◈━━━〔 ' + t + ' 〕━━━◈', s: '❖ ', b: '◈━━━━━━━━━━━━━━━━━━━━━━━◈' },
  bico: { a: t => '┌─〔 ' + t + ' 〕─┐', s: '│ ', b: '└───────────────────────┘' },
  empresa: { a: t => '▛▀▀〔 ' + t + ' 〕▀▀▜', s: '▌ ', b: '▙▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▟' }
};
const T = {
  promo: '📈 𝐏𝐑𝐎𝐌𝐎𝐂̧𝐀̃𝐎', ferias: '🏖️ 𝐅𝐄́𝐑𝐈𝐀𝐒', demitir: '🚪 𝐃𝐄𝐌𝐈𝐒𝐒𝐀̃𝐎',
  aposentar: '🧓 𝐀𝐏𝐎𝐒𝐄𝐍𝐓𝐀𝐃𝐎𝐑𝐈𝐀', bico: '🔁 𝐁𝐈𝐂𝐎', empresa: '🏢 𝐄𝐌𝐏𝐑𝐄𝐒𝐀'
};
const box = (tp, t, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return f.a(t) + '\n' + e + '\n' + l.map(x => f.s + x).join('\n') + '\n' + e + '\n' + f.b; };

async function enviar(C, tp, titulo, linhas, S) {
  const env = await C.sock.sendMessage(C.from, { text: box(tp, titulo, linhas), mentions: [C.sender] }, { quoted: C.msg });
  if (S) estados.set(env.key.id, { ...S, exp: Date.now() + 3 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}
async function mostrar(C, tp, r) {
  const l = [...r.l];
  if (r.ask) l.push('', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 min pra escolher._');
  await enviar(C, tp, r.t, l, r.ask ? { dono: key(C.sender), tp, passo: r.passo, dados: r.dados || {} } : null);
}

const M = {}, A = {};

// ───────────── 📈 PROMOÇÃO ─────────────
const CURSOS = [
  { e: '⚡', n: 'Curso rápido', custo: 300, int: 1, en: 5 },
  { e: '🎓', n: 'Curso técnico', custo: 1200, int: 2, en: 15 },
  { e: '🏆', n: 'Especialização', custo: 4000, int: 4, en: 30 }
];
const chancePromo = u => Math.min(0.85, 0.2 + Math.min(0.2, (u.totalTrabalhos || 0) / 200) + (cr(u).promoBonus || 0) + (u.intelecto || 0) / 100 * 0.15 + Math.min(100, u.rep || 0) / 100 * 0.1);

M.promo = (u, C, a) => {
  const t = T.promo, e = emprego(u, C);
  if (!e) return { t, l: [...av(a), '❌ Você está desempregado!', '', '💡 *!empregos* e depois *!fazerprova*'] };
  const tr = u.totalTrabalhos || 0, it = u.intelecto || 0;
  return { t, ask: true, passo: 0, l: [...av(a),
    e.emoji + ' *' + e.nome + '* • nível ' + e.nivel,
    '🧠 ' + barra(it, 100) + ' *' + it + '/100*',
    '💼 ' + barra(Math.min(tr, 20), 20) + ' *' + Math.min(tr, 20) + '/20* trabalhos',
    '🎯 Chance atual: *' + Math.round(chancePromo(u) * 100) + '%*', '',
    NUM[0] + ' 📋 *Pedir promoção*', NUM[1] + ' 📚 *Fazer um curso*', NUM[2] + ' 🤝 *Networking* (+chance)'] };
};
A.promo = (u, C, S, n) => {
  const t = T.promo, e = emprego(u, C), c = cr(u), it = u.intelecto || 0;
  if (!e) return M.promo(u, C);
  if (S.passo === 0) {
    if (n === 1) {
      if (c.promoCd > Date.now()) return M.promo(u, C, '⏳ O chefe está ocupado. Tente em *' + falta(c.promoCd) + ' min*.');
      const tr = u.totalTrabalhos || 0;
      if (tr < 20) return M.promo(u, C, '📊 Faltam *' + (20 - tr) + '* trabalhos pra pedir promoção.');
      const dest = C.D.empregos.filter(x => x.nivel > e.nivel).sort((a, b) => a.nivel - b.nivel || reqInt(a) - reqInt(b)).slice(0, 3);
      if (!dest.length) return { t, l: ['👑 Você já está no topo da carreira!'] };
      return { t, ask: true, passo: 1, dados: { ids: dest.map(x => x.id) }, l: ['🎯 Escolha a vaga de destino:', '',
        ...dest.flatMap((x, i) => [NUM[i] + ' ' + x.emoji + ' *' + x.nome + '*' + (it < reqInt(x) ? ' 🔒' : ''), '    💵 ' + R(x.salarioMin) + ' - ' + R(x.salarioMax), '    🧠 Exige ' + reqInt(x) + ' (você: ' + it + ')'])] };
    }
    if (n === 2) return { t, ask: true, passo: 2, l: ['📚 Escolha o curso:', '💰 Saldo: *' + R(u.reais) + '*', '',
      ...CURSOS.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    💵 ' + R(x.custo) + ' • 🧠 +' + x.int + ' • ⚡ -' + x.en])] };
    if (c.netCd > Date.now()) return M.promo(u, C, '⏳ Networking de novo em *' + falta(c.netCd) + ' min*.');
    if ((u.energia || 0) < 10) return M.promo(u, C, '😴 Sem energia! Use *!dormir*.');
    u.energia -= 10; c.netCd = Date.now() + 5 * MIN;
    if (pct(0.65)) { c.promoBonus = Math.min(0.3, (c.promoBonus || 0) + 0.05); return { t, l: ['🤝 Você fez bons contatos na firma!', '🎯 Chance de promoção: *' + Math.round(chancePromo(u) * 100) + '%*', '⚡ Energia: *-10*'] }; }
    return { t, l: ['😶 Ninguém te notou no happy hour...', '⚡ Energia: *-10*', '', '💡 Tente de novo em 5 min.'] };
  }
  if (S.passo === 1) {
    const dest = C.D.empregos.find(x => x.id === (S.dados.ids || [])[n - 1]);
    if (!dest) return M.promo(u, C, '❌ Opção inválida.');
    if (c.promoCd > Date.now()) return M.promo(u, C, '⏳ O chefe está ocupado. Tente em *' + falta(c.promoCd) + ' min*.');
    if (it < reqInt(dest)) return M.promo(u, C, '🔒 *' + dest.nome + '* exige intelecto *' + reqInt(dest) + '*. Faltam *' + (reqInt(dest) - it) + '*. Faça um curso!');
    c.promoCd = Date.now() + 10 * MIN;
    if (Math.random() < chancePromo(u)) {
      u.emprego = dest.id; c.promoBonus = 0; noticiar('emprego', C.sender, '📈 {a} foi promovido(a) de ' + e.nome + ' para ' + dest.nome + '!');
      return { t, l: ['🎉 *PROMOVIDO(A)!*', '', '📊 Antes: *' + e.nome + '*', '📊 Agora: *' + dest.nome + '* ' + dest.emoji, '💵 Salário: *' + R(dest.salarioMin) + ' - ' + R(dest.salarioMax) + '*', '', '💜 Parabéns pela carreira!'] };
    }
    c.promoBonus = Math.min(0.3, (c.promoBonus || 0) + 0.03);
    return { t, l: ['💔 O chefe negou o pedido...', '🎯 Mas ele viu seu esforço: *+3%* na próxima.', 'Chance agora: *' + Math.round(chancePromo(u) * 100) + '%*', '', '⏳ Tente de novo em 10 min.'] };
  }
  const cu = CURSOS[n - 1];
  if (!cu) return M.promo(u, C);
  if (c.cursoCd > Date.now()) return M.promo(u, C, '⏳ Próximo curso em *' + falta(c.cursoCd) + ' min*.');
  if ((u.reais || 0) < cu.custo) return M.promo(u, C, '💸 Você precisa de *' + R(cu.custo) + '*.');
  if ((u.energia || 0) < cu.en) return M.promo(u, C, '😴 Sem energia! Use *!dormir*.');
  u.reais -= cu.custo; u.energia -= cu.en; c.cursoCd = Date.now() + 5 * MIN;
  let ganho = cu.int; const extra = pct(0.2); if (extra) ganho++;
  addInt(u, ganho); c.promoBonus = Math.min(0.3, (c.promoBonus || 0) + 0.02 * n);
  return { t, l: [cu.e + ' *' + cu.n + ' concluído!*', extra ? '✨ Aula excelente! Bônus de intelecto.' : '📖 Você aprendeu bastante.', '', '🧠 ' + barra(u.intelecto, 100) + ' *' + u.intelecto + '/100* (+' + ganho + ')', '🎯 Chance de promoção: *' + Math.round(chancePromo(u) * 100) + '%*', '💰 Saldo: *' + R(u.reais) + '*'] };
};

// ───────────── 🏖️ FÉRIAS ─────────────
const FERIAS = [
  { e: '⛺', n: 'Acampar na serra', custo: 0, en: 25, min: 10, int: 0 },
  { e: '🏖️', n: 'Praia com a galera', custo: 600, en: 50, min: 20, int: 0 },
  { e: '✈️', n: 'Viagem internacional', custo: 2500, en: 100, min: 40, int: 1 }
];
const EV_FERIAS = [
  u => { const g = rnd(100, 400); u.reais = (u.reais || 0) + g; return '🍀 Você achou *' + R(g) + '* num bolso esquecido!'; },
  u => { addInt(u, 1); return '🗣️ Papo com um local ensinou algo novo: *+1 intelecto*.'; },
  u => { const p = Math.min(150, u.reais || 0); u.reais = (u.reais || 0) - p; return '👛 Perdeu a carteira... *-' + R(p) + '*.'; },
  u => { ganhaEn(u, 10); return '😴 Dormiu super bem: *+10 de energia extra*.'; },
  () => '🌧️ Choveu um pouco, mas valeu a pena.'
];
M.ferias = (u, C, a) => {
  const t = T.ferias;
  if (!u.emprego) return { t, l: [...av(a), '❌ Você precisa ter emprego pra tirar férias!'] };
  if (u.ferias && Date.now() < u.ferias) return { t, l: [...av(a), '🏖️ Você já está de férias!', '⏰ Volta em: *' + dur(u.ferias - Date.now()) + '*'] };
  const en = u.energia || 0;
  return { t, ask: true, passo: 0, l: [...av(a), '⚡ ' + barra(Math.min(en, 100), 100) + ' *' + en + '*', '💰 Saldo: *' + R(u.reais) + '*', '',
    ...FERIAS.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    ' + (x.custo ? '💵 ' + R(x.custo) : '🆓 Grátis') + ' • ⚡ +' + x.en + ' • ⏰ ' + x.min + ' min'])] };
};
A.ferias = (u, C, S, n) => {
  const t = T.ferias, f = FERIAS[n - 1];
  if (!u.emprego || !f) return M.ferias(u, C);
  if (u.ferias && Date.now() < u.ferias) return M.ferias(u, C);
  if ((u.reais || 0) < f.custo) return M.ferias(u, C, '💸 Você precisa de *' + R(f.custo) + '*.');
  u.reais -= f.custo; ganhaEn(u, f.en); if (f.int) addInt(u, f.int);
  u.ferias = Date.now() + f.min * MIN; if (n === 3) noticiar('vida', C.sender, '✈️ {a} embarcou numa viagem internacional de férias.');
  const l = [f.e + ' *' + f.n + '*', '', '⚡ Energia: *' + u.energia + '*'];
  if (f.custo) l.push('💵 Gastou: *' + R(f.custo) + '*');
  if (f.int) l.push('🧠 Intelecto: *+' + f.int + '*');
  if (pct(0.4)) l.push('', EV_FERIAS[rnd(0, EV_FERIAS.length - 1)](u));
  l.push('', '⏰ Volta ao trabalho em *' + f.min + ' min*.');
  return { t, l };
};

// ───────────── 🚪 DEMISSÃO ─────────────
M.demitir = (u, C, a) => {
  const t = T.demitir, e = emprego(u, C);
  if (!e) return { t, l: [...av(a), '❌ Você já está desempregado!'] };
  const it = u.intelecto || 0;
  return { t, ask: true, passo: 0, l: [...av(a), e.emoji + ' *' + e.nome + '*', '💵 ' + R(e.salarioMin) + ' - ' + R(e.salarioMax),
    '🧠 ' + barra(it, 100) + ' *' + it + '/100*', '💼 Tempo de casa: *' + (u.totalTrabalhos || 0) + '* trabalhos', '', '⚠️ _Pense bem antes de sair..._', '',
    NUM[0] + ' 🚪 *Pedir demissão*', NUM[1] + ' 🤝 *Negociar acordo* (50% de indenização)', NUM[2] + ' 💰 *Pedir aumento* e ficar'] };
};
A.demitir = (u, C, S, n) => {
  const t = T.demitir, e = emprego(u, C), c = cr(u);
  if (!e) return M.demitir(u, C);
  if (n === 1) { u.emprego = null; noticiar('emprego', C.sender, '🚪 {a} pediu demissão de ' + e.nome + '.'); return { t, l: ['💔 Você pediu demissão de *' + e.nome + '*.', '', '💰 Saldo: *' + R(u.reais) + '*', '🕊️ Agora você está desempregado.', '💡 *!empregos* pra recomeçar.'] }; }
  if (n === 2) {
    if (c.acordoCd > Date.now()) return M.demitir(u, C, '⏳ O RH só recebe de novo em *' + falta(c.acordoCd) + ' min*.');
    c.acordoCd = Date.now() + 10 * MIN;
    if (pct(0.5)) { const ind = Math.round(e.salarioMax * 2); u.reais = (u.reais || 0) + ind; u.emprego = null; return { t, l: ['🤝 *Acordo fechado!*', '', '💰 Indenização: *' + R(ind) + '*', '💰 Saldo: *' + R(u.reais) + '*', '🕊️ Você saiu da empresa numa boa.'] }; }
    return M.demitir(u, C, '🚫 A empresa recusou o acordo. Você segue no cargo.');
  }
  if (c.aumentoCd > Date.now()) return M.demitir(u, C, '⏳ Peça aumento de novo em *' + falta(c.aumentoCd) + ' min*.');
  c.aumentoCd = Date.now() + 10 * MIN;
  if (pct(0.4)) { const b = rnd(e.salarioMin, e.salarioMax); u.reais = (u.reais || 0) + b; return { t, l: ['💰 *O chefe topou!*', '', '🎁 Bônus: *' + R(b) + '*', '💰 Saldo: *' + R(u.reais) + '*', '😅 Você decidiu ficar na empresa.'] }; }
  return M.demitir(u, C, '😒 O chefe riu e disse que "não é o momento".');
};

// ───────────── 🧓 APOSENTADORIA ─────────────
const mulApos = u => 1 + Math.min(0.5, Object.keys(u.diplomas || {}).length * 0.05 + Math.min(100, u.rep || 0) / 100 * 0.25);
M.aposentar = (u, C, a) => {
  const t = T.aposentar;
  if (u.aposentado) return { t, l: [...av(a), '❌ Você já está aposentado!'] };
  const e = emprego(u, C);
  if (!e) return { t, l: [...av(a), '❌ Você precisa ter emprego pra se aposentar!'] };
  const tr = u.totalTrabalhos || 0, it = u.intelecto || 0;
  return { t, ask: true, passo: 0, l: [...av(a), e.emoji + ' *' + e.nome + '*', '💼 ' + barra(Math.min(tr, 100), 100) + ' *' + tr + '* trabalhos', '🧠 ' + barra(it, 100) + ' *' + it + '/100*', '',
    NUM[0] + ' ⏩ *Antecipada*', '    🎁 Bônus: ' + R(tr * 10),
    NUM[1] + ' 🏅 *Integral*' + (tr < 50 ? ' 🔒' : ''), '    📋 50 trabalhos • 🎁 ' + R(Math.min(20000, tr * 40)),
    NUM[2] + ' 🎓 *Mentor*' + (tr < 100 || it < 70 ? ' 🔒' : ''), '    📋 100 trabalhos + intelecto 70 • 🎁 ' + R(Math.min(50000, tr * 80)), '',
    '📈 Bônus extra: *+' + Math.round((mulApos(u) - 1) * 100) + '%* (diplomas e reputação)', '💸 Pensão: *R$ 300/dia*'] };
};
A.aposentar = (u, C, S, n) => {
  const t = T.aposentar;
  if (u.aposentado || !emprego(u, C)) return M.aposentar(u, C);
  const tr = u.totalTrabalhos || 0, it = u.intelecto || 0;
  let nome, bonus;
  if (n === 1) { nome = '⏩ Antecipada'; bonus = tr * 10; }
  else if (n === 2) { if (tr < 50) return M.aposentar(u, C, '🔒 A integral exige *50* trabalhos (você: ' + tr + ').'); nome = '🏅 Integral'; bonus = Math.min(20000, tr * 40); }
  else { if (tr < 100 || it < 70) return M.aposentar(u, C, '🔒 Mentor exige *100* trabalhos e intelecto *70*.'); nome = '🎓 Mentor'; bonus = Math.min(50000, tr * 80); }
  bonus = Math.floor(bonus * mulApos(u)); u.aposentado = true; u.emprego = null; u.ultimaAposentadoria = Date.now(); u.reais = (u.reais || 0) + bonus; noticiar('emprego', C.sender, '🧓 {a} se aposentou (' + nome + ') com bônus de ' + R(bonus) + '.');
  return { t, l: ['🎉 *Aposentado(a)!*', '', '📜 Modalidade: *' + nome + '*', '🎁 Bônus de despedida: *' + R(bonus) + '*', '💸 Pensão: *R$ 300/dia*', '💰 Saldo: *' + R(u.reais) + '*', '', '🕊️ Descanse, guerreiro(a)!'] };
};

// ───────────── 🔁 BICO ─────────────
M.bico = (u, C, a) => {
  const t = T.bico, c = cr(u);
  const seq = Date.now() - (c.bicoUlt || 0) <= 30 * MIN ? (c.bicoSeq || 0) : 0;
  if (c.bicoCd > Date.now()) return { t, l: [...av(a), '⏳ Descanse um pouco! Próximo bico em *' + falta(c.bicoCd) + ' min*.'] };
  return { t, ask: true, passo: 0, l: [...av(a), '⚡ Energia: *' + (u.energia || 0) + '*', '🔥 Sequência: ' + '🔥'.repeat(seq) + '⬛'.repeat(5 - seq) + ' *+' + seq * 5 + '%*', '',
    NUM[0] + ' 🛵 *Entregador*', '    💵 R$ 60-160 • ⚡ -10 • 🎁 gorjeta',
    NUM[1] + ' 🧹 *Faxina*', '    💵 R$ 100-230 • ⚡ -15 • 🍀 acha dinheiro',
    NUM[2] + ' 🎲 *Bico arriscado*', '    💵 R$ 0-900 • ⚡ -20 • 🎰 alto risco'] };
};
A.bico = (u, C, S, n) => {
  const t = T.bico, c = cr(u);
  if (c.bicoCd > Date.now()) return M.bico(u, C);
  const en = [10, 15, 20][n - 1];
  if (!en) return M.bico(u, C);
  if ((u.energia || 0) < en) return M.bico(u, C, '😴 Sem energia! Use *!dormir*.');
  u.energia -= en;
  const l = []; let ganho = 0, dano = 0;
  if (n === 1) { ganho = rnd(60, 160); l.push('🛵 Entregas feitas pela cidade!'); if (pct(0.15)) { ganho *= 2; l.push('🎁 Gorjeta generosa: *ganho dobrado*!'); } else if (pct(0.08)) { ganho = Math.floor(ganho / 2); dano = 6; l.push('🚧 Você caiu da moto no meio do caminho...'); } }
  else if (n === 2) { ganho = rnd(100, 230); l.push('🧹 Casa brilhando!'); if (pct(0.12)) { const x = rnd(50, 150); ganho += x; l.push('🍀 Achou *' + R(x) + '* embaixo do sofá!'); } }
  else { const r = Math.random(); if (r < 0.3) { ganho = 0; l.push('😡 Levou um calote... saiu sem nada.'); } else if (r < 0.8) { ganho = rnd(150, 350); l.push('🎲 Bico deu certo!'); } else { ganho = rnd(500, 900); noticiar('vida', C.sender, '🎰 {a} tirou a sorte grande num bico arriscado e ganhou ' + R(ganho) + '!'); l.push('🎰 *JACKPOT!* O cliente pagou muito bem!'); } }
  const seq = Date.now() - (c.bicoUlt || 0) <= 30 * MIN ? Math.min(5, (c.bicoSeq || 0) + 1) : 0;
  c.bicoSeq = seq; c.bicoUlt = Date.now(); c.bicoCd = Date.now() + 5 * MIN;
  if (ganho > 0 && seq) ganho = Math.floor(ganho * (1 + seq * 0.05));
  u.reais = (u.reais || 0) + ganho;
  if (dano) perderVida(u, dano);
  l.push('', '💰 Ganhou: *' + R(ganho) + '*' + (seq ? ' (🔥 +' + seq * 5 + '%)' : ''), '⚡ Energia: *-' + en + '*');
  if (dano) l.push('❤️ *-' + dano + ' de vida*');
  l.push('💰 Saldo: *' + R(u.reais) + '*', '', '⏰ Próximo bico em 5 min (faça dentro de 30 min pra manter a sequência).');
  return { t, l };
};

// ───────────── 🏢 EMPRESA ─────────────
// EMPRESA_V3
const TIPOS = [
  { id: 'loja', e: '🏪', n: 'Loja de bairro', custo: 5000, hora: 120 },
  { id: 'startup', e: '💻', n: 'Startup', custo: 15000, hora: 320 },
  { id: 'industria', e: '🏭', n: 'Indústria', custo: 40000, hora: 800 }
];
const CAP_H = 12;
const ESTR = n => '⭐'.repeat(n) + '☆'.repeat(5 - n);
const BON = { 1: 0.05, 2: 0.10, 3: 0.16, 4: 0.24, 5: 0.35 };
const HIRE = { 1: 800, 2: 2500, 3: 7000, 4: 18000, 5: 45000 };
const EVO = { 2: 1500, 3: 5000, 4: 14000, 5: 35000 };
const EVO_CH = { 2: 0.9, 3: 0.75, 4: 0.55, 5: 0.35 };
const FAMA = [[0, '🌱 Desconhecida'], [5, '🏘️ Local'], [15, '📰 Conhecida'], [35, '🌟 Famosa'], [70, '👑 Lendária']];
const CARGOS = [['🎯', 'Vendedor'], ['📊', 'Contador'], ['👔', 'Gerente'], ['🎨', 'Designer'], ['🛡️', 'Segurança']];
const PERK = { Vendedor: '📣 +marketing', Contador: '🧾 -fiscalização', Gerente: '💸 evolui mais barato', Designer: '🎪 +eventos', 'Segurança': '🛡️ +lucro seguro' };
const NOMES = ['Bia', 'Caio', 'Duda', 'Léo', 'Nina', 'Tito', 'Lara', 'Rafa', 'Mel', 'Zeca', 'Pietra', 'Gui', 'Jade', 'Otto', 'Kira', 'Davi', 'Sofia', 'Bento', 'Yuri', 'Alice', 'Theo', 'Luna', 'Kaique', 'Vitória', 'Enzo', 'Clara', 'Heitor', 'Manu', 'Bruno', 'Elisa', 'Samuel', 'Aurora', 'Nico', 'Maya', 'Murilo', 'Isis', 'Dante', 'Lívia', 'Cauã', 'Helena', 'Ravi', 'Cecília', 'Igor', 'Bela'];
const EVENTOS = [
  { e: '🎈', n: 'Festa de inauguração', c: 600, fama: 1, ch: 0.85, cx: 2 },
  { e: '🎤', n: 'Influencer na empresa', c: 1800, fama: 2, ch: 0.65, cx: 4 },
  { e: '📺', n: 'Comercial na TV', c: 5000, fama: 4, ch: 0.45, cx: 8 }
];
const UPS = [
  { id: 'arm', e: '📦', n: 'Armazém', d: '+4h de caixa por nível' },
  { id: 'seg', e: '🔒', n: 'Segurança', d: '-3% de assalto e multa por nível' },
  { id: 'pes', e: '🧪', n: 'Pesquisa e Dev', d: '+4% de lucro por nível' }
];
const UPF = [0.15, 0.4, 0.9];
const CONTR = [
  { e: '📦', n: 'Pedido local', ch: 0.85, pay: 3, cm: 0, fama: 1 },
  { e: '🤝', n: 'Parceria regional', ch: 0.62, pay: 8, cm: 3, fama: 2 },
  { e: '🌐', n: 'Contrato internacional', ch: 0.5, pay: 18, cm: 8, fama: 3 }
];
const TITULOS = [[0, '🧑‍💼 Microempreendedor'], [20000, '📈 Empresário'], [100000, '💼 Magnata local'], [500000, '🏦 Barão do mercado'], [2000000, '👑 Tycoon']];
const tipoDe = id => TIPOS.find(x => x.id === id) || TIPOS[0];
const tierFama = r => { let t = 0; FAMA.forEach((f, i) => { if ((r || 0) >= f[0]) t = i; }); return t; };
const normEmp = e => { e.tipo = e.tipo || 'loja'; e.nivel = e.nivel || 1; e.ult = e.ult || Date.now(); e.bonus = e.bonus || 0; e.rep = e.rep || 0; e.totalLucro = e.totalLucro || 0; e.staff = e.staff || []; e.up = e.up || {}; e.seq = e.seq || 0; return e; };
const ib = u => Math.min(100, u.intelecto || 0) / 1000;
const cl = p => Math.max(0.05, Math.min(0.95, p));
const pc = p => Math.round(cl(p) * 100);
const upLv = (e, id) => (e.up && e.up[id]) || 0;
const upCusto = (e, id) => Math.round(UPF[upLv(e, id)] * tipoDe(e.tipo).custo);
const capH = e => CAP_H + 4 * upLv(e, 'arm');
const vagas = e => e.nivel + 2;
const mult = e => 1 + e.staff.reduce((s, x) => s + (BON[x.est] || 0), 0) + 0.03 * tierFama(e.rep) + 0.04 * upLv(e, 'pes');
const base = e => tipoDe(e.tipo).hora * e.nivel;
const horaReal = e => Math.floor(base(e) * mult(e));
const capCx = e => Math.floor(base(e) * capH(e) * mult(e));
const pendente = e => { const h = Math.min(capH(e), (Date.now() - e.ult) / 3600000); return Math.floor(h * base(e) * mult(e)) + e.bonus; };
const fecha = e => { e.bonus = pendente(e); e.ult = Date.now(); };
const maxEst = (e, cg) => e.staff.filter(x => x.cargo === cg).reduce((m, x) => Math.max(m, x.est), 0);
const ord = e => [...e.staff].sort((a, b) => b.est - a.est || a.nome.localeCompare(b.nome));
const titulo = e => { let t = TITULOS[0][1]; TITULOS.forEach(x => { if (e.totalLucro >= x[0]) t = x[1]; }); return t; };
const custoEvo = (e, x) => Math.round(EVO[x.est + 1] * (1 - 0.04 * maxEst(e, 'Gerente')));
const fm = (C, e, ft) => {
  const b = tierFama(e.rep);
  if (b <= ft) return null;
  noticiar('empresa', C.sender, '🌟 A empresa ' + e.nome + ' de {a} agora é ' + FAMA[b][1] + '!');
  return '🎊 Sua empresa agora é *' + FAMA[b][1] + '*! Candidatos melhores vão aparecer.';
};
const gerar = e => {
  const usados = new Set(e.staff.map(x => x.nome)), t = tierFama(e.rep), out = [];
  let g = 0;
  while (out.length < 20 && g++ < 500) {
    const nome = NOMES[rnd(0, NOMES.length - 1)];
    if (usados.has(nome)) continue;
    usados.add(nome);
    const roll = Math.random() * 100 + t * 6;
    const est = roll < 45 ? 1 : roll < 75 ? 2 : roll < 92 ? 3 : roll < 102 ? 4 : 5;
    const cg = CARGOS[rnd(0, CARGOS.length - 1)];
    out.push({ nome, emoji: cg[0], cargo: cg[1], est });
  }
  return out.sort((a, b) => b.est - a.est);
};

const eq = (e, a) => {
  const l = [...av(a), '👥 Equipe: *' + e.staff.length + '/' + vagas(e) + '* • 📈 bônus *+' + Math.round(e.staff.reduce((s, x) => s + (BON[x.est] || 0), 0) * 100) + '%*', ''];
  if (e.staff.length) l.push('🏆 Ranking (melhores primeiro):', ...ord(e).map(x => ESTR(x.est) + ' ' + x.emoji + ' ' + x.nome + ' • ' + x.cargo));
  else l.push('😶 Ninguém trabalha aqui ainda. Contrate!');
  l.push('', NUM[0] + ' 👤 *Contratar*', NUM[1] + ' ⬆️ *Evoluir funcionário*', NUM[2] + ' 🚪 *Dispensar*');
  return { t: T.empresa, ask: true, passo: 'equipe', l };
};
const cand = (u, e, cands, pag, a) => {
  const tot = Math.max(1, Math.ceil(cands.length / 3)), p = Math.max(0, Math.min(tot - 1, pag));
  const l = [...av(a), '👤 *Candidatos* (do melhor ao pior)', '📄 Página *' + (p + 1) + '/' + tot + '* • 👥 ' + cands.length + ' no mercado', '💰 Saldo: *' + R(u.reais) + '*', ''];
  cands.slice(p * 3, p * 3 + 3).forEach((c, i) => l.push(NUM[i] + ' #' + (p * 3 + i + 1) + ' ' + ESTR(c.est) + ' ' + c.emoji + ' *' + c.nome + '* • ' + c.cargo, '    💵 ' + R(HIRE[c.est]) + ' • 📈 +' + Math.round(BON[c.est] * 100) + '% • ' + PERK[c.cargo]));
  l.push('');
  if (p < tot - 1) l.push('4️⃣ ➡️ *Próxima página*');
  if (p > 0) l.push('5️⃣ ⬅️ *Página anterior*');
  return { t: T.empresa, ask: true, passo: 'contratar', dados: { cands, pag: p }, l };
};
const fin = (u, e, a) => ({ t: T.empresa, ask: true, passo: 'fin', l: [...av(a), '💰 *Finanças de ' + e.nome + '*',
  '💼 Caixa: ' + barra(pendente(e), capCx(e)) + ' *' + R(pendente(e)) + '*', '💰 Saldo: *' + R(u.reais) + '*',
  '🔥 Contratos: ' + '🔥'.repeat(e.seq) + '⬛'.repeat(5 - e.seq) + ' *x' + (1 + 0.05 * e.seq).toFixed(2) + '*', '',
  NUM[0] + ' 💰 *Coletar lucro*', NUM[1] + ' 📑 *Contratos* (risco e recompensa)', NUM[2] + ' 🛠️ *Melhorias* (permanentes)'] });
const contratos = (u, e, a) => ({ t: T.empresa, ask: true, passo: 'contrato', l: [...av(a), '📑 *Contratos disponíveis*',
  '🧠 Intelecto: *+' + Math.round(ib(u) * 100) + '%* de sucesso', '🔥 Sequência: *x' + (1 + 0.05 * e.seq).toFixed(2) + '*', '',
  ...CONTR.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    💵 ' + (x.cm ? R(x.cm * base(e)) : '🆓 Grátis') + ' • 💼 até ' + R(x.pay * base(e)) + ' • 🎲 ' + pc(x.ch + ib(u) + 0.03 * maxEst(e, 'Vendedor')) + '%'])] });
const melh = (u, e, a) => ({ t: T.empresa, ask: true, passo: 'melh', l: [...av(a), '🛠️ *Melhorias da empresa*', '💰 Saldo: *' + R(u.reais) + '*', '',
  ...UPS.flatMap((x, i) => { const lv = upLv(e, x.id); return [NUM[i] + ' ' + x.e + ' *' + x.n + '* ' + '▰'.repeat(lv) + '▱'.repeat(3 - lv), '    ' + x.d + (lv >= 3 ? ' • ✅ máx' : ' • 💵 ' + R(upCusto(e, x.id)))]; })] });
const neg = (u, e, a) => ({ t: T.empresa, ask: true, passo: 'neg', l: [...av(a), '🏗️ *Crescimento de ' + e.nome + '*', '💰 Saldo: *' + R(u.reais) + '*', '',
  NUM[0] + ' 📣 *Marketing*', '    💵 ' + R(400 * e.nivel) + ' • 🎲 ' + pc(0.6 + 0.04 * maxEst(e, 'Vendedor') + ib(u)) + '%',
  NUM[1] + ' ⬆️ *Expandir* ' + (e.nivel >= 5 ? '(nível máximo)' : '(' + R(Math.round(tipoDe(e.tipo).custo * e.nivel * 0.8)) + ')'), '    🏢 +1 nível e +1 vaga',
  NUM[2] + ' 🎪 *Eventos de fama*', '    🎈 🎤 📺 • sobe sua fama'] });

M.empresa = (u, C, a) => {
  const t = T.empresa;
  if (!u.empresa) {
    const nome = C.args.join(' ').trim().slice(0, 30);
    if (!nome) return { t, l: [...av(a), '🏢 Você ainda não tem empresa!', '', '✍️ Use: *!empresa <nome>*', 'Ex: *!empresa Tech Solutions*', '', ...TIPOS.flatMap(x => [x.e + ' *' + x.n + '* — ' + R(x.custo), '   📈 até ' + R(x.hora * CAP_H) + ' a cada 12h'])] };
    return { t, ask: true, passo: 'criar', dados: { nome }, l: [...av(a), '🏢 *' + nome + '*', '💰 Saldo: *' + R(u.reais) + '*', '', 'Escolha o tipo do negócio:', '', ...TIPOS.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    💵 ' + R(x.custo) + ' • 📈 ' + R(x.hora) + '/h'])] };
  }
  const e = normEmp(u.empresa), tp = tipoDe(e.tipo), ft = tierFama(e.rep), nx = FAMA[ft + 1], top = ord(e)[0], it = u.intelecto || 0;
  return { t, ask: true, passo: 'painel', l: [...av(a), tp.e + ' *' + e.nome + '*', tp.n + ' • nível ' + ESTR(e.nivel), '🏅 ' + titulo(e),
    '🧠 ' + barra(it, 100) + ' *' + it + '/100*', ...(u.procurado ? ['🚨 Procurado: *' + u.procurado + '*'] : []),
    '📣 ' + FAMA[ft][1] + ' ' + barra(nx ? e.rep - FAMA[ft][0] : 1, nx ? nx[0] - FAMA[ft][0] : 1) + ' *' + e.rep + '*',
    '👥 Equipe: *' + e.staff.length + '/' + vagas(e) + '*' + (top ? ' • 🏅 ' + top.nome + ' ' + '⭐'.repeat(top.est) : ''),
    '💼 Caixa: ' + barra(pendente(e), capCx(e)) + ' *' + R(pendente(e)) + '*', '📈 Rende *' + R(horaReal(e)) + '/h* (até ' + capH(e) + 'h)', '',
    NUM[0] + ' 💰 *Finanças* (lucro, contratos, melhorias)', NUM[1] + ' 👥 *Equipe* (contratar e evoluir)', NUM[2] + ' 🏗️ *Crescimento* (marketing, expandir, eventos)'] };
};

A.empresa = (u, C, S, n) => {
  const t = T.empresa, p = S.passo;
  if (p === 'criar') {
    if (u.empresa) return M.empresa(u, C);
    const tp = TIPOS[n - 1]; if (!tp) return M.empresa(u, C);
    if ((u.reais || 0) < tp.custo) return M.empresa(u, C, '💸 Você precisa de *' + R(tp.custo) + '* (tem ' + R(u.reais) + ').');
    u.reais -= tp.custo;
    u.empresa = { nome: S.dados.nome, desde: Date.now(), tipo: tp.id, nivel: 1, ult: Date.now(), bonus: 0, rep: 0, totalLucro: 0, staff: [], up: {}, seq: 0 };
    u.ultimaEmpresa = Date.now();
    noticiar('empresa', C.sender, '🏢 {a} abriu a empresa ' + S.dados.nome + ' (' + tp.n + ').');
    return { t, l: ['🎉 *Empresa criada!*', '', tp.e + ' *' + S.dados.nome + '* (' + tp.n + ')', '💵 Investimento: *' + R(tp.custo) + '*', '📈 Rende *' + R(tp.hora) + '/h*', '', '🕊️ Agora é patrão! Use *!empresa* pra gerir, contratar e ficar famoso.'] };
  }
  if (!u.empresa) return M.empresa(u, C);
  const e = normEmp(u.empresa), tp = tipoDe(e.tipo), ft = tierFama(e.rep);

  if (p === 'painel') return n === 1 ? fin(u, e) : n === 2 ? eq(e) : neg(u, e);

  if (p === 'fin') {
    if (n === 2) return contratos(u, e);
    if (n === 3) return melh(u, e);
    let pend = pendente(e);
    if (pend < 50) return fin(u, e, '⏳ O caixa ainda está vazio. Volte daqui a pouco.');
    const ev = [], sg = maxEst(e, 'Segurança'), t0 = titulo(e);
    if (sg) { const x = Math.floor(pend * 0.02 * sg); pend += x; ev.push('🛡️ Segurança evitou furtos: *+' + R(x) + '*'); }
    const pAss = Math.max(0.02, 0.10 - 0.03 * upLv(e, 'seg') - 0.01 * sg);
    const pFis = Math.max(0.03, 0.15 - 0.02 * maxEst(e, 'Contador') - 0.03 * upLv(e, 'seg'));
    const r = Math.random();
    if (r < pAss) { const m = Math.floor(pend * 0.15); pend -= m; ev.push('🚨 *Assalto à empresa!* Levaram *' + R(m) + '*.'); noticiar('crime', C.sender, '🚨 A empresa ' + e.nome + ' de {a} foi assaltada! Prejuízo de ' + R(m) + '.'); }
    else if (r < pAss + pFis) { const m = Math.floor(pend * 0.1); pend -= m; ev.push('🧾 Fiscalização! Multa de *' + R(m) + '*.'); }
    else if (r < pAss + pFis + 0.15 + 0.02 * ft) { const b = Math.floor(pend * 0.2); pend += b; ev.push('🌟 Cliente VIP! Bônus de *' + R(b) + '*.'); }
    u.reais = (u.reais || 0) + pend; e.totalLucro += pend; e.ult = Date.now(); e.bonus = 0;
    const t1 = titulo(e);
    if (t1 !== t0) { ev.push('🏅 Novo título: *' + t1 + '*'); noticiar('empresa', C.sender, '🏅 {a} agora é ' + t1 + ' com a empresa ' + e.nome + '!'); }
    else if (pend >= 10000) noticiar('empresa', C.sender, '💰 {a} faturou ' + R(pend) + ' na empresa ' + e.nome + '.');
    return { t, l: ['💰 *Lucro coletado!*', '', '💵 Recebeu: *' + R(pend) + '*', ...ev, '💰 Saldo: *' + R(u.reais) + '*', '📊 Lucro total: *' + R(e.totalLucro) + '*', '🏅 ' + titulo(e)] };
  }

  if (p === 'contrato') {
    const x = CONTR[n - 1];
    if (!x) return contratos(u, e);
    if (e.ctCd > Date.now()) return contratos(u, e, '⏳ Novo contrato em *' + falta(e.ctCd) + ' min*.');
    const custo = x.cm * base(e);
    if ((u.reais || 0) < custo) return contratos(u, e, '💸 Esse contrato custa *' + R(custo) + '*.');
    u.reais -= custo; e.ctCd = Date.now() + 6 * MIN;
    if (Math.random() < cl(x.ch + ib(u) + 0.03 * maxEst(e, 'Vendedor'))) {
      fecha(e);
      const pay = Math.floor(x.pay * base(e) * (1 + 0.05 * e.seq));
      e.bonus += pay; e.seq = Math.min(5, e.seq + 1); e.rep += x.fama;
      const up = fm(C, e, ft);
      if (n === 3) noticiar('empresa', C.sender, '🌐 {a} fechou um contrato internacional para a empresa ' + e.nome + '!');
      return { t, l: [x.e + ' *' + x.n + ' fechado!*', '', '💼 +' + R(pay) + ' no caixa', '📣 Fama: *+' + x.fama + '*', '🔥 Sequência: *x' + (1 + 0.05 * e.seq).toFixed(2) + '*', ...(custo ? ['💵 Investiu: *' + R(custo) + '*'] : []), ...(up ? ['', up] : []), '', '⏳ Próximo contrato em 6 min.'] };
    }
    e.seq = 0;
    return { t, l: [x.e + ' *' + x.n + '* não saiu...', '', '😬 O cliente desistiu na última hora.', ...(custo ? ['💵 Perdeu: *' + R(custo) + '*'] : []), '🔥 Sequência zerada.', '', '⏳ Próximo contrato em 6 min.'] };
  }

  if (p === 'melh') {
    const x = UPS[n - 1];
    if (!x) return melh(u, e);
    const lv = upLv(e, x.id);
    if (lv >= 3) return melh(u, e, '✅ *' + x.n + '* já está no máximo!');
    const c = upCusto(e, x.id);
    if ((u.reais || 0) < c) return melh(u, e, '💸 Essa melhoria custa *' + R(c) + '*.');
    fecha(e); u.reais -= c; e.up[x.id] = lv + 1;
    return melh(u, e, '✅ *' + x.n + '* subiu pro nível *' + (lv + 1) + '*!');
  }

  if (p === 'equipe') {
    if (n === 1) {
      if (e.staff.length >= vagas(e)) return eq(e, '🚫 Equipe cheia! Expanda a empresa pra abrir vagas.');
      return cand(u, e, gerar(e), 0);
      return { t, ask: true, passo: 'contratar', dados: { cands }, l: ['👤 *Candidatos* (do melhor ao pior)', '💰 Saldo: *' + R(u.reais) + '*', '',
        ...cands.flatMap((c, i) => [NUM[i] + ' ' + ESTR(c.est) + ' ' + c.emoji + ' *' + c.nome + '* • ' + c.cargo, '    💵 ' + R(HIRE[c.est]) + ' • 📈 +' + Math.round(BON[c.est] * 100) + '% • ' + PERK[c.cargo]])] };
    }
    if (n === 2) {
      const lista = e.staff.filter(x => x.est < 5).sort((a, b) => a.est - b.est).slice(0, 3);
      if (!lista.length) return eq(e, e.staff.length ? '🏆 Todos já são 5 estrelas!' : '😶 Você não tem ninguém pra evoluir.');
      return { t, ask: true, passo: 'evoluir', dados: { ids: lista.map(x => x.nome) }, l: ['⬆️ *Evoluir funcionário*', '💰 Saldo: *' + R(u.reais) + '*', '',
        ...lista.flatMap((x, i) => [NUM[i] + ' ' + x.emoji + ' *' + x.nome + '* • ' + x.cargo, '    ' + ESTR(x.est) + ' ➜ ' + ESTR(x.est + 1), '    💵 ' + R(custoEvo(e, x)) + ' • 🎲 ' + Math.round(EVO_CH[x.est + 1] * 100) + '%'])] };
    }
    const lista = [...e.staff].sort((a, b) => a.est - b.est).slice(0, 3);
    if (!lista.length) return eq(e, '😶 Não tem ninguém pra dispensar.');
    return { t, ask: true, passo: 'dispensar', dados: { ids: lista.map(x => x.nome) }, l: ['🚪 *Dispensar* (devolve 30% da contratação)', '',
      ...lista.flatMap((x, i) => [NUM[i] + ' ' + x.emoji + ' *' + x.nome + '* • ' + x.cargo, '    ' + ESTR(x.est) + ' • 💵 +' + R(Math.floor(HIRE[x.est] * 0.3))])] };
  }

  if (p === 'contratar') {
    const cs = S.dados.cands || [];
    if (n > 3) return cand(u, e, cs, (S.dados.pag || 0) + (n === 4 ? 1 : -1));
    const c = cs[(S.dados.pag || 0) * 3 + n - 1];
    if (!c) return eq(e);
    if (e.staff.length >= vagas(e)) return eq(e, '🚫 Equipe cheia!');
    if (e.staff.some(x => x.nome === c.nome)) return eq(e, '❌ Esse candidato já foi contratado.');
    if ((u.reais || 0) < HIRE[c.est]) return eq(e, '💸 Contratar *' + c.nome + '* custa *' + R(HIRE[c.est]) + '*.');
    fecha(e); u.reais -= HIRE[c.est]; e.staff.push({ nome: c.nome, emoji: c.emoji, cargo: c.cargo, est: c.est });
    if (c.est === 5) noticiar('empresa', C.sender, '⭐ {a} contratou ' + c.nome + ' (⭐⭐⭐⭐⭐) pra empresa ' + e.nome + '!');
    return eq(e, '✅ *' + c.nome + '* (' + c.cargo + ' ' + ESTR(c.est) + ') entrou na equipe!');
  }

  if (p === 'evoluir') {
    const x = e.staff.find(y => y.nome === (S.dados.ids || [])[n - 1]);
    if (!x || x.est >= 5) return eq(e);
    if (e.evoCd > Date.now()) return eq(e, '⏳ Próximo treinamento em *' + falta(e.evoCd) + ' min*.');
    const custo = custoEvo(e, x);
    if ((u.reais || 0) < custo) return eq(e, '💸 O treinamento custa *' + R(custo) + '*.');
    u.reais -= custo; e.evoCd = Date.now() + 5 * MIN;
    if (Math.random() < EVO_CH[x.est + 1]) { fecha(e); x.est++; return eq(e, '🎉 *' + x.nome + '* evoluiu pra ' + ESTR(x.est) + '!'); }
    return eq(e, '😓 O treinamento de *' + x.nome + '* não rendeu. Perdeu *' + R(custo) + '*.');
  }

  if (p === 'dispensar') {
    const x = e.staff.find(y => y.nome === (S.dados.ids || [])[n - 1]);
    if (!x) return eq(e);
    fecha(e); e.staff = e.staff.filter(y => y !== x);
    const rf = Math.floor(HIRE[x.est] * 0.3); u.reais = (u.reais || 0) + rf;
    return eq(e, '🚪 *' + x.nome + '* foi dispensado(a). Você recebeu *' + R(rf) + '*.');
  }

  if (p === 'neg') {
    if (n === 1) {
      const custo = 400 * e.nivel;
      if (e.mktCd > Date.now()) return neg(u, e, '⏳ Nova campanha em *' + falta(e.mktCd) + ' min*.');
      if ((u.reais || 0) < custo) return neg(u, e, '💸 A campanha custa *' + R(custo) + '*.');
      u.reais -= custo; e.mktCd = Date.now() + 5 * MIN;
      if (Math.random() < cl(0.6 + 0.04 * maxEst(e, 'Vendedor') + ib(u))) {
        fecha(e); const ex = base(e) * 3; e.bonus += ex; e.rep++;
        const up = fm(C, e, ft);
        return { t, l: ['📣 *Campanha bombou!*', '', '💼 +' + R(ex) + ' no caixa', '📣 Fama: *' + e.rep + '*', '💵 Gastou: *' + R(custo) + '*', ...(up ? ['', up] : [])] };
      }
      return { t, l: ['📉 A campanha não rendeu...', '💵 Gastou: *' + R(custo) + '*', '', '💡 Tente de novo em 5 min.'] };
    }
    if (n === 2) {
      if (e.nivel >= 5) return neg(u, e, '👑 Sua empresa já está no nível máximo!');
      const custoUp = Math.round(tp.custo * e.nivel * 0.8);
      if ((u.reais || 0) < custoUp) return neg(u, e, '💸 Expandir custa *' + R(custoUp) + '*.');
      fecha(e); u.reais -= custoUp; e.nivel++;
      if (e.nivel >= 3) noticiar('empresa', C.sender, '🏗️ {a} expandiu a empresa ' + e.nome + ' pro nível ' + e.nivel + '!');
      return { t, l: ['⬆️ *Empresa expandida!*', '', tp.e + ' *' + e.nome + '* agora é nível *' + e.nivel + '*', '📈 Rende *' + R(horaReal(e)) + '/h*', '👥 Vagas na equipe: *' + vagas(e) + '*', '💵 Gastou: *' + R(custoUp) + '*'] };
    }
    return { t, ask: true, passo: 'evento', l: ['🎪 *Eventos de fama*', '💰 Saldo: *' + R(u.reais) + '*', '',
      ...EVENTOS.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    💵 ' + R(x.c * e.nivel) + ' • 📣 +' + x.fama + ' fama • 🎲 ' + pc(x.ch + 0.03 * maxEst(e, 'Designer') + ib(u)) + '%'])] };
  }

  if (p === 'evento') {
    const x = EVENTOS[n - 1];
    if (!x) return neg(u, e);
    if (e.evCd > Date.now()) return neg(u, e, '⏳ Próximo evento em *' + falta(e.evCd) + ' min*.');
    const custo = x.c * e.nivel;
    if ((u.reais || 0) < custo) return neg(u, e, '💸 Esse evento custa *' + R(custo) + '*.');
    u.reais -= custo; e.evCd = Date.now() + 8 * MIN;
    if (Math.random() < cl(x.ch + 0.03 * maxEst(e, 'Designer') + ib(u))) {
      fecha(e); const cx = base(e) * x.cx; e.bonus += cx; e.rep += x.fama;
      const up = fm(C, e, ft);
      if (n >= 2) noticiar('empresa', C.sender, x.e + ' ' + x.n + ' bombou na empresa ' + e.nome + ' de {a}!');
      return { t, l: [x.e + ' *' + x.n + ' foi um sucesso!*', '', '📣 Fama: *+' + x.fama + '* (total ' + e.rep + ')', '💼 +' + R(cx) + ' no caixa', '💵 Gastou: *' + R(custo) + '*', ...(up ? ['', up] : [])] };
    }
    return { t, l: [x.e + ' *' + x.n + '* deu errado...', '', '😬 Pouca gente apareceu.', '💵 Gastou: *' + R(custo) + '*', '', '⏳ Próximo evento em 8 min.'] };
  }
  return M.empresa(u, C);
};


// ───────────── Entradas ─────────────
export async function abrirCarreira(tp, sock, from, msg, sender, deps) {
  const C = { sock, from, msg, sender, shizukiUser: deps.shizukiUser, salvarShizuki: deps.salvarShizuki, D: deps.SHIZUKI_DATA, args: deps.args || [] };
  try {
    const u = C.shizukiUser(sender);
    const pm = presoMin(u);
    if (pm && ['bico', 'promo', 'ferias', 'empresa'].includes(tp)) { await sock.sendMessage(from, { text: '⛓️ Você está preso! Faltam *' + pm + ' min*.\n💡 !fianca | !fugir' }, { quoted: msg }); return; }
    const r = M[tp](u, C);
    C.salvarShizuki(sender, u);
    await mostrar(C, tp, r);
  } catch (err) {
    console.log('[carreira]', err.stack);
    await sock.sendMessage(from, { text: '⚠️ Erro: ' + err.message }, { quoted: msg });
  }
}

export async function tratarCarreira(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki, SHIZUKI_DATA }) {
  if (!stanzaId) return false;
  const S = estados.get(stanzaId);
  if (!S || key(sender) !== S.dono) return false;
  const t = String(text || '').trim();
  if (!/^[1-5]$/.test(t)) return false;
  if (Number(t) > 3 && !(S.dados && S.dados.cands)) return false;
  const C = { sock, from, msg, sender, shizukiUser, salvarShizuki, D: SHIZUKI_DATA, args: S.dados && S.dados.nome ? [S.dados.nome] : [] };
  try {
    estados.delete(stanzaId);
    if (Date.now() > S.exp) { await sock.sendMessage(from, { text: '⌛ Essa caixa expirou. Use o comando de novo.' }, { quoted: msg }); return true; }
    const u = shizukiUser(sender);
    const r = A[S.tp](u, C, S, Number(t));
    salvarShizuki(sender, u);
    await mostrar(C, S.tp, r);
  } catch (err) {
    console.log('[carreira]', err.stack);
    await sock.sendMessage(from, { text: '⚠️ Erro: ' + err.message }, { quoted: msg });
  }
  return true;
}
