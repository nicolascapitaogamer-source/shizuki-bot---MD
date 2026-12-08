import { perderVida } from './hospital.js';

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
const chancePromo = u => Math.min(0.85, 0.2 + Math.min(0.2, (u.totalTrabalhos || 0) / 200) + (cr(u).promoBonus || 0) + (u.intelecto || 0) / 100 * 0.15);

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
      u.emprego = dest.id; c.promoBonus = 0;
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
  u.ferias = Date.now() + f.min * MIN;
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
  if (n === 1) { u.emprego = null; return { t, l: ['💔 Você pediu demissão de *' + e.nome + '*.', '', '💰 Saldo: *' + R(u.reais) + '*', '🕊️ Agora você está desempregado.', '💡 *!empregos* pra recomeçar.'] }; }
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
    '💸 Pensão: *R$ 300/dia*'] };
};
A.aposentar = (u, C, S, n) => {
  const t = T.aposentar;
  if (u.aposentado || !emprego(u, C)) return M.aposentar(u, C);
  const tr = u.totalTrabalhos || 0, it = u.intelecto || 0;
  let nome, bonus;
  if (n === 1) { nome = '⏩ Antecipada'; bonus = tr * 10; }
  else if (n === 2) { if (tr < 50) return M.aposentar(u, C, '🔒 A integral exige *50* trabalhos (você: ' + tr + ').'); nome = '🏅 Integral'; bonus = Math.min(20000, tr * 40); }
  else { if (tr < 100 || it < 70) return M.aposentar(u, C, '🔒 Mentor exige *100* trabalhos e intelecto *70*.'); nome = '🎓 Mentor'; bonus = Math.min(50000, tr * 80); }
  u.aposentado = true; u.emprego = null; u.ultimaAposentadoria = Date.now(); u.reais = (u.reais || 0) + bonus;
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
  else { const r = Math.random(); if (r < 0.3) { ganho = 0; l.push('😡 Levou um calote... saiu sem nada.'); } else if (r < 0.8) { ganho = rnd(150, 350); l.push('🎲 Bico deu certo!'); } else { ganho = rnd(500, 900); l.push('🎰 *JACKPOT!* O cliente pagou muito bem!'); } }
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
const TIPOS = [
  { id: 'loja', e: '🏪', n: 'Loja de bairro', custo: 5000, hora: 120 },
  { id: 'startup', e: '💻', n: 'Startup', custo: 15000, hora: 320 },
  { id: 'industria', e: '🏭', n: 'Indústria', custo: 40000, hora: 800 }
];
const CAP_H = 12;
const tipoDe = id => TIPOS.find(x => x.id === id) || TIPOS[0];
const normEmp = e => { e.tipo = e.tipo || 'loja'; e.nivel = e.nivel || 1; e.ult = e.ult || Date.now(); e.bonus = e.bonus || 0; e.rep = e.rep || 0; e.totalLucro = e.totalLucro || 0; return e; };
const pendente = e => { const tp = tipoDe(e.tipo); const h = Math.min(CAP_H, (Date.now() - e.ult) / 3600000); return Math.floor(h * tp.hora * e.nivel) + e.bonus; };

M.empresa = (u, C, a) => {
  const t = T.empresa;
  if (!u.empresa) {
    const nome = C.args.join(' ').trim().slice(0, 30);
    if (!nome) return { t, l: [...av(a), '🏢 Você ainda não tem empresa!', '', '✍️ Use: *!empresa <nome>*', 'Ex: *!empresa Tech Solutions*', '', ...TIPOS.flatMap(x => [x.e + ' *' + x.n + '* — ' + R(x.custo), '   📈 até ' + R(x.hora * CAP_H) + ' a cada 12h'])] };
    return { t, ask: true, passo: 'criar', dados: { nome }, l: [...av(a), '🏢 *' + nome + '*', '💰 Saldo: *' + R(u.reais) + '*', '', 'Escolha o tipo do negócio:', '', ...TIPOS.flatMap((x, i) => [NUM[i] + ' ' + x.e + ' *' + x.n + '*', '    💵 ' + R(x.custo) + ' • 📈 ' + R(x.hora) + '/h'])] };
  }
  const e = normEmp(u.empresa), tp = tipoDe(e.tipo), pend = pendente(e), cap = tp.hora * e.nivel * CAP_H;
  const custoUp = Math.round(tp.custo * e.nivel * 0.8);
  return { t, ask: true, passo: 'painel', l: [...av(a), tp.e + ' *' + e.nome + '*', tp.n + ' • nível ' + '⭐'.repeat(e.nivel) + '☆'.repeat(5 - e.nivel), '📣 Reputação: *' + e.rep + '*',
    '💼 Caixa: ' + barra(pend, cap) + ' *' + R(pend) + '*', '📈 Rende *' + R(tp.hora * e.nivel) + '/h* (acumula até 12h)', '',
    NUM[0] + ' 💰 *Coletar lucro*', NUM[1] + ' 📣 *Marketing* (' + R(400 * e.nivel) + ')', NUM[2] + ' ⬆️ *Expandir* ' + (e.nivel >= 5 ? '(nível máximo)' : '(' + R(custoUp) + ')')] };
};
A.empresa = (u, C, S, n) => {
  const t = T.empresa;
  if (S.passo === 'criar') {
    if (u.empresa) return M.empresa(u, C);
    const tp = TIPOS[n - 1]; if (!tp) return M.empresa(u, C);
    if ((u.reais || 0) < tp.custo) return M.empresa(u, C, '💸 Você precisa de *' + R(tp.custo) + '* (tem ' + R(u.reais) + ').');
    u.reais -= tp.custo;
    u.empresa = { nome: S.dados.nome, desde: Date.now(), tipo: tp.id, nivel: 1, ult: Date.now(), bonus: 0, rep: 0, totalLucro: 0 };
    u.ultimaEmpresa = Date.now();
    return { t, l: ['🎉 *Empresa criada!*', '', tp.e + ' *' + S.dados.nome + '* (' + tp.n + ')', '💵 Investimento: *' + R(tp.custo) + '*', '📈 Rende *' + R(tp.hora) + '/h*', '', '🕊️ Agora é patrão! Use *!empresa* pra gerir.'] };
  }
  if (!u.empresa) return M.empresa(u, C);
  const e = normEmp(u.empresa), tp = tipoDe(e.tipo);
  if (n === 1) {
    let pend = pendente(e);
    if (pend < 50) return M.empresa(u, C, '⏳ O caixa ainda está vazio. Volte daqui a pouco.');
    let ev = '';
    if (pct(0.15)) { const m = Math.floor(pend * 0.1); pend -= m; ev = '🧾 Fiscalização! Multa de *' + R(m) + '*.'; }
    else if (pct(0.15)) { const b = Math.floor(pend * 0.2); pend += b; ev = '🌟 Cliente VIP! Bônus de *' + R(b) + '*.'; }
    u.reais = (u.reais || 0) + pend; e.totalLucro += pend; e.ult = Date.now(); e.bonus = 0;
    return { t, l: ['💰 *Lucro coletado!*', '', '💵 Recebeu: *' + R(pend) + '*', ...(ev ? [ev] : []), '💰 Saldo: *' + R(u.reais) + '*', '📊 Lucro total: *' + R(e.totalLucro) + '*'] };
  }
  if (n === 2) {
    const custo = 400 * e.nivel;
    if (e.mktCd > Date.now()) return M.empresa(u, C, '⏳ Nova campanha em *' + falta(e.mktCd) + ' min*.');
    if ((u.reais || 0) < custo) return M.empresa(u, C, '💸 A campanha custa *' + R(custo) + '*.');
    u.reais -= custo; e.mktCd = Date.now() + 5 * MIN;
    if (pct(0.6)) { const ex = tp.hora * e.nivel * 3; e.bonus += ex; e.rep++; return { t, l: ['📣 *Campanha bombou!*', '', '💼 +' + R(ex) + ' no caixa', '⭐ Reputação: *' + e.rep + '*', '💵 Gastou: *' + R(custo) + '*'] }; }
    return { t, l: ['📉 A campanha não rendeu...', '💵 Gastou: *' + R(custo) + '*', '', '💡 Tente de novo em 5 min.'] };
  }
  if (e.nivel >= 5) return M.empresa(u, C, '👑 Sua empresa já está no nível máximo!');
  const custoUp = Math.round(tp.custo * e.nivel * 0.8);
  if ((u.reais || 0) < custoUp) return M.empresa(u, C, '💸 Expandir custa *' + R(custoUp) + '*.');
  e.bonus = pendente(e); e.ult = Date.now(); u.reais -= custoUp; e.nivel++;
  return { t, l: ['⬆️ *Empresa expandida!*', '', tp.e + ' *' + e.nome + '* agora é nível *' + e.nivel + '*', '📈 Rende *' + R(tp.hora * e.nivel) + '/h*', '💵 Gastou: *' + R(custoUp) + '*'] };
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
  if (!/^[123]$/.test(t)) return false;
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
