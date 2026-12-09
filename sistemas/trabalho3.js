const MIN = 60000, HORA = 3600000, DIA = 24 * HORA;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const barra = (v, m) => { const c = clamp(Math.round(((v || 0) / m) * 10), 0, 10); return '▰'.repeat(c) + '▱'.repeat(10 - c); };
const dur = ms => {
  const s = Math.max(1, Math.ceil(ms / 1000));
  if (s >= 86400) return Math.floor(s / 86400) + 'd ' + Math.floor((s % 86400) / 3600) + 'h';
  if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'min';
  if (s >= 60) return Math.floor(s / 60) + 'min';
  return s + 's';
};
const NUM = ['', '1️⃣', '2️⃣', '3️⃣'];
const RODAPE = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];
const semEn = (u, n) => (u.energia || 0) <= 100 && (u.energia || 0) < n;
const agoraSP = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
const FR = {
  curso: { a: t => '┏━━◆ ' + t + ' ◆━━┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━┛' },
  metas: { a: t => '╭─⟡ ' + t + ' ⟡─╮', s: '│ ', b: '╰──────────────────╯' },
  bonus: { a: t => '╔═══ ' + t + ' ═══╗', s: '║ ', b: '╚══════════════════╝' },
  aumento: { a: t => '◢◤ ' + t + ' ◥◣', s: '▎ ', b: '◥◣━━━━━━━━━━━━◢◤' },
  burn: { a: t => '⚠━━ ' + t + ' ━━⚠', s: '┃ ', b: '⚠━━━━━━━━━━━━━━⚠' }
};
const TIT = { curso: '🎓 𝐂𝐔𝐑𝐒𝐎𝐒', metas: '🎯 𝐌𝐄𝐓𝐀𝐒', bonus: '💸 𝐁𝐎𝐍𝐔𝐒', aumento: '📊 𝐀𝐔𝐌𝐄𝐍𝐓𝐎', burn: '💤 𝐁𝐔𝐑𝐍𝐎𝐔𝐓' };
const box = (tp, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(TIT[tp]), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };
async function enviar(C, tp, l, estado) {
  const env = await C.sock.sendMessage(C.from, { text: box(tp, l), mentions: [C.sender] }, { quoted: C.msg });
  if (estado && env && env.key) estados.set(env.key.id, { dono: key(C.sender), exp: Date.now() + 3 * MIN, ...estado });
}

// ───────── 💤 BURNOUT ─────────
export function checarBurnout(u, salvar, sender) {
  const b = u && u.burn;
  if (!b || Date.now() - (b.t || 0) >= 2 * HORA) return null;
  if ((u.ferias && Date.now() < u.ferias) || (u.internado && Date.now() < u.internado.ate)) { u.burn = null; salvar(sender, u); return null; }
  if ((b.n || 0) < 8) return null;
  return box('burn', ['😵 Você trabalhou demais e entrou em *burnout*!', '🚫 Trabalho bloqueado por *' + dur(2 * HORA - (Date.now() - b.t)) + '*', '', 'Pra voltar já:', '🏖️ *!ferias* (descansar de verdade)', '🛏️ *!internar* (tratamento no hospital)', '😴 *!dormir* e esperar passar']);
}

// ───────── 🎓 CURSOS ─────────
const CURSOS3 = [
  { e: '🏫', n: 'Faculdade', custo: 15000, int: 10, en: 40, cd: 12 * HORA },
  { e: '🧪', n: 'Pós-graduação', custo: 25000, int: 15, en: 50, cd: 18 * HORA },
  { e: '🎓', n: 'MBA', custo: 40000, int: 20, en: 60, cd: 24 * HORA }
];
export async function cursoCmd(C) {
  const u = C.shizukiUser(C.sender), v = Math.min(100, u.intelecto || 0), esp = (u.cursoLongoCd || 0) - Date.now();
  const l = ['🧠 ' + barra(v, 100) + ' *' + v + '/100*', '💰 Saldo: *' + R(u.reais) + '*', esp > 0 ? '⏳ Próximo curso em *' + dur(esp) + '*' : '✅ Matrículas abertas', ''];
  CURSOS3.forEach((c, i) => l.push(NUM[i + 1] + ' ' + c.e + ' *' + c.n + '*', '    💵 ' + R(c.custo) + ' • 🧠 *+' + c.int + '* • ⚡ -' + c.en + ' • ⏳ ' + (c.cd / HORA) + 'h', ''));
  l.push(...RODAPE.slice(1));
  return enviar(C, 'curso', l, { tipo: 'curso' });
}

// ───────── 🎯 METAS ─────────
const METAS = [
  { e: '🛠️', n: 'Dedicado', d: '10 turnos de trabalho', r: '15% do que ganhou na semana', alvo: 10 },
  { e: '📚', n: 'Estudioso', d: '+5 de intelecto', r: 'felicidade +10 e reputação +3', alvo: 5 },
  { e: '🏅', n: 'Profissional', d: '+8 de reputação', r: '10% do que ganhou na semana', alvo: 8 }
];
const sem = u => {
  const m = u.metas;
  if (!m || Date.now() - m.ini >= 7 * DIA) u.metas = { ini: Date.now(), t0: u.totalTrabalhos || 0, g0: u.totalGanho || 0, i0: u.intelecto || 0, r0: u.rep || 0, resg: [false, false, false] };
  return u.metas;
};
const prog = (u, m) => [Math.max(0, (u.totalTrabalhos || 0) - m.t0), Math.max(0, (u.intelecto || 0) - m.i0), Math.max(0, (u.rep || 0) - m.r0)];
export async function metasCmd(C) {
  const u = C.shizukiUser(C.sender), m = sem(u), p = prog(u, m);
  C.salvarShizuki(C.sender, u);
  const l = ['🗓️ Semana nova em *' + dur(7 * DIA - (Date.now() - m.ini)) + '*', ''];
  METAS.forEach((x, i) => {
    const pr = Math.min(x.alvo, p[i]);
    l.push(NUM[i + 1] + ' ' + x.e + ' *' + x.n + '* • ' + x.d, '    ' + barra(pr, x.alvo) + ' *' + pr + '/' + x.alvo + '*', '    🎁 ' + x.r + (m.resg[i] ? ' • ✅ resgatado' : pr >= x.alvo ? ' • 🎉 *pronto!*' : ''), '');
  });
  l.push('Marque esta mensagem e', 'responda o número da meta pra resgatar:', '⏳ _Você tem 3 minutos._');
  return enviar(C, 'metas', l, { tipo: 'metas' });
}

// ───────── 💸 BÔNUS ─────────
const bn = u => (u.bn = u.bn || { base: u.totalGanho || 0, base13: u.totalGanho || 0, ult: 0, ano13: 0 });
export async function bonusCmd(C) {
  const u = C.shizukiUser(C.sender), b = bn(u), tot = u.totalGanho || 0, dez = agoraSP().getMonth() === 11;
  C.salvarShizuki(C.sender, u);
  const esp = (b.ult || 0) + 3 * DIA - Date.now();
  const l = ['🏅 Reputação: *' + (u.rep || 0) + '/100*', '',
    '1️⃣ 🏆 *Bônus de desempenho*', '    💰 Disponível: *' + R(Math.floor(Math.max(0, tot - b.base) * 0.10)) + '*' + (esp > 0 ? ' • ⏳ ' + dur(esp) : ''), '',
    '2️⃣ 🎄 *13º salário*', '    ' + (dez ? '💰 Disponível: *' + R(Math.floor(Math.max(0, tot - b.base13) * 0.25)) + '*' : '📅 Só em *dezembro*'), '',
    '3️⃣ 📋 *Meu resumo*', ...RODAPE];
  return enviar(C, 'bonus', l, { tipo: 'bonus' });
}

// ───────── 📊 AUMENTO ─────────
export async function aumentoCmd(C) {
  const u = C.shizukiUser(C.sender), esp = (u.aumentoCd || 0) - Date.now();
  const l = ['📈 Aumento atual: *+' + Math.round((u.aumento || 0) * 100) + '%* (teto 30%)', '🏅 Reputação: *' + (u.rep || 0) + '* • 🧠 Intelecto: *' + (u.intelecto || 0) + '*', esp > 0 ? '⏳ Próximo pedido em *' + dur(esp) + '*' : '✅ Chefe disponível', '',
    '1️⃣ 🙂 *Pedir educadamente*', '    🎯 chance média • +3%', '',
    '2️⃣ 📑 *Apresentar resultados*', '    🎯 chance alta • +5% • exige reputação *50*', '',
    '3️⃣ 😤 *Dar um ultimato*', '    🎯 arriscado • +8% • se falhar perde *10* de reputação', ...RODAPE];
  return enviar(C, 'aumento', l, { tipo: 'aumento' });
}

const ACT = {
  curso: (u, n) => {
    const c = CURSOS3[n - 1], T = l => ({ tp: 'curso', l });
    if ((u.intelecto || 0) >= 100) return T(['🏆 Seu intelecto já está no máximo!']);
    const esp = (u.cursoLongoCd || 0) - Date.now();
    if (esp > 0) return T(['⏳ Você está em aula. Próximo curso em *' + dur(esp) + '*.']);
    if ((u.reais || 0) < c.custo) return T(['💸 O curso custa *' + R(c.custo) + '*. Faltam *' + R(c.custo - (u.reais || 0)) + '*.']);
    if (semEn(u, c.en)) return T(['😴 Sem energia (precisa de *' + c.en + '*). Use *!dormir*.']);
    u.reais -= c.custo;
    if ((u.energia || 0) <= 100) u.energia = Math.max(0, (u.energia || 0) - c.en);
    const antes = u.intelecto || 0;
    u.intelecto = Math.min(100, antes + c.int); u.cursoLongoCd = Date.now() + c.cd;
    return T([c.e + ' *' + c.n + ' concluído!*', '', '🧠 ' + barra(u.intelecto, 100) + ' *' + u.intelecto + '/100* (+' + (u.intelecto - antes) + ')', '💸 *-' + R(c.custo) + '*', '⏳ Próximo curso em *' + dur(c.cd) + '*', '', '💡 Veja as vagas liberadas em *!intelecto*']);
  },
  metas: (u, n) => {
    const m = sem(u), p = prog(u, m), i = n - 1, x = METAS[i], T = l => ({ tp: 'metas', l });
    if (m.resg[i]) return T(['✅ Você já resgatou *' + x.n + '* nesta semana.']);
    if (p[i] < x.alvo) return T(['⏳ Ainda falta: *' + p[i] + '/' + x.alvo + '* (' + x.d + ').']);
    const gSem = Math.max(0, (u.totalGanho || 0) - m.g0);
    m.resg[i] = true;
    if (i === 1) {
      u.felicidade = clamp((u.felicidade ?? 50) + 10, 0, 100); u.rep = clamp((u.rep || 0) + 3, 0, 100);
      return T(['🎉 Meta *' + x.n + '* cumprida!', '😊 Felicidade *+10* • 🏅 Reputação *+3*']);
    }
    const v = i === 0 ? Math.max(300, Math.floor(gSem * 0.15)) : Math.max(200, Math.floor(gSem * 0.10));
    u.reais = (u.reais || 0) + v;
    return T(['🎉 Meta *' + x.n + '* cumprida!', '💰 Bônus: *+' + R(v) + '*']);
  },
  bonus: (u, n) => {
    const b = bn(u), tot = u.totalGanho || 0, T = l => ({ tp: 'bonus', l });
    if (n === 3) return T(['💼 Emprego: *' + (u.emprego ? (u.emprego.nome || u.emprego.id || u.emprego) : 'nenhum') + '*', '💵 Total ganho: *' + R(tot) + '*', '🏆 Bônus acumulado: *' + R(Math.floor(Math.max(0, tot - b.base) * 0.10)) + '*', '🎄 13º acumulado: *' + R(Math.floor(Math.max(0, tot - b.base13) * 0.25)) + '*', '', '💡 O bônus rende 10% do que você ganha, o 13º rende 25%.']);
    if (!u.emprego) return T(['❌ Você precisa ter emprego!']);
    if (n === 1) {
      if ((u.rep || 0) < 20) return T(['🏅 O bônus exige reputação *20*. Você tem *' + (u.rep || 0) + '*.']);
      const esp = (b.ult || 0) + 3 * DIA - Date.now();
      if (esp > 0) return T(['⏳ Próximo bônus em *' + dur(esp) + '*.']);
      const v = Math.floor(Math.max(0, tot - b.base) * 0.10);
      if (v <= 0) return T(['📭 Ainda não há bônus acumulado. Trabalhe mais!']);
      u.reais = (u.reais || 0) + v; b.base = tot; b.ult = Date.now();
      return T(['🏆 *Bônus de desempenho pago!*', '💰 *+' + R(v) + '*', '⏳ Próximo em 3 dias']);
    }
    const hoje = agoraSP();
    if (hoje.getMonth() !== 11) return T(['🎄 O 13º só é pago em *dezembro*.']);
    if (b.ano13 === hoje.getFullYear()) return T(['✅ Você já recebeu o 13º deste ano.']);
    const v = Math.floor(Math.max(0, tot - b.base13) * 0.25);
    if (v <= 0) return T(['📭 Seu 13º está zerado. Trabalhe em dezembro!']);
    u.reais = (u.reais || 0) + v; b.base13 = tot; b.ano13 = hoje.getFullYear();
    return T(['🎄 *13º salário pago!*', '💰 *+' + R(v) + '*', '🎁 Feliz fim de ano!']);
  },
  aumento: (u, n) => {
    const T = l => ({ tp: 'aumento', l });
    if (!u.emprego) return T(['❌ Você precisa ter emprego!']);
    if ((u.totalTrabalhos || 0) < 30) return T(['📊 Faltam *' + (30 - (u.totalTrabalhos || 0)) + '* trabalhos pra pedir aumento.']);
    if ((u.aumento || 0) >= 0.30) return T(['👑 Você já está no teto de *+30%*!']);
    const esp = (u.aumentoCd || 0) - Date.now();
    if (esp > 0) return T(['⏳ O chefe está ocupado. Tente em *' + dur(esp) + '*.']);
    const rep = u.rep || 0, it = u.intelecto || 0;
    if (n === 2 && rep < 50) return T(['🏅 Apresentar resultados exige reputação *50*. Você tem *' + rep + '*.']);
    const chance = n === 1 ? 0.25 + rep * 0.003 : n === 2 ? 0.45 + rep * 0.0035 : 0.35 + it * 0.002;
    const ganho = [0, 0.03, 0.05, 0.08][n];
    u.aumentoCd = Date.now() + (n === 1 ? 2 : n === 2 ? 3 : 4) * DIA;
    if (Math.random() < chance) {
      u.aumento = Math.min(0.30, (u.aumento || 0) + ganho);
      return T(['🎉 *Aumento aprovado!*', '📈 Seu salário agora tem *+' + Math.round(u.aumento * 100) + '%*', '⏳ Próximo pedido em ' + dur(u.aumentoCd - Date.now())]);
    }
    const l = ['💔 O chefe negou o aumento...'];
    if (n === 3) { u.rep = clamp(rep - 10, 0, 100); l.push('🏅 Reputação *-10*'); }
    l.push('⏳ Tente de novo em ' + dur(u.aumentoCd - Date.now()));
    return T(l);
  }
};

export async function tratarTrabalho3(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  estados.delete(stanzaId);
  const u = deps.shizukiUser(sender);
  const r = ACT[st.tipo](u, Number(t));
  deps.salvarShizuki(sender, u);
  await sock.sendMessage(from, { text: box(r.tp, r.l), mentions: [sender] }, { quoted: msg });
  return true;
}
