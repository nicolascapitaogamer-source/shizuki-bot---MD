const estados = new Map();
const DIA = 86400000;
const key = j => String(j || '').split('@')[0].split(':')[0];
const at = j => '@' + key(j);
const R = n => 'R$ ' + Math.floor(n || 0).toLocaleString('pt-BR');
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase();

const I = (id, emoji, nome, preco, cat) => ({ id, emoji, nome, preco, cat });
const ITENS = [
  I('bicicleta','🚲','Bicicleta',800,'v'), I('moto','🛵','Moto',3500,'v'), I('carro','🚗','Carro Popular',12000,'v'),
  I('carroesportivo','🏎️','Carro Esportivo',45000,'v'), I('helicoptero','🚁','Helicóptero',150000,'v'), I('iate','🛥️','Iate',350000,'v'),
  I('jato','✈️','Jato Particular',1500000,'v'), I('jatosupersonico','🛸','Jato Supersônico',5000000,'v'),
  I('ilhapequena','🏖️','Ilha Pequena',500000,'i'), I('ilhamedia','🏝️','Ilha Média',1500000,'i'), I('ilhaparadisiaca','🌴','Ilha Paradisíaca',5000000,'i'),
  I('anel','💍','Anel',1500,'l'), I('relogio','⌚','Relógio Rolex',8000,'l'), I('coroa','👑','Coroa',15000,'l'), I('diamante','💎','Diamante',30000,'l'),
  I('celular','📱','Celular Top',800,'l'), I('notebook','💻','Notebook Gamer',2000,'l'), I('trofeu','🏆','Troféu',800,'l')
];
const CATS = { v: '🚘 Veículos', i: '🏝️ Ilhas', l: '💎 Luxo e eletrônicos' };
const item = id => ITENS.find(x => x.id === id);
const achar = t => ITENS.find(x => norm(x.id) === norm(t) || norm(x.nome) === norm(t));
const idDe = x => typeof x === 'string' ? x : x.id;
const meu = (u, id) => (u.itens || []).find(x => idDe(x) === id);
const vida = x => typeof x === 'object' ? (x.vida ?? 100) : 100;
const garagem = u => (u.itens || []).filter(x => item(idDe(x))?.cat === 'v');
const venda = (u, id) => Math.floor(item(id).preco * 0.5 * Math.max(0.2, vida(meu(u, id)) / 100));
const conserto = x => Math.ceil(item(idDe(x)).preco * 0.5 * (100 - vida(x)) / 100);

function render(u) {
  u.itens = u.itens || [];
}
function acumular(u) {
  const agora = Date.now();
  if (u.investido > 0) u.rendPend = (u.rendPend || 0) + u.investido * 0.01 * (agora - (u.ultimoRendimento || agora)) / DIA;
  u.ultimoRendimento = agora;
}
function banco(u, acao, v) {
  if (v < 1 || !v) return '❌ Nada pra movimentar.';
  if (acao === 'dep') {
    if (v > u.reais) return '💸 Saldo insuficiente!';
    u.reais -= v; u.banco = (u.banco || 0) + v;
    return '✅ Depositado: *' + R(v) + '*';
  }
  if (v > (u.banco || 0)) return '💸 Você não tem isso no banco!';
  u.banco -= v; u.reais += v;
  return '✅ Sacado: *' + R(v) + '*';
}
function investir(u, v) {
  if (!v || v < 100) return '⚠️ Mínimo: R$ 100';
  if (v > u.reais) return '💸 Saldo insuficiente!';
  acumular(u); u.reais -= v; u.investido = (u.investido || 0) + v;
  return '✅ Investido: *' + R(v) + '*';
}
function resgatar(u) {
  if (!(u.investido > 0)) return '❌ Você não tem investimento.';
  acumular(u);
  const lucro = Math.floor(u.rendPend || 0), total = u.investido + lucro;
  u.reais += total; u.investido = 0; u.rendPend = 0;
  return '💰 Resgatado: *' + R(total) + '* (lucro ' + R(lucro) + ')';
}
function comprar(u, id) {
  const it = item(id);
  if (meu(u, id)) return '❌ Você já tem ' + it.nome + '!';
  if (u.reais < it.preco) return '💸 Faltam *' + R(it.preco - u.reais) + '*';
  u.reais -= it.preco; render(u);
  u.itens.push(it.cat === 'v' ? { id, nome: it.nome, emoji: it.emoji, preco: it.preco, vida: 100, compradoEm: Date.now() } : id);
  return '✅ ' + it.emoji + ' *' + it.nome + '* é seu!';
}
function vender(u, id) {
  const x = meu(u, id);
  if (!x) return '❌ Você não tem esse item.';
  const v = venda(u, id);
  u.itens.splice(u.itens.indexOf(x), 1); u.reais += v;
  return '💰 Vendido por *' + R(v) + '*';
}
function arrumar(u, id) {
  const x = meu(u, id);
  if (!x || vida(x) >= 100) return '✅ Não precisa de conserto.';
  const c = conserto(x);
  if (u.reais < c) return '💸 Conserto custa *' + R(c) + '*';
  u.reais -= c; x.vida = 100; x.ultimaRevisao = Date.now();
  return '🔧 Consertado por *' + R(c) + '*';
}

function tela(nome, d, u, G) {
  if (nome === 'banco') return ['🏦━━━『 𝐁𝐀𝐍𝐂𝐎 』━━━🏦', '▏', '▏💵 Carteira: *' + R(u.reais) + '*', '▏🔐 Guardado: *' + R(u.banco) + '*', '▏', '▏*1* ➜ Depositar tudo', '▏*2* ➜ Sacar tudo', '▏*3* ➜ Mais opções', '▏', '🏦━━━━━━━━━━━━━━🏦'];
  if (nome === 'mais') return ['💳━━━『 𝐒𝐄𝐑𝐕𝐈𝐂̧𝐎𝐒 』━━━💳', '▏', '▏🧾 Dívidas: *' + R((u.dividas || []).reduce((s, x) => s + x.valor, 0)) + '*', '▏', '▏*1* ➜ Transferir ou emprestar', '▏*2* ➜ Pagar dívida', '▏*3* ➜ Voltar', '▏', '💳━━━━━━━━━━━━━━💳'];
  if (nome === 'ajuda') return ['💸━━━『 𝐄𝐍𝐕𝐈𝐀𝐑 』━━━💸', '▏', '▏Digite marcando a pessoa:', '▏*!transferir @pessoa 100*', '▏*!emprestar @pessoa 100*', '▏', '▏*1* ➜ Voltar'];
  if (nome === 'invest') {
    acumular(u);
    return ['📈 ▁▂▃▅▇ 𝐈𝐍𝐕𝐄𝐒𝐓 ▇▅▃▂▁', '┊', '┊ 💼 Aplicado: *' + R(u.investido) + '*', '┊ 🌱 Lucro: *' + R(u.rendPend) + '*', '┊ 💵 Carteira: *' + R(u.reais) + '*', '┊ ⏳ Rende 1% ao dia', '┊', '┊ *1* ▸ Investir R$ 500', '┊ *2* ▸ Investir R$ 5.000', '┊ *3* ▸ Resgatar tudo', '┊', '┊ _Outro valor: !investir 1000_'];
  }
  if (nome === 'shop') return ['🛍️ ┈┈ 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐒𝐇𝐎𝐏 ┈┈ 🛍️', '┆', '┆ 💵 *' + R(u.reais) + '*', '┆', '┆ *1* 🚘 Veículos', '┆ *2* 🏝️ Ilhas', '┆ *3* 💎 Luxo e eletrônicos', '┆', '🛍️ ┈┈┈┈┈┈┈┈┈┈┈┈┈┈ 🛍️'];
  if (nome === 'lista') {
    const l = ITENS.filter(x => x.cat === d.cat), tot = Math.ceil(l.length / 3);
    d.p = (d.p + tot) % tot;
    return ['🛒 ┈ ' + CATS[d.cat] + ' ┈ ' + (d.p + 1) + '/' + tot, '┆', ...l.slice(d.p * 3, d.p * 3 + 3).map((x, n) => '┆ *' + (n + 1) + '* ' + x.emoji + ' ' + x.nome + ' · ' + (meu(u, x.id) ? '✅ _vender_' : R(x.preco))), '┆', '┆ *4* ▶️ Próxima  *5* ◀️ Anterior', '┆ *0* 🔙 Voltar'];
  }
  if (nome === 'conf') {
    const it = item(d.id), tem = meu(u, d.id);
    return ['🧾 ┈┈ 𝐂𝐀𝐈𝐗𝐀 ┈┈ 🧾', '┆', '┆ ' + it.emoji + ' *' + it.nome + '*', '┆ ' + (tem ? '💰 Venda: ' + R(venda(u, d.id)) : '🏷️ Preço: ' + R(it.preco)), '┆', '┆ *1* ✅ ' + (tem ? 'Vender' : 'Comprar'), '┆ *2* 🔙 Voltar'];
  }
  if (nome === 'garagem') {
    const l = garagem(u);
    if (!l.length) return ['🏁▀▄▀▄『 𝐆𝐀𝐑𝐀𝐆𝐄𝐌 』▄▀▄▀🏁', '┃', '┃ 📭 Garagem vazia.', '┃ *1* 🛒 Ver veículos'];
    d.i = (d.i || 0) % l.length;
    const x = l[d.i], it = item(idDe(x)), v = vida(x), c = Math.round(v / 20);
    return ['🏁▀▄▀▄『 𝐆𝐀𝐑𝐀𝐆𝐄𝐌 』▄▀▄▀🏁', '┃ ' + (d.i + 1) + ' de ' + l.length, '┃', '┃ ' + it.emoji + ' *' + it.nome + '*', '┃ ' + '▰'.repeat(c) + '▱'.repeat(5 - c) + ' ' + v + '%', '┃', '┃ *1* 🔧 Arrumar (' + R(conserto(x)) + ')', '┃ *2* 💰 Vender', '┃ *3* ⏭️ Próximo veículo', '┃', '🏁▀▄▀▄▀▄▀▄▀▄▀▄▀▄▀▄🏁'];
  }
  return ['🤝━━『 𝐄𝐌𝐏𝐑𝐄́𝐒𝐓𝐈𝐌𝐎 』━━🤝', '▏', '▏' + at(d.de) + ' quer emprestar', '▏*' + R(d.valor) + '* pra ' + at(d.para), '▏🧾 Devolver: *' + R(d.valor * 1.1) + '*', '▏', '▏*1* ✅ Aceitar', '▏*2* ❌ Recusar'];
}

async function enviar(G, nome, d = {}, aviso, dono = G.sender) {
  const u = G.shizukiUser(dono);
  const l = tela(nome, d, u, G);
  if (aviso) l.splice(1, 0, aviso);
  const mentions = [G.sender, d.de, d.para].filter(Boolean);
  const env = await G.sock.sendMessage(G.from, { text: l.join('\n'), mentions }, { quoted: G.msg });
  estados.set(env.key.id, { nome, d, dono: key(dono), exp: Date.now() + 180000 });
  for (const [k, s] of estados) if (s.exp < Date.now()) estados.delete(k);
}

function agir(nome, n, d, u, G) {
  const salva = r => { G.salvarShizuki(G.sender, u); return r; };
  if (nome === 'banco') {
    if (n === 1) return ['banco', {}, salva(banco(u, 'dep', Math.floor(u.reais)))];
    if (n === 2) return ['banco', {}, salva(banco(u, 'saq', u.banco || 0))];
    if (n === 3) return ['mais', {}];
  }
  if (nome === 'mais') {
    if (n === 1) return ['ajuda', {}];
    if (n === 3) return ['banco', {}];
    if (n === 2) {
      const dv = (u.dividas || [])[0];
      if (!dv) return ['mais', {}, '✅ Você não deve nada.'];
      const v = Math.min(dv.valor, Math.floor(u.reais));
      if (v < 1) return ['mais', {}, '💸 Sem dinheiro na carteira.'];
      const c = G.shizukiUser(dv.para);
      u.reais -= v; c.reais += v; dv.valor -= v;
      u.dividas = u.dividas.filter(x => x.valor > 0);
      u.divida = Math.max(0, (u.divida || 0) - v);
      G.salvarShizuki(dv.para, c);
      return ['mais', {}, salva('✅ Pagou *' + R(v) + '*')];
    }
  }
  if (nome === 'ajuda' && n === 1) return ['banco', {}];
  if (nome === 'invest') {
    if (n === 1 || n === 2) return ['invest', {}, salva(investir(u, n === 1 ? 500 : 5000))];
    if (n === 3) return ['invest', {}, salva(resgatar(u))];
  }
  if (nome === 'shop' && n >= 1 && n <= 3) return ['lista', { cat: 'vil'[n - 1], p: 0 }];
  if (nome === 'lista') {
    if (n === 0) return ['shop', {}];
    if (n === 4 || n === 5) return ['lista', { cat: d.cat, p: d.p + (n === 4 ? 1 : -1) }];
    const it = ITENS.filter(x => x.cat === d.cat)[d.p * 3 + n - 1];
    if (n >= 1 && n <= 3 && it) return ['conf', { id: it.id, cat: d.cat, p: d.p }];
  }
  if (nome === 'conf') {
    const volta = { cat: d.cat, p: d.p };
    if (n === 1) return ['lista', volta, salva(meu(u, d.id) ? vender(u, d.id) : comprar(u, d.id))];
    if (n === 2) return ['lista', volta];
  }
  if (nome === 'garagem') {
    const x = garagem(u)[d.i || 0];
    if (!x) return n === 1 ? ['lista', { cat: 'v', p: 0 }] : null;
    if (n === 1) return ['garagem', d, salva(arrumar(u, idDe(x)))];
    if (n === 2) return ['conf', { id: idDe(x), cat: 'v', p: 0 }];
    if (n === 3) return ['garagem', { i: (d.i || 0) + 1 }];
  }
  return null;
}

export async function tratarBancoLuxo(sock, msg, from, sender, text, stanzaId, deps) {
  const st = stanzaId && estados.get(stanzaId);
  if (!st || st.dono !== key(sender) || st.exp < Date.now()) return false;
  const t = String(text || '').trim();
  if (!/^[0-5]$/.test(t)) return false;
  const G = { sock, msg, from, sender, ...deps };
  const n = Number(t);
  if (st.nome === 'emprestimo') {
    if (n !== 1 && n !== 2) return false;
    estados.delete(stanzaId);
    const { de, valor } = st.d;
    let r = '❌ Empréstimo recusado.';
    if (n === 1) {
      const c = G.shizukiUser(de), u = G.shizukiUser(sender);
      if (valor > c.reais) r = '💸 Quem ofereceu não tem mais esse saldo.';
      else {
        const dev = Math.floor(valor * 1.1);
        c.reais -= valor; u.reais += valor;
        u.dividas = [...(u.dividas || []), { para: de, valor: dev }];
        u.divida = (u.divida || 0) + dev;
        G.salvarShizuki(de, c); G.salvarShizuki(sender, u);
        r = '✅ Aceito! Pague em *!banco* ➜ 3 ➜ 2.';
      }
    }
    await sock.sendMessage(from, { text: r, mentions: [sender, de] }, { quoted: msg });
    return true;
  }
  const res = agir(st.nome, n, st.d, G.shizukiUser(sender), G);
  if (!res) return false;
  estados.delete(stanzaId);
  await enviar(G, ...res);
  return true;
}

export async function bancoCmd(X, cmd) {
  const G = X, a = X.args || [], u = G.shizukiUser(G.sender);
  const txt = a.join(' ').trim();
  const salva = r => { G.salvarShizuki(G.sender, u); return r; };
  if (cmd === 'banco') {
    const s = norm(a[0]), v = parseInt(a[1] || '0', 10);
    const acao = ['depositar', 'dep'].includes(s) ? 'dep' : ['sacar', 'saque'].includes(s) ? 'saq' : null;
    return enviar(G, 'banco', {}, acao && salva(banco(u, acao, v)));
  }
  if (cmd === 'investir') return enviar(G, 'invest', {}, a[0] && salva(investir(u, parseInt(a[0], 10))));
  if (cmd === 'resgatar') return enviar(G, 'invest', {}, salva(resgatar(u)));
  if (cmd === 'loja') {
    const it = achar(txt);
    return it ? enviar(G, 'conf', { id: it.id, cat: it.cat, p: 0 }) : enviar(G, 'shop');
  }
  if (cmd === 'vender') {
    const it = achar(txt);
    return it && meu(u, it.id) ? enviar(G, 'conf', { id: it.id, cat: it.cat, p: 0 }) : enviar(G, 'shop', {}, '💡 Abra a categoria e escolha um item seu.');
  }
  if (cmd === 'garagem') return enviar(G, 'garagem', { i: 0 });
  if (cmd === 'emprestar') {
    const ctx = X.msg.message.extendedTextMessage?.contextInfo;
    const para = ctx?.mentionedJid?.[0] || ctx?.participant;
    const valor = parseInt(a.find(x => /^\d+$/.test(x)) || '0', 10);
    if (!para || key(para) === key(G.sender) || valor < 100 || valor > u.reais) return enviar(G, 'ajuda', {}, '⚠️ Marque outra pessoa, mínimo R$ 100, e tenha o saldo.');
    return enviar(G, 'emprestimo', { de: G.sender, para, valor }, null, para);
  }
}
