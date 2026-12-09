import fs from 'fs';
const MIN = 60000;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const barra = v => { const c = Math.max(0, Math.min(10, Math.round((v || 0) / 10))); return '🟦'.repeat(c) + '⬜'.repeat(10 - c); };
const INT_LISTA = { 1: 0, 2: 10, 3: 25, 4: 45, 5: 70 };
const FAIXAS = [[0, '🌱 Iniciante'], [10, '📘 Aprendiz'], [25, '🎓 Estudioso'], [45, '🧪 Especialista'], [70, '🧠 Mestre'], [100, '👑 Gênio']];
const RODAPE = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];
const FR = {
  main: { a: t => '╭◈━━ ' + t + ' ━━◈╮', s: '┃ ', b: '╰◈━━━━━━━━━━━━━━━◈╯' },
  vagas: { a: t => '┏━━ ' + t + ' ━━┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━┛' },
  dicas: { a: t => '╔═══ ' + t + ' ═══╗', s: '║ ', b: '╚════════════════╝' },
  prog: { a: t => '◤━━ ' + t + ' ━━◥', s: '▏ ', b: '◣━━━━━━━━━━━━━━━━◢' }
};
const TIT = { main: '🧠 𝐈𝐍𝐓𝐄𝐋𝐄𝐂𝐓𝐎', vagas: '🔒 𝐕𝐀𝐆𝐀𝐒', dicas: '💡 𝐃𝐈𝐂𝐀𝐒', prog: '📈 𝐏𝐑𝐎𝐆𝐑𝐄𝐒𝐒𝐎' };
const box = (tp, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(TIT[tp]), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };
function vagas() { try { return JSON.parse(fs.readFileSync('shizuki_data.json', 'utf8')).empregos || []; } catch (e) { return []; } }
const req = e => (e.int ?? INT_LISTA[e.nivel] ?? 0);
const faixa = v => { let f = FAIXAS[0][1]; for (const x of FAIXAS) if (v >= x[0]) f = x[1]; return f; };

async function enviar(C, tp, l, estado) {
  const env = await C.sock.sendMessage(C.from, { text: box(tp, l), mentions: [C.sender] }, { quoted: C.msg });
  if (estado && env && env.key) estados.set(env.key.id, { dono: key(C.sender), exp: Date.now() + 3 * MIN, ...estado });
}
async function principal(C, u) {
  const v = Math.min(100, u.intelecto || 0), vg = vagas();
  const livres = vg.filter(e => v >= req(e)).length;
  const prox = vg.filter(e => req(e) > v).sort((a, b) => req(a) - req(b))[0];
  const l = ['🧠 ' + barra(v) + ' *' + v + '/100*', faixa(v), '',
    '🔓 Vagas liberadas: *' + livres + '/' + vg.length + '*',
    prox ? '🎯 Próxima: ' + prox.emoji + ' *' + prox.nome + '* (precisa *' + req(prox) + '*, faltam *' + (req(prox) - v) + '*)' : '🏆 Você já pode pegar qualquer vaga!',
    '', '1️⃣ 🔒 *Vagas bloqueadas*', '2️⃣ 💡 *Como subir o intelecto*', '3️⃣ 📈 *Meu progresso*', ...RODAPE];
  return enviar(C, 'main', l, { tipo: 'main' });
}
export async function intelectoCmd(C) { return principal(C, C.shizukiUser(C.sender)); }

const OPCAO = {
  1: (u) => {
    const v = Math.min(100, u.intelecto || 0), bl = vagas().filter(e => req(e) > v).sort((a, b) => req(a) - req(b));
    if (!bl.length) return ['🏆 Nenhuma vaga bloqueada!', 'Seu intelecto abre todas as vagas.'];
    return ['Faltam estes pontos:', '', ...bl.slice(0, 8).map(e => e.emoji + ' *' + e.nome + '* • 🧠 ' + req(e) + ' • faltam *' + (req(e) - v) + '*'), '', '📝 Com intelecto suficiente: *!fazerprova*'];
  },
  2: () => ['🕒 *!trabalhar*: turno excelente dá *+2*, razoável *+1*', '📚 *!promocao*: faça cursos (opção 2)', '🏖️ *!ferias*: a viagem internacional dá *+1*', '', '💡 Quanto melhor o desempenho no expediente, mais rápido você sobe.'],
  3: (u) => ['🧠 Intelecto: *' + Math.min(100, u.intelecto || 0) + '/100*', '🛠️ Trabalhos feitos: *' + (u.totalTrabalhos || 0) + '*', '💵 Total ganho: *' + R(u.totalGanho || 0) + '*', '💼 Emprego: *' + ((u.emprego && (u.emprego.nome || u.emprego.id)) || (typeof u.emprego === 'string' ? u.emprego : 'nenhum')) + '*']
};
const TP = { 1: 'vagas', 2: 'dicas', 3: 'prog' };

export async function tratarIntelecto(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  estados.delete(stanzaId);
  const C = { sock, from, msg, sender };
  const u = deps.shizukiUser(sender);
  await enviar(C, TP[t], OPCAO[t](u));
  return true;
}
