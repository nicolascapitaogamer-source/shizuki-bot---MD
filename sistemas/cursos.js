const MIN = 60000;
const CD = 20 * MIN;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const barra = v => { const c = Math.max(0, Math.min(10, Math.round((v || 0) / 10))); return '▰'.repeat(c) + '▱'.repeat(10 - c); };
const dur = ms => {
  const s = Math.max(1, Math.ceil(ms / 1000));
  if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'min';
  if (s >= 60) return Math.floor(s / 60) + 'min ' + (s % 60) + 's';
  return s + 's';
};
const NUM = ['', '1️⃣', '2️⃣', '3️⃣'];
const RODAPE = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];

export const CURSOS = [
  { id: 'senai', e: '🛠️', n: 'SENAI • Curso técnico', custo: 3000, int: 5, en: 20 },
  { id: 'senac', e: '🏪', n: 'SENAC • Gestão e vendas', custo: 3500, int: 6, en: 20 },
  { id: 'sebrae', e: '💡', n: 'SEBRAE • Empreendedorismo', custo: 4000, int: 6, en: 25 },
  { id: 'ingles', e: '🗣️', n: 'Inglês fluente', custo: 7000, int: 8, en: 30 },
  { id: 'bootcamp', e: '💻', n: 'Bootcamp de programação', custo: 8000, int: 8, en: 30 },
  { id: 'concurso', e: '📚', n: 'Preparatório de concurso', custo: 10000, int: 9, en: 35 },
  { id: 'faculdade', e: '🏫', n: 'Faculdade', custo: 15000, int: 10, en: 40 },
  { id: 'pos', e: '🧪', n: 'Pós-graduação', custo: 25000, int: 15, en: 50 },
  { id: 'mba', e: '🎓', n: 'MBA', custo: 40000, int: 20, en: 60 },
  { id: 'mestrado', e: '🔬', n: 'Mestrado', custo: 50000, int: 15, en: 55 },
  { id: 'doutorado', e: '🏛️', n: 'Doutorado', custo: 90000, int: 20, en: 70 },
  { id: 'intercambio', e: '✈️', n: 'Intercâmbio internacional', custo: 120000, int: 20, en: 80 }
];
const PAG = 3;
const TOTAL = Math.ceil(CURSOS.length / PAG);
const PT = ['🛠️ 𝐓𝐄́𝐂𝐍𝐈𝐂𝐎𝐒', '💼 𝐏𝐑𝐎𝐅𝐈𝐒𝐒𝐈𝐎𝐍𝐀𝐈𝐒', '🎓 𝐆𝐑𝐀𝐃𝐔𝐀𝐂̧𝐀̃𝐎', '👑 𝐄𝐋𝐈𝐓𝐄'];
const FR = {
  lista: { a: t => '┏━━◆ ' + t + ' ◆━━┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━┛' },
  res: { a: t => '╔═══ ' + t + ' ═══╗', s: '║ ', b: '╚══════════════════╝' },
  aviso: { a: t => '▛▀▀ ' + t + ' ▀▀▜', s: '▌ ', b: '▙▄▄▄▄▄▄▄▄▄▄▄▄▄▟' }
};
const box = (tp, t, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(t), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };
async function enviar(C, tp, t, l, estado) {
  const env = await C.sock.sendMessage(C.from, { text: box(tp, t, l), mentions: [C.sender] }, { quoted: C.msg });
  if (estado && env && env.key) estados.set(env.key.id, { dono: key(C.sender), exp: Date.now() + 3 * MIN, ...estado });
}
const aviso = (C, l) => enviar(C, 'aviso', '🎓 𝐂𝐔𝐑𝐒𝐎𝐒', l);

async function vitrine(C, u, pag) {
  const v = Math.min(100, u.intelecto || 0), esp = (u.cursoCd2 || 0) - Date.now(), dip = u.diplomas || {};
  const l = ['🧠 ' + barra(v) + ' *' + v + '/100*', '💰 Saldo: *' + R(u.reais) + '*', esp > 0 ? '⏳ Próximo curso em *' + dur(esp) + '*' : '✅ Matrículas abertas', ''];
  CURSOS.slice(pag * PAG, pag * PAG + PAG).forEach((c, i) => {
    l.push(NUM[i + 1] + ' ' + c.e + ' *' + c.n + '*' + (dip[c.id] ? ' ✅' : ''), '    💵 ' + R(c.custo) + ' • 🧠 *+' + c.int + '* • ⚡ -' + c.en, '');
  });
  if (pag < TOTAL - 1) l.push('4️⃣ ▶️ *Próxima página*');
  if (pag > 0) l.push('5️⃣ ◀️ *Página anterior*');
  l.push('📄 Página ' + (pag + 1) + '/' + TOTAL + ' • ⏳ 20 min entre cursos', ...RODAPE);
  return enviar(C, 'lista', '🎓 𝐂𝐔𝐑𝐒𝐎𝐒 • ' + PT[pag], l, { pag });
}
export async function cursoCmd(C) { return vitrine(C, C.shizukiUser(C.sender), 0); }

async function matricular(C, u, idx) {
  const c = CURSOS[idx];
  u.diplomas = u.diplomas || {};
  if (u.diplomas[c.id]) return aviso(C, ['✅ Você já tem o diploma de *' + c.n + '*.', '', '💡 Escolha outro curso em *!curso*']);
  if ((u.intelecto || 0) >= 100) return aviso(C, ['🏆 Seu intelecto já está no máximo!']);
  const esp = (u.cursoCd2 || 0) - Date.now();
  if (esp > 0) return aviso(C, ['⏳ Você está em aula. Próximo curso em *' + dur(esp) + '*.']);
  if ((u.reais || 0) < c.custo) return aviso(C, ['💸 *' + c.n + '* custa *' + R(c.custo) + '*.', 'Faltam *' + R(c.custo - (u.reais || 0)) + '*.']);
  if ((u.energia || 0) <= 100 && (u.energia || 0) < c.en) return aviso(C, ['😴 Sem energia (precisa de *' + c.en + '*). Use *!dormir*.']);
  u.reais -= c.custo;
  if ((u.energia || 0) <= 100) u.energia = Math.max(0, (u.energia || 0) - c.en);
  const antes = u.intelecto || 0;
  u.intelecto = Math.min(100, antes + c.int);
  u.diplomas[c.id] = Date.now();
  u.cursoCd2 = Date.now() + CD;
  C.salvarShizuki(C.sender, u);
  const feitos = Object.keys(u.diplomas).length;
  return enviar(C, 'res', '📜 𝐃𝐈𝐏𝐋𝐎𝐌𝐀', [c.e + ' *' + c.n + '* concluído!', '', '🧠 ' + barra(u.intelecto) + ' *' + u.intelecto + '/100* (+' + (u.intelecto - antes) + ')', '💸 *-' + R(c.custo) + '* • ⚡ -' + c.en, '🏅 Diplomas: *' + feitos + '/' + CURSOS.length + '*', '⏳ Próximo curso em *20 min*', '', '💡 Veja as vagas liberadas em *!intelecto*']);
}

export async function tratarCursos(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-5]$/.test(t)) return false;
  estados.delete(stanzaId);
  const C = { sock, from, msg, sender, shizukiUser: deps.shizukiUser, salvarShizuki: deps.salvarShizuki };
  const u = deps.shizukiUser(sender), n = Number(t);
  if (n <= 3 && CURSOS[st.pag * PAG + n - 1]) { await matricular(C, u, st.pag * PAG + n - 1); return true; }
  if (n === 4 && st.pag < TOTAL - 1) { await vitrine(C, u, st.pag + 1); return true; }
  if (n === 5 && st.pag > 0) { await vitrine(C, u, st.pag - 1); return true; }
  await vitrine(C, u, st.pag);
  return true;
}
