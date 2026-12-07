const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const estado = new Map();
const REGEN_MIN = 3;
const CORES = ['🟥', '🟥', '🟧', '🟧', '🟨', '🟨', '🟩', '🟩', '🟩', '🟩'];

export function vidaAtual(u) {
  if (!u) return 100;
  const base = u.vida == null ? 100 : u.vida;
  if (u.internado) return Date.now() >= u.internado.ate ? 100 : base;
  if (u.lesao) return base;
  const dt = Math.floor((Date.now() - (u.vidaEm || Date.now())) / (REGEN_MIN * 60000));
  return Math.min(100, base + Math.max(0, dt));
}
export function sincronizar(u) {
  const v = vidaAtual(u);
  if (u.internado && Date.now() >= u.internado.ate) { u.internado = null; u.lesao = false; }
  u.vida = v;
  u.vidaEm = Date.now();
}
export function perderVida(u, n) { sincronizar(u); u.vida = Math.max(0, u.vida - n); }
export function curarVida(u, n) { sincronizar(u); u.vida = Math.min(100, u.vida + n); }
export function nivelVida(v) {
  if (v <= 0) return ['💀', 'Desmaiado'];
  if (v < 25) return ['🔴', 'Crítico'];
  if (v < 50) return ['🟠', 'Grave'];
  if (v < 75) return ['🟡', 'Ferido'];
  return ['🟢', 'Estável'];
}
export function barraVida(v) {
  const n = Math.round(v / 10);
  return CORES.map((c, i) => (i < n ? c : '⬛')).join('');
}
export function blocoVida(u) {
  const v = vidaAtual(u);
  const [ic, nome] = nivelVida(v);
  let s = '┃ ❤️ *Vida*\n┃ ' + barraVida(v) + '\n┃ ' + ic + ' *' + nome + '* • ' + v + '/100';
  if (u.lesao) s += '\n┃ 🩹 *Lesão não tratada* (sem regeneração)';
  if (u.internado && Date.now() < u.internado.ate) s += '\n┃ 🛏️ *Internado* • faltam ' + Math.ceil((u.internado.ate - Date.now()) / 60000) + ' min';
  return s;
}
function caixa(u, linhas) {
  return '╭━━━〔 🏥 𝐇𝐎𝐒𝐏𝐈𝐓𝐀𝐋 〕━━━╮\n┃\n' + blocoVida(u) + '\n┃\n' + linhas.join('\n') + '\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
}
const enviar = (sock, from, msg, sender, txt) => sock.sendMessage(from, { text: txt, mentions: [sender] }, { quoted: msg });

export async function cmdHp({ sock, from, msg, sender, u, salvarShizuki }) {
  sincronizar(u); salvarShizuki(sender, u);
  const v = vidaAtual(u);
  const dica = v <= 0 ? '┃ 🚑 Você precisa de atendimento já!' : v < 50 ? '┃ 🩺 Vá ao hospital: *!consulta* ou *!internar*' : '┃ ✅ Tudo sob controle.';
  await enviar(sock, from, msg, sender, caixa(u, [dica]));
}

const CONSULTA = [
  { ic: '🛌', nome: 'Repouso orientado', custo: 0, cura: 10, trata: false },
  { ic: '💊', nome: 'Medicação', custo: 120, cura: 30, trata: true },
  { ic: '💧', nome: 'Soro na veia', custo: 300, cura: 60, trata: true }
];
const EXAME = [
  { ic: '🩻', nome: 'Raio-X', custo: 200, chance: 0.6 },
  { ic: '🩸', nome: 'Exame de sangue', custo: 150, chance: 0.3 },
  { ic: '🧬', nome: 'Check-up completo', custo: 400, chance: 0.9 }
];

export async function cmdConsulta({ sock, from, msg, sender, u, salvarShizuki }) {
  sincronizar(u);
  if (u.internado) return enviar(sock, from, msg, sender, caixa(u, ['┃ 🛏️ Você está internado, descanse.']));
  if ((u.reais || 0) < 50) return enviar(sock, from, msg, sender, '💸 A triagem custa *' + R(50) + '*.');
  u.reais -= 50; salvarShizuki(sender, u);
  const ops = CONSULTA.map((o, i) => '┃ ' + (i + 1) + '️⃣ ' + o.ic + ' *' + o.nome + '* (' + (o.custo ? R(o.custo) : 'grátis') + ') +' + o.cura + (o.trata ? ' e trata lesão' : ''));
  const txt = caixa(u, ['┃ 🩺 *Triagem paga* (' + R(50) + ')', '┃', '┃ Marque esta mensagem e', '┃ responda o número:', '┃', ...ops, '┃', '┃ ⏳ _Você tem 5 minutos._']);
  const env = await enviar(sock, from, msg, sender, txt);
  estado.set(key(sender), { kind: 'consulta', msgId: env.key.id, exp: Date.now() + 300000 });
}

export async function cmdExame({ sock, from, msg, sender, u, salvarShizuki }) {
  sincronizar(u); salvarShizuki(sender, u);
  if (u.internado) return enviar(sock, from, msg, sender, caixa(u, ['┃ 🛏️ Você está internado, descanse.']));
  const ops = EXAME.map((o, i) => '┃ ' + (i + 1) + '️⃣ ' + o.ic + ' *' + o.nome + '* (' + R(o.custo) + ')');
  const txt = caixa(u, ['┃ 🔬 *Qual exame?*', '┃', '┃ Marque esta mensagem e', '┃ responda o número:', '┃', ...ops, '┃', '┃ ⏳ _Você tem 5 minutos._']);
  const env = await enviar(sock, from, msg, sender, txt);
  estado.set(key(sender), { kind: 'exame', msgId: env.key.id, exp: Date.now() + 300000 });
}

export async function cmdCurar({ sock, from, msg, sender, u, salvarShizuki }) {
  sincronizar(u);
  if (u.internado) return enviar(sock, from, msg, sender, caixa(u, ['┃ 🛏️ Você está internado, descanse.']));
  const falta = 100 - vidaAtual(u);
  if (falta <= 0 && !u.lesao) return enviar(sock, from, msg, sender, caixa(u, ['┃ ✅ Você já está saudável.']));
  const custo = Math.max(100, falta * 12) + (u.lesao ? 150 : 0);
  if ((u.reais || 0) < custo) return enviar(sock, from, msg, sender, '💸 A cura rápida custa *' + R(custo) + '*.\n💡 Mais barato: *!internar*');
  u.reais -= custo; curarVida(u, 100); u.lesao = false; salvarShizuki(sender, u);
  await enviar(sock, from, msg, sender, caixa(u, ['┃ 💉 *Cura rápida aplicada!*', '┃ 💰 Custo: *' + R(custo) + '*']));
}

export async function cmdInternar({ sock, from, msg, sender, u, salvarShizuki }) {
  sincronizar(u);
  if (u.internado) return enviar(sock, from, msg, sender, caixa(u, ['┃ 🛏️ Você já está internado.']));
  const falta = 100 - vidaAtual(u);
  if (falta <= 0 && !u.lesao) return enviar(sock, from, msg, sender, caixa(u, ['┃ ✅ Você já está saudável.']));
  const custo = Math.max(80, falta * 5) + (u.lesao ? 100 : 0);
  const min = Math.max(3, Math.ceil(falta * 0.4));
  if ((u.reais || 0) < custo) return enviar(sock, from, msg, sender, '💸 A internação custa *' + R(custo) + '*.');
  u.reais -= custo; u.internado = { ate: Date.now() + min * 60000 }; salvarShizuki(sender, u);
  await enviar(sock, from, msg, sender, caixa(u, ['┃ 🛏️ *Internação iniciada!*', '┃ ⏱️ Alta em *' + min + ' min*', '┃ 💰 Custo: *' + R(custo) + '*']));
}

export async function tratarHospital(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  const e = estado.get(key(sender));
  if (!e || !stanzaId || stanzaId !== e.msgId) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  const resp = x => enviar(sock, from, msg, sender, x);
  if (Date.now() > e.exp) { estado.delete(key(sender)); await resp('⌛ Esse atendimento expirou.'); return true; }
  const u = shizukiUser(sender);
  sincronizar(u);
  const i = Number(t) - 1;

  if (e.kind === 'consulta') {
    const o = CONSULTA[i];
    if ((u.reais || 0) < o.custo) { await resp('💸 Falta dinheiro: *' + o.nome + '* custa *' + R(o.custo) + '*. Escolha outra opção.'); return true; }
    estado.delete(key(sender));
    u.reais -= o.custo; curarVida(u, o.cura);
    const tratou = o.trata && u.lesao; if (o.trata) u.lesao = false;
    salvarShizuki(sender, u);
    await resp(caixa(u, ['┃ ' + o.ic + ' *' + o.nome + '* aplicado', '┃ ➕ +' + o.cura + ' de vida'].concat(tratou ? ['┃ 🩹 Lesão tratada!'] : [])));
    return true;
  }
  if (e.kind === 'exame') {
    const o = EXAME[i];
    if ((u.reais || 0) < o.custo) { await resp('💸 Falta dinheiro: *' + o.nome + '* custa *' + R(o.custo) + '*. Escolha outro.'); return true; }
    estado.delete(key(sender));
    u.reais -= o.custo;
    const v = vidaAtual(u);
    let linhas;
    if (u.lesao) linhas = ['┃ 🩹 Lesão confirmada.', '┃ 💡 Trate com *!consulta*, *!curar* ou *!internar*'];
    else {
      const ch = v < 60 ? o.chance : v < 85 ? o.chance * 0.3 : 0;
      if (Math.random() < ch) { u.lesao = true; linhas = ['┃ 🚨 *Lesão encontrada!*', '┃ Sua vida não regenera até tratar.', '┃ 💡 *!consulta*, *!curar* ou *!internar*']; }
      else linhas = ['┃ ✅ Nenhuma lesão encontrada.', '┃ Você está bem.'];
    }
    salvarShizuki(sender, u);
    await resp(caixa(u, ['┃ ' + o.ic + ' *' + o.nome + '* • ' + R(o.custo), '┃'].concat(linhas)));
    return true;
  }
  return false;
}
