import { procuradoAtual, blocoProcurado } from './crime_policia.js';
import { perderVida } from './hospital.js';

const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const estado = new Map();
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const sobe = (u, n) => { u.procurado = Math.min(100, procuradoAtual(u) + n); u.procuradoEm = Date.now(); };
const desce = (u, n) => { u.procurado = Math.max(0, procuradoAtual(u) - n); u.procuradoEm = Date.now(); };
const tirar = (u, v) => { const t = Math.min(Math.max(0, u.reais || 0), Math.max(0, Math.floor(v))); u.reais = (u.reais || 0) - t; return t; };
const dar = (u, v) => { u.reais = (u.reais || 0) + v; return v; };
const FIM = '╰━━━━━━━━━━━━━━━━━━━━━━━━╯';

const DIN = {
  roubo: {
    titulo: '💰 𝐑𝐎𝐔𝐁𝐎 • 𝐅𝐔𝐆𝐀',
    cena: '🕶️ Ninguém te viu. A carteira ainda está quente.',
    ops: [
      ['🚶', 'Sair na boa', 'seguro • 🔎 -3%'],
      ['🧥', 'Trocar de roupa', 'custa 10% • 🔎 -8%'],
      ['😈', 'Tentar outro bolso', '50%: +50% • falha: perde tudo']
    ]
  },
  assalto: {
    titulo: '🏦 𝐀𝐒𝐒𝐀𝐋𝐓𝐎 • 𝐅𝐔𝐆𝐀',
    cena: '🌙 O alarme não tocou. A polícia ainda não sabe.',
    ops: [
      ['🚪', 'Fuga pelos fundos', 'seguro • 🔎 -5%'],
      ['🧳', 'Esconder a grana', 'custa 15% • 🔎 -15%'],
      ['💎', 'Voltar pro cofre', '45%: +60% • falha: perde metade']
    ]
  },
  sequestro: {
    titulo: '😈 𝐒𝐄𝐐𝐔𝐄𝐒𝐓𝐑𝐎 • 𝐂𝐀𝐓𝐈𝐕𝐄𝐈𝐑𝐎',
    cena: '🚗 O refém está no cativeiro e o resgate foi pago.',
    ops: [
      ['🕊️', 'Soltar o refém', 'seguro • 🔎 -10%'],
      ['📞', 'Pedir mais resgate', '55%: +50% • falha: refém foge']
      ,['🏚️', 'Sumir no cativeiro', 'custa 20% • 🔎 -12%']
    ]
  }
};

const EXTRA = {
  carro: { titulo: '🚗 𝐅𝐔𝐑𝐓𝐎 • 𝐅𝐔𝐆𝐀', cena: '🚗 O carro está ligado e a rua vazia.',
    ops: [['🏚️', 'Desmanche escondido', 'seguro • 🔎 -5%'], ['🔧', 'Trocar as placas', 'custa 12% • 🔎 -12%'], ['🏁', 'Correr pro rali', '50%: +55% • falha: perde tudo']],
    s: ['🏚️ Você levou o carro pro desmanche e ninguém viu.', 5], p: [0.12, 12, '🔧 Você trocou as placas numa oficina.'],
    g: [0.5, 0.55, 1, 10, '🏁 O carro valeu mais do que parecia!', '🚓 Capotou na fuga e a carga virou sucata!'] },
  contrabando: { titulo: '📦 𝐂𝐎𝐍𝐓𝐑𝐀𝐁𝐀𝐍𝐃𝐎 • 𝐅𝐔𝐆𝐀', cena: '📦 A carga passou pela fronteira.',
    ops: [['🌃', 'Esperar a noite', 'seguro • 🔎 -6%'], ['🚛', 'Subornar o fiscal', 'custa 15% • 🔎 -14%'], ['🛳️', 'Segunda remessa', '45%: +60% • falha: perde metade']],
    s: ['🌃 Você esperou a noite e a carga sumiu de vista.', 6], p: [0.15, 14, '🚛 O fiscal fez vista grossa.'],
    g: [0.45, 0.6, 0.5, 12, '🛳️ A segunda remessa chegou inteira!', '🚨 A remessa foi apreendida!'] },
  hack: { titulo: '💻 𝐇𝐀𝐂𝐊𝐄𝐀𝐌𝐄𝐍𝐓𝐎 • 𝐅𝐔𝐆𝐀', cena: '💻 O sistema caiu e o dinheiro já foi transferido.',
    ops: [['🔌', 'Apagar os rastros', 'seguro • 🔎 -6%'], ['🕶️', 'Usar VPN premium', 'custa 12% • 🔎 -12%'], ['🧠', 'Invadir de novo', '50%: +50% • falha: perde tudo']],
    s: ['🔌 Você apagou os logs e sumiu da rede.', 6], p: [0.12, 12, '🕶️ A VPN escondeu o seu IP.'],
    g: [0.5, 0.5, 1, 6, '🧠 A segunda invasão rendeu mais!', '🛡️ O firewall te rastreou!'] },
  incendio: { titulo: '🔥 𝐈𝐍𝐂𝐄̂𝐍𝐃𝐈𝐎 • 𝐅𝐔𝐆𝐀', cena: '🔥 O prédio queimou e o contratante pagou.',
    ops: [['🏃', 'Sumir na fumaça', 'seguro • 🔎 -6%'], ['⛽', 'Plantar um álibi', 'custa 15% • 🔎 -15%'], ['💥', 'Queimar o galpão ao lado', '45%: +60% • falha: perde metade']],
    s: ['🏃 Você sumiu na fumaça.', 6], p: [0.15, 15, '⛽ O seu álibi foi perfeito.'],
    g: [0.45, 0.6, 0.5, 15, '💥 O galpão rendeu um bônus!', '🚒 Os bombeiros chegaram e te viram!'] },
  golpe: { titulo: '🎭 𝐆𝐎𝐋𝐏𝐄 • 𝐅𝐔𝐆𝐀', cena: '🎭 A vítima caiu na conversa e transferiu o dinheiro.',
    ops: [['🙏', 'Fingir choro e sumir', 'seguro • 🔎 -4%'], ['📱', 'Trocar de número', 'custa 10% • 🔎 -10%'], ['💳', 'Aplicar um golpe maior', '50%: +50% • falha: perde tudo']],
    s: ['🙏 Você fingiu choro e sumiu.', 4], p: [0.1, 10, '📱 Número novo, vida nova.'],
    g: [0.5, 0.5, 1, 5, '💳 A vítima caiu de novo!', '📞 A vítima chamou a polícia!'] }
};
Object.assign(DIN, EXTRA);
function resolverExtra(e, t, u) {
  const x = EXTRA[e.tipo], g = e.ganho;
  if (t === '1') { desce(u, x.s[1]); return { ok: true, l: [x.s[0]] }; }
  if (t === '2') { const c = tirar(u, g * x.p[0]); desce(u, x.p[1]); return { ok: true, l: [x.p[2], '💸 Custo: *' + R(c) + '*'] }; }
  if (Math.random() < x.g[0]) { const v = dar(u, Math.floor(g * x.g[1])); sobe(u, 10); return { ok: true, l: [x.g[4], '💰 Extra: *' + R(v) + '*'] }; }
  const c = tirar(u, g * x.g[2]); perderVida(u, x.g[3]); sobe(u, 6);
  return { ok: false, l: [x.g[5], '💸 Perdeu *' + R(c) + '*', '❤️ *-' + x.g[3] + ' de vida*'] };
}

export async function abrirDinamica(sock, from, msg, sender, u, tipo, ganho, extra = {}) {
  const d = DIN[tipo];
  if (!d) return;
  const ops = d.ops.map((o, i) => '┃ ' + NUM[i] + ' ' + o[0] + ' *' + o[1] + '*\n┃     ' + o[2]).join('\n');
  const txt = '╭━━━〔 ' + d.titulo + ' 〕━━━╮\n┃\n┃ ' + d.cena + (extra.resumo ? '\n┃ ' + extra.resumo : '') + '\n┃ 💰 Em jogo: *' + R(ganho) + '*\n┃\n' +
    blocoProcurado(u) + '\n┃\n┃ Marque esta mensagem e\n┃ responda só o número:\n┃\n' + ops +
    '\n┃\n┃ ⏳ _Você tem 5 minutos._\n' + FIM;
  const env = await sock.sendMessage(from, { text: txt, mentions: [sender].concat(extra.alvo ? [extra.alvo] : []) }, { quoted: msg });
  estado.set(key(sender), { msgId: env.key.id, tipo, ganho, alvo: extra.alvo || null, exp: Date.now() + 300000 });
}

function resolver(e, t, u, shizukiUser, salvarShizuki) {
  if (EXTRA[e.tipo]) return resolverExtra(e, t, u);
  const g = e.ganho;
  const r = Math.random();
  if (e.tipo === 'roubo') {
    if (t === '1') { desce(u, 3); return { ok: true, l: ['🚶 Você andou sem pressa e ninguém notou.'] }; }
    if (t === '2') { const c = tirar(u, g * 0.1); desce(u, 8); return { ok: true, l: ['🧥 Você trocou de roupa num beco.', '💸 Custo: *' + R(c) + '*'] }; }
    if (r < 0.5) { const x = dar(u, Math.floor(g * 0.5)); sobe(u, 8); return { ok: true, l: ['😈 Outro bolso, outra carteira!', '💰 Extra: *' + R(x) + '*'] }; }
    const c = tirar(u, g); perderVida(u, 8); sobe(u, 5);
    return { ok: false, l: ['🤕 Te pegaram na mão e você apanhou!', '💸 Perdeu *' + R(c) + '*', '❤️ *-8 de vida*'] };
  }
  if (e.tipo === 'assalto') {
    if (t === '1') { desce(u, 5); return { ok: true, l: ['🚪 Você escapou pelos fundos.'] }; }
    if (t === '2') { const c = tirar(u, g * 0.15); desce(u, 15); return { ok: true, l: ['🧳 Você escondeu a grana com um contato.', '💸 Custo: *' + R(c) + '*'] }; }
    if (r < 0.45) { const x = dar(u, Math.floor(g * 0.6)); sobe(u, 15); return { ok: true, l: ['💎 O cofre tinha mais!', '💰 Extra: *' + R(x) + '*'] }; }
    const c = tirar(u, g * 0.5); perderVida(u, 15); sobe(u, 10);
    return { ok: false, l: ['🚨 O segurança te achou no cofre!', '💸 Perdeu *' + R(c) + '*', '❤️ *-15 de vida*'] };
  }
  if (t === '1') { desce(u, 10); return { ok: true, l: ['🕊️ Você soltou o refém na estrada.'] }; }
  if (t === '2') {
    if (r < 0.55) {
      let x = 0;
      if (e.alvo) { const a = shizukiUser(e.alvo); x = tirar(a, g * 0.5); salvarShizuki(e.alvo, a); }
      dar(u, x); sobe(u, 10);
      return { ok: true, l: ['📞 A família pagou mais!', '💰 Extra: *' + R(x) + '*'] };
    }
    sobe(u, 15); perderVida(u, 10);
    return { ok: false, l: ['🏃 O refém fugiu e chamou a polícia!', '❤️ *-10 de vida*'] };
  }
  const c = tirar(u, g * 0.2); desce(u, 12);
  return { ok: true, l: ['🏚️ Você sumiu num cativeiro novo.', '💸 Custo: *' + R(c) + '*'] };
}

export async function tratarPos(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  const e = estado.get(key(sender));
  if (!e || !stanzaId || stanzaId !== e.msgId) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  const resp = x => sock.sendMessage(from, { text: x, mentions: [sender] }, { quoted: msg });
  estado.delete(key(sender));
  if (Date.now() > e.exp) { await resp('⌛ Essa chance passou.'); return true; }
  try {
    const u = shizukiUser(sender);
    const antes = procuradoAtual(u);
    const r = resolver(e, t, u, shizukiUser, salvarShizuki);
    salvarShizuki(sender, u);
    const d = DIN[e.tipo];
    const depois = procuradoAtual(u);
    const seta = depois < antes ? '📉' : depois > antes ? '📈' : '➖';
    const txt = '╭━━━〔 ' + d.titulo + ' 〕━━━╮\n┃\n┃ ' + (r.ok ? '✅ *Deu certo!*' : '❌ *Deu ruim!*') + '\n┃\n' +
      r.l.map(l => '┃ ' + l).join('\n') + '\n┃\n┃ ' + seta + ' Procurado: *' + antes + '%* ➜ *' + depois + '%*\n' +
      blocoProcurado(u) + '\n┃\n┃ 💼 Saldo: *' + R(u.reais) + '*\n' + FIM;
    await resp(txt);
  } catch (err) {
    console.log('[pos-resp]', err.stack);
    await resp('⚠️ Deu ruim nessa dinâmica.');
  }
  return true;
}
