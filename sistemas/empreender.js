const MIN = 60000;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const dur = ms => { const s = Math.max(1, Math.ceil(ms / 1000)); return s >= 60 ? Math.floor(s / 60) + 'min ' + (s % 60) + 's' : s + 's'; };
const RODAPE = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];
const PORTES = [
  { e: '🛒', n: 'Pequeno negócio', custo: 5000, ch: 0.90, nivel: 1, rep: 0, int: 0 },
  { e: '🏭', n: 'Negócio médio', custo: 25000, ch: 0.75, nivel: 2, rep: 2, int: 15 },
  { e: '🚀', n: 'Startup', custo: 80000, ch: 0.55, nivel: 3, rep: 6, int: 30 }
];
const FR = {
  main: { a: t => '╭◉━━ ' + t + ' ━━◉╮', s: '┃ ', b: '╰◉━━━━━━━━━━━━━━━◉╯' },
  ok: { a: t => '╔✦══ ' + t + ' ══✦╗', s: '║ ', b: '╚✦═══════════════✦╝' },
  falha: { a: t => '▛▀▀ ' + t + ' ▀▀▜', s: '▌ ', b: '▙▄▄▄▄▄▄▄▄▄▄▄▄▄▟' }
};
const TIT = { main: '🚀 𝐄𝐌𝐏𝐑𝐄𝐄𝐍𝐃𝐄𝐑', ok: '🎉 𝐍𝐄𝐆𝐎́𝐂𝐈𝐎 𝐀𝐁𝐄𝐑𝐓𝐎', falha: '💥 𝐍𝐄𝐆𝐎́𝐂𝐈𝐎 𝐅𝐀𝐋𝐈𝐔' };
const box = (tp, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(TIT[tp]), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };
async function enviar(C, tp, l, estado) {
  const env = await C.sock.sendMessage(C.from, { text: box(tp, l), mentions: [C.sender] }, { quoted: C.msg });
  if (estado && env && env.key) estados.set(env.key.id, { dono: key(C.sender), exp: Date.now() + 3 * MIN, ...estado });
}
const chance = (u, p) => {
  const dip = u.diplomas || {};
  return Math.max(0.05, Math.min(0.95, p.ch + Math.min(100, u.intelecto || 0) * 0.002 + Math.min(100, u.rep || 0) * 0.001 + Object.keys(dip).length * 0.01 + (dip.sebrae ? 0.05 : 0)));
};

export async function empreenderCmd(C) {
  const u = C.shizukiUser(C.sender);
  if (u.empresa) return enviar(C, 'falha', ['🏢 Você já tem uma empresa!', '', '💡 Gerencie em *!empresa*']);
  const esp = (u.empreenderCd || 0) - Date.now();
  const l = ['💰 Saldo: *' + R(u.reais) + '* • 🧠 Intelecto: *' + (u.intelecto || 0) + '*', esp > 0 ? '⏳ Nova tentativa em *' + dur(esp) + '*' : '✅ Pronto pra empreender', ''];
  PORTES.forEach((p, i) => l.push(['1️⃣', '2️⃣', '3️⃣'][i] + ' ' + p.e + ' *' + p.n + '*' + ((u.intelecto || 0) < p.int ? ' 🔒' : ''), '    💵 ' + R(p.custo) + ' • 🎯 chance *' + Math.round(chance(u, p) * 100) + '%*' + (p.int ? ' • 🧠 exige ' + p.int : ''), ''));
  l.push('💡 Diplomas (!curso) e reputação aumentam a chance', ...RODAPE);
  return enviar(C, 'main', l, { tipo: 'main' });
}

export async function tratarEmpreender(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  estados.delete(stanzaId);
  const C = { sock, from, msg, sender };
  const u = deps.shizukiUser(sender), p = PORTES[Number(t) - 1];
  const aviso = l => enviar(C, 'falha', l);
  if (u.empresa) { await aviso(['🏢 Você já tem uma empresa! Veja *!empresa*']); return true; }
  const esp = (u.empreenderCd || 0) - Date.now();
  if (esp > 0) { await aviso(['⏳ Nova tentativa em *' + dur(esp) + '*.']); return true; }
  if ((u.intelecto || 0) < p.int) { await aviso(['🔒 *' + p.n + '* exige intelecto *' + p.int + '*.', '💡 Faça cursos em *!curso*']); return true; }
  if ((u.reais || 0) < p.custo) { await aviso(['💸 *' + p.n + '* custa *' + R(p.custo) + '*.', 'Faltam *' + R(p.custo - (u.reais || 0)) + '*.']); return true; }
  const ch = chance(u, p);
  if (Math.random() < ch) {
    u.reais -= p.custo;
    const nome = 'Negócio ' + String(key(sender)).slice(-4);
    u.empresa = { nome, tipo: 'loja', nivel: p.nivel, ult: Date.now(), bonus: 0, rep: p.rep, totalLucro: 0, staff: [], up: {} };
    deps.salvarShizuki(sender, u);
    await enviar(C, 'ok', [p.e + ' *' + p.n + '* inaugurado!', '', '🏢 Nome: *' + nome + '* • nível *' + p.nivel + '*', '💸 Investimento: *-' + R(p.custo) + '*', '🎯 A chance era de ' + Math.round(ch * 100) + '%', '', '💡 Contrate gente, melhore e colete em *!empresa*']);
    return true;
  }
  const perda = Math.floor(p.custo * 0.5);
  u.reais -= perda; u.empreenderCd = Date.now() + 30 * MIN;
  deps.salvarShizuki(sender, u);
  await enviar(C, 'falha', ['😞 O negócio *não decolou*.', '', '💸 Você perdeu metade do investimento: *-' + R(perda) + '*', '🎯 A chance era de ' + Math.round(ch * 100) + '%', '⏳ Tente de novo em *30 min*']);
  return true;
}
