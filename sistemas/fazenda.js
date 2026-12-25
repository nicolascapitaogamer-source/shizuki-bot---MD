import { tratarRural } from './rural.js';
// Seção 5: pesca, mineração e corrida
const estados = new Map();
const correndo = new Set();
const key = j => String(j || '').split('@')[0].split(':')[0];
const R = n => 'R$ ' + Math.floor(n || 0).toLocaleString('pt-BR');
const E = n => n === 10 ? '🔟' : String(n).split('').map(d => d + '\uFE0F\u20E3').join('');
const espera = ms => new Promise(r => setTimeout(r, ms));
const falta = (quando, min) => Math.ceil(((quando || 0) + min * 60000 - Date.now()) / 60000);

const PEIXES = [
  ['sardinha', '🐟', 'Sardinha', 20, 35], ['tilapia', '🐠', 'Tilápia', 50, 28], ['dourado', '🐡', 'Dourado', 150, 18],
  ['atum', '🐟', 'Atum Azul', 400, 10], ['tubarao', '🦈', 'Tubarão', 1200, 6],
  ['lua', '🌕', 'Peixe-Lua Dourado', 8000, 1.5, true], ['kraken', '🦑', 'Kraken Filhote', 25000, 0.4, true], ['leviata', '🐉', 'Leviatã', 100000, 0.1, true]
];
const BARCOS = [
  { nome: 'Na margem', emoji: '🏞️', preco: 0, peixes: 1, sorte: 1 },
  { nome: 'Canoa', emoji: '🛶', preco: 5000, peixes: 2, sorte: 1 },
  { nome: 'Lancha de Pesca', emoji: '🚤', preco: 40000, peixes: 3, sorte: 1.5 },
  { nome: 'Navio Pesqueiro', emoji: '🚢', preco: 300000, peixes: 5, sorte: 2 }
];
const MINERIOS = {
  pedra: ['🪨', 'Pedra', 10], carvao: ['⚫', 'Carvão', 30], ferro: ['⚙️', 'Ferro', 80], ouro: ['🥇', 'Ouro', 350],
  esmeralda: ['💚', 'Esmeralda', 1500], diamante: ['💎', 'Diamante', 6000], negro: ['🖤', 'Diamante Negro', 60000]
};
const MINAS = [
  { nome: 'Caverna Rasa', emoji: '🕳️', nivel: 0, risco: 0.05, chances: { pedra: 45, carvao: 30, ferro: 18, ouro: 6, diamante: 1 } },
  { nome: 'Mina Profunda', emoji: '⛰️', nivel: 1, risco: 0.10, chances: { carvao: 30, ferro: 32, ouro: 24, esmeralda: 10, diamante: 4 } },
  { nome: 'Abismo de Cristal', emoji: '💠', nivel: 2, risco: 0.15, chances: { ferro: 25, ouro: 38, esmeralda: 22, diamante: 13, negro: 2 } }
];
const PICARETAS = [
  { nome: 'Picareta de Madeira', preco: 0 }, { nome: 'Picareta de Ferro', preco: 3000 },
  { nome: 'Picareta de Diamante', preco: 30000 }, { nome: 'Britadeira Lendária', preco: 250000 }
];
const CAVALOS = [
  ['Relâmpago', 2.5], ['Trovão', 3], ['Ventania', 5], ['Pé de Pano', 8], ['Azarão', 12]
];

function dados(u) {
  u.faz = u.faz || {};
  const f = u.faz;
  f.peixes = f.peixes || {}; f.minerios = f.minerios || {};
  for (const k of ['minhoca', 'dourada', 'barco', 'picareta', 'capacete', 'dinamite']) f[k] = f[k] || 0;
  return f;
}
function sortear(pares) {
  let r = Math.random() * pares.reduce((s, p) => s + p[1], 0);
  for (const [x, peso] of pares) { r -= peso; if (r < 0) return x; }
  return pares[0][0];
}
const valorPeixes = f => PEIXES.reduce((s, p) => s + (f.peixes[p[0]] || 0) * p[3], 0);
const valorMinerios = f => Object.entries(MINERIOS).reduce((s, [id, m]) => s + (f.minerios[id] || 0) * m[2], 0);

function pagar(u, preco, fazer, ok) {
  if ((u.reais || 0) < preco) return '💸 Faltam *' + R(preco - (u.reais || 0)) + '*';
  u.reais -= preco; fazer(); return ok;
}

function pescar(u) {
  const f = dados(u), cd = falta(u.ultimoPescar, 5);
  if (cd > 0) return '⏰ Os peixes fugiram! Volte em *' + cd + ' min*';
  const barco = BARCOS[f.barco];
  const isca = f.dourada > 0 ? 'dourada' : f.minhoca > 0 ? 'minhoca' : null;
  if (isca) f[isca]--;
  const lista = (isca ? PEIXES : PEIXES.slice(0, 3)).map(p => [p, p[5] ? p[4] * barco.sorte * (isca === 'dourada' ? 3 : 1) : p[4]]);
  const pegos = {};
  let total = 0, lendario = null;
  for (let i = 0; i < barco.peixes; i++) {
    const p = sortear(lista);
    f.peixes[p[0]] = (f.peixes[p[0]] || 0) + 1;
    pegos[p[0]] = (pegos[p[0]] || 0) + 1;
    total += p[3];
    if (p[5]) lendario = p;
  }
  u.ultimoPescar = Date.now();
  const linhas = PEIXES.filter(p => pegos[p[0]]).map(p => p[1] + ' ' + p[2] + ' ×' + pegos[p[0]]);
  return (lendario ? '🌟 *PEIXE LENDÁRIO!* ' + lendario[1] + '\n' : '') + '🎣 Você pescou:\n' + linhas.join('\n') + '\n💰 Vale *' + R(total) + '*' +
    (isca ? '' : '\n_Sem isca, só vem peixe comum_');
}

function minerar(u, i) {
  const f = dados(u), mina = MINAS[i], cd = falta(u.ultimoMinerar, 10);
  if (f.picareta < mina.nivel) return '🔒 Precisa da *' + PICARETAS[mina.nivel].nome + '*';
  if (cd > 0) return '⏰ Você está exausto! Volte em *' + cd + ' min*';
  u.ultimoMinerar = Date.now();
  if (Math.random() < mina.risco / (f.capacete ? 2 : 1)) return '💥 *DESABAMENTO!* Você escapou, mas perdeu a carga.';
  let qtd = 3 + f.picareta, bomba = false;
  if (f.dinamite > 0) { f.dinamite--; qtd *= 2; bomba = true; }
  const lista = Object.entries(mina.chances).map(([id, c]) => [id, f.capacete && (id === 'diamante' || id === 'negro') ? c * 1.5 : c]);
  const pegos = {};
  for (let n = 0; n < qtd; n++) { const id = sortear(lista); pegos[id] = (pegos[id] || 0) + 1; f.minerios[id] = (f.minerios[id] || 0) + 1; }
  let total = 0;
  const linhas = Object.entries(pegos).map(([id, q]) => { total += MINERIOS[id][2] * q; return MINERIOS[id][0] + ' ' + MINERIOS[id][1] + ' ×' + q; });
  const brilho = pegos.negro ? '🖤 *DIAMANTE NEGRO! FORTUNA!*\n' : pegos.diamante ? '💎 *ACHOU DIAMANTE!*\n' : '';
  return brilho + (bomba ? '🧨 Dinamite usada: carga em dobro\n' : '') + linhas.join('\n') + '\n💰 Vale *' + R(total) + '*';
}

function tela(nome, d, u) {
  const f = dados(u);
  if (nome === 'pesca') {
    const b = BARCOS[f.barco];
    return ['🌊≋≋『 𝐏𝐄𝐒𝐂𝐀𝐑𝐈𝐀 』≋≋🌊', '┃', '┃ ' + b.emoji + ' *' + b.nome + '*', '┃ 🪱 Minhocas: *' + f.minhoca + '*', '┃ ✨ Iscas douradas: *' + f.dourada + '*', '┃ 🪣 Balde: *' + R(valorPeixes(f)) + '*', '┃', '┃ ' + E(1) + ' 🎣 Pescar', '┃ ' + E(2) + ' 🛒 Iscas e barco', '┃ ' + E(3) + ' 💰 Vender peixes', '┃', '🌊≋≋≋≋≋≋≋≋≋≋≋≋🌊'];
  }
  if (nome === 'lojaPesca') {
    const prox = BARCOS[f.barco + 1];
    return ['🛒≋≋『 𝐋𝐎𝐉𝐀 𝐃𝐎 𝐂𝐀𝐈𝐒 』≋≋🛒', '┃', '┃ 💵 *' + R(u.reais) + '*', '┃', '┃ ' + E(1) + ' 🪱 10 minhocas · R$ 100', '┃ ' + E(2) + ' ✨ 5 iscas douradas · R$ 2.000', '┃ ' + E(3) + ' ' + (prox ? prox.emoji + ' ' + prox.nome + ' · ' + R(prox.preco) + '\n┃      _' + prox.peixes + ' peixes por vez_' : '🚢 Barco no máximo'), '┃ ' + E(0) + ' 🔙 Voltar', '┃', '🌊≋≋≋≋≋≋≋≋≋≋≋≋🌊'];
  }
  if (nome === 'mina') {
    return ['⛏️◆◇『 𝐌𝐈𝐍𝐄𝐑𝐀𝐂̧𝐀̃𝐎 』◇◆⛏️', '║', '║ 🛠️ *' + PICARETAS[f.picareta].nome + '*', '║ ⛑️ Capacete: *' + (f.capacete ? 'sim' : 'não') + '*', '║ 🧨 Dinamites: *' + f.dinamite + '*', '║ 🎒 Mochila: *' + R(valorMinerios(f)) + '*', '║', '║ ' + E(1) + ' 🗺️ Explorar minas', '║ ' + E(2) + ' 🛒 Equipamentos', '║ ' + E(3) + ' 💰 Vender minérios', '║', '⛏️◆◇◆◇◆◇◆◇◆◇⛏️'];
  }
  if (nome === 'minas') {
    return ['🗺️◆◇『 𝐌𝐈𝐍𝐀𝐒 』◇◆🗺️', '║', ...MINAS.map((m, i) => '║ ' + E(i + 1) + ' ' + m.emoji + ' *' + m.nome + '*' + (f.picareta < m.nivel ? ' 🔒' : '') + '\n║      ⚠️ Risco ' + Math.round(m.risco * 100 / (f.capacete ? 2 : 1)) + '%'), '║ ' + E(0) + ' 🔙 Voltar', '║', '⛏️◆◇◆◇◆◇◆◇◆◇⛏️'];
  }
  if (nome === 'lojaMina') {
    const prox = PICARETAS[f.picareta + 1];
    return ['🛒◆◇『 𝐅𝐄𝐑𝐑𝐀𝐑𝐈𝐀 』◇◆🛒', '║', '║ 💵 *' + R(u.reais) + '*', '║', '║ ' + E(1) + ' ⛏️ ' + (prox ? prox.nome + ' · ' + R(prox.preco) : 'Picareta no máximo'), '║ ' + E(2) + ' ⛑️ ' + (f.capacete ? 'Capacete já é seu' : 'Capacete · R$ 8.000\n║      _metade do risco, mais diamante_'), '║ ' + E(3) + ' 🧨 3 dinamites · R$ 1.500', '║ ' + E(0) + ' 🔙 Voltar', '║', '⛏️◆◇◆◇◆◇◆◇◆◇⛏️'];
  }
  if (nome === 'cavalos') {
    return ['🏇▰▱『 𝐉𝐎́𝐐𝐔𝐄𝐈 𝐂𝐋𝐔𝐁𝐄 』▱▰🏇', '┆', '┆ 💵 *' + R(u.reais) + '*', '┆ Escolha o seu cavalo:', '┆', ...CAVALOS.map((c, i) => '┆ ' + E(i + 1) + ' 🐎 *' + c[0] + '* · paga ' + String(c[1]).replace('.', ',') + 'x'), '┆', '🏁▰▱▰▱▰▱▰▱▰▱🏁'];
  }
  return ['🎟️▰▱『 𝐀𝐏𝐎𝐒𝐓𝐀 』▱▰🎟️', '┆', '┆ 🐎 *' + CAVALOS[d.c][0] + '*', '┆', '┆ ' + E(1) + ' Apostar R$ 100', '┆ ' + E(2) + ' Apostar R$ 1.000', '┆ ' + E(3) + ' Apostar R$ 10.000', '┆ ' + E(0) + ' 🔙 Trocar cavalo', '┆', '┆ _Outro valor: !corrida ' + (d.c + 1) + ' 500_'];
}

async function enviar(G, nome, d = {}, aviso) {
  const l = tela(nome, d, G.shizukiUser(G.sender));
  if (aviso) l.splice(1, 0, '\n' + aviso + '\n');
  const env = await G.sock.sendMessage(G.from, { text: l.join('\n') }, { quoted: G.msg });
  for (const [k, s] of estados) if (s.exp < Date.now()) estados.delete(k);
  estados.set(env.key.id, { nome, d, dono: key(G.sender), exp: Date.now() + 180000 });
}

async function correr(G, c, valor) {
  const dizer = text => G.sock.sendMessage(G.from, { text }, { quoted: G.msg });
  const quem = key(G.sender);
  if (correndo.has(quem)) return dizer('🏇 Sua corrida ainda está rolando!');
  const u = G.shizukiUser(G.sender);
  if (!(valor >= 10)) return dizer('⚠️ Aposta mínima: *R$ 10*');
  if (valor > u.reais) return dizer('💸 Saldo insuficiente! Você tem *' + R(u.reais) + '*');
  correndo.add(quem);
  let pago = false;
  try {
    u.reais -= valor; G.salvarShizuki(G.sender, u);
    const vencedor = sortear(CAVALOS.map((x, i) => [i, 1 / x[1]]));
    const pos = CAVALOS.map(() => 0);
    const pista = titulo => ['🏇 *' + titulo + '*', '', ...pos.map((p, i) => E(i + 1) + ' 🏁' + '─'.repeat(10 - p) + '🐎' + '─'.repeat(p) + (i === c ? ' ⭐' : '')), '', '⭐ Seu: *' + CAVALOS[c][0] + '* · ' + R(valor)].join('\n');
    const env = await G.sock.sendMessage(G.from, { text: pista('PREPARAR...') }, { quoted: G.msg });
    const falas = ['FOI DADA A LARGADA!', 'DISPUTA ACIRRADA!', 'NA CURVA FINAL!', 'RETA FINAL!'];
    for (let volta = 0; volta < falas.length; volta++) {
      await espera(1500);
      pos.forEach((p, i) => { pos[i] = Math.min(9, p + 1 + Math.floor(Math.random() * 3)); });
      try { await G.sock.sendMessage(G.from, { text: pista(falas[volta]), edit: env.key }); } catch (e) {}
    }
    await espera(1500);
    pos[vencedor] = 10;
    const premio = vencedor === c ? Math.floor(valor * CAVALOS[c][1]) : 0;
    if (premio) { const v = G.shizukiUser(G.sender); v.reais += premio; G.salvarShizuki(G.sender, v); }
    pago = true;
    const fim = pista('FIM DE CORRIDA!') + '\n\n🏆 Venceu: *' + CAVALOS[vencedor][0] + '*\n' + (premio ? '🎉 Você ganhou *' + R(premio) + '*!' : '💔 Não foi dessa vez...') + '\n\n_!corrida pra apostar de novo_';
    try { await G.sock.sendMessage(G.from, { text: fim, edit: env.key }); } catch (e) { await dizer(fim); }
  } catch (e) {
    console.log('[corrida]', e.message);
    if (!pago) { const v = G.shizukiUser(G.sender); v.reais += valor; G.salvarShizuki(G.sender, v); }
  } finally { correndo.delete(quem); }
}
const largar = (G, c, valor) => { correr(G, c, valor).catch(e => console.log('[corrida]', e.message)); };

function agir(nome, n, d, u) {
  const f = dados(u);
  if (nome === 'pesca') {
    if (n === 1) return ['pesca', {}, pescar(u)];
    if (n === 2) return ['lojaPesca'];
    if (n === 3) { const v = valorPeixes(f); if (!v) return ['pesca', {}, '🪣 Seu balde está vazio.']; u.reais += v; f.peixes = {}; return ['pesca', {}, '💰 Peixes vendidos por *' + R(v) + '*']; }
  }
  if (nome === 'lojaPesca') {
    if (n === 0) return ['pesca'];
    if (n === 1) return ['lojaPesca', {}, pagar(u, 100, () => { f.minhoca += 10; }, '✅ +10 minhocas')];
    if (n === 2) return ['lojaPesca', {}, pagar(u, 2000, () => { f.dourada += 5; }, '✅ +5 iscas douradas')];
    if (n === 3) { const p = BARCOS[f.barco + 1]; return ['lojaPesca', {}, p ? pagar(u, p.preco, () => { f.barco++; }, '✅ ' + p.emoji + ' *' + p.nome + '* é seu!') : '🚢 Já é o melhor barco.']; }
  }
  if (nome === 'mina') {
    if (n === 1) return ['minas'];
    if (n === 2) return ['lojaMina'];
    if (n === 3) { const v = valorMinerios(f); if (!v) return ['mina', {}, '🎒 Sua mochila está vazia.']; u.reais += v; f.minerios = {}; return ['mina', {}, '💰 Minérios vendidos por *' + R(v) + '*']; }
  }
  if (nome === 'minas') {
    if (n === 0) return ['mina'];
    if (n >= 1 && n <= 3) return ['mina', {}, minerar(u, n - 1)];
  }
  if (nome === 'lojaMina') {
    if (n === 0) return ['mina'];
    if (n === 1) { const p = PICARETAS[f.picareta + 1]; return ['lojaMina', {}, p ? pagar(u, p.preco, () => { f.picareta++; }, '✅ *' + p.nome + '* é sua!') : '⛏️ Já é a melhor.']; }
    if (n === 2) return ['lojaMina', {}, f.capacete ? '⛑️ Você já tem.' : pagar(u, 8000, () => { f.capacete = 1; }, '✅ Capacete é seu!')];
    if (n === 3) return ['lojaMina', {}, pagar(u, 1500, () => { f.dinamite += 3; }, '✅ +3 dinamites')];
  }
  return null;
}

export async function tratarFazenda(sock, msg, from, sender, text, stanzaId, deps) {
  if (await tratarRural(sock, msg, from, sender, text, stanzaId, deps)) return true;
  const st = stanzaId && estados.get(stanzaId);
  if (!st || st.dono !== key(sender) || st.exp < Date.now()) return false;
  const t = String(text || '').trim();
  if (!/^[0-5]$/.test(t)) return false;
  const n = Number(t), G = { ...deps, sock, msg, from, sender };
  if (st.nome === 'cavalos') {
    if (n < 1) return false;
    estados.delete(stanzaId);
    await enviar(G, 'aposta', { c: n - 1 });
    return true;
  }
  if (st.nome === 'aposta') {
    if (n > 3) return false;
    estados.delete(stanzaId);
    if (n === 0) await enviar(G, 'cavalos');
    else largar(G, st.d.c, [100, 1000, 10000][n - 1]);
    return true;
  }
  const u = G.shizukiUser(sender);
  const res = agir(st.nome, n, st.d, u);
  if (!res) return false;
  estados.delete(stanzaId);
  G.salvarShizuki(sender, u);
  await enviar(G, ...res);
  return true;
}

export async function fazendaCmd(G, cmd) {
  const a = G.args || [];
  if (cmd === 'pescar') return enviar(G, 'pesca');
  if (cmd === 'minerar') return enviar(G, 'mina');
  const c = parseInt(a[0], 10), v = parseInt(a[1], 10);
  if (c >= 1 && c <= 5) return v ? largar(G, c - 1, v) : enviar(G, 'aposta', { c: c - 1 });
  return enviar(G, 'cavalos');
}
