// Fazenda: plantação, animais, mercado, sede, imóveis e estações
const estados = new Map();
const HORA = 3600000, DIA = 24 * HORA, ESTACAO = 2 * DIA;
const key = j => String(j || '').split('@')[0].split(':')[0];
const R = n => 'R$ ' + Math.floor(n || 0).toLocaleString('pt-BR');
const E = n => n + '\uFE0F\u20E3';
const tempo = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'min' : ''); };

const ESTACOES = [
  { nome: 'Primavera', emoji: '🌸', aviso: 'Plantas crescem mais rápido', cresce: 0.75 },
  { nome: 'Verão', emoji: '☀️', aviso: 'O mato cresce! Corte ou colhe metade', cresce: 1 },
  { nome: 'Outono', emoji: '🍂', aviso: 'Vendas valem 30% a mais', cresce: 1 },
  { nome: 'Inverno', emoji: '❄️', aviso: 'Animais sem aquecedor morrem em 24h', cresce: 1.5 }
];
const idx = t => Math.floor(t / ESTACAO);
const estacao = t => ESTACOES[idx(t) % 4];

const PLANTAS = [
  { id: 'cenoura', emoji: '🥕', nome: 'Cenoura', custo: 20, horas: 0.5, venda: 50 },
  { id: 'milho', emoji: '🌽', nome: 'Milho', custo: 60, horas: 2, venda: 180 },
  { id: 'morango', emoji: '🍓', nome: 'Morango', custo: 200, horas: 4, venda: 650 },
  { id: 'cafe', emoji: '☕', nome: 'Café', custo: 600, horas: 8, venda: 2100 },
  { id: 'abobora', emoji: '🎃', nome: 'Abóbora', custo: 1500, horas: 12, venda: 5500 },
  { id: 'trigo', emoji: '🌾', nome: 'Trigo', custo: 40, horas: 1, venda: 110 }
];
const SILOS = [['Pequeno', 60, 0], ['Médio', 150, 15000], ['Grande', 400, 60000], ['Gigante', 1000, 200000]];
const VACINA = 3000;
const cap = f => SILOS[f.silo || 0][1];
const cura = b => Math.round(BICHOS.find(x => x.id === b.id).preco * 0.1);
function moer(f, id, taxa) {
  const n = Math.min(f.celeiro[id] || 0, Math.floor(Math.max(0, cap(f) - f.racao) / taxa));
  if (!n) return f.celeiro[id] ? '📦 Ração no limite. Amplie o *!celeiro*.' : '📭 Você não tem esse grão colhido.';
  f.celeiro[id] -= n; f.racao += n * taxa; conta(f, 'moeu', n * taxa);
  return '⚙️ Moeu *' + n + '* e fez *' + (n * taxa) + '* rações';
}
const BICHOS = [
  { id: 'galinha', emoji: '🐔', nome: 'Galinha', preco: 2000, cercado: 'Galinheiro', precoCerca: 10000, racao: 1, horas: 3, produto: 'ovo', pEmoji: '🥚', pNome: 'Ovos', venda: 200 },
  { id: 'ovelha', emoji: '🐑', nome: 'Ovelha', preco: 8000, cercado: 'Aprisco', precoCerca: 25000, racao: 2, horas: 6, produto: 'la', pEmoji: '🧶', pNome: 'Lã', venda: 700 },
  { id: 'porco', emoji: '🐖', nome: 'Porco', preco: 15000, cercado: 'Chiqueiro', precoCerca: 40000, racao: 3, horas: 8, produto: 'trufa', pEmoji: '🍄', pNome: 'Trufas', venda: 1300 },
  { id: 'vaca', emoji: '🐄', nome: 'Vaca', preco: 25000, cercado: 'Curral', precoCerca: 60000, racao: 5, horas: 8, produto: 'leite', pEmoji: '🥛', pNome: 'Leite', venda: 2200 }
];
const AQUECEDOR = 8000, LOTACAO = 5;
const CASAS = [['Casebre', 0], ['Casa de Campo', 30000], ['Sobrado da Roça', 150000], ['Mansão Rural', 800000]];
const TERRENOS = [5000, 20000, 60000];
const IMOVEIS = [
  { id: 'chale', emoji: '🛖', nome: 'Chalé', preco: 50000, dia: 1250 },
  { id: 'armazem', emoji: '🏪', nome: 'Armazém', preco: 200000, dia: 5000 },
  { id: 'pousada', emoji: '🏨', nome: 'Pousada', preco: 900000, dia: 22000 }
];

function dados(u, agora = Date.now()) {
  u.rural = u.rural || {};
  const f = u.rural;
  f.nome = f.nome || 'Sem nome';
  f.casa = f.casa || 0; f.terreno = f.terreno || 0; f.racao = f.racao || 0;
  f.canteiros = f.canteiros || []; f.bichos = f.bichos || []; f.celeiro = f.celeiro || {};
  f.cercados = f.cercados || {}; f.aquecedor = f.aquecedor || {}; f.imoveis = f.imoveis || {};
  f.visto = f.visto || agora;
  return f;
}
const qtdCanteiros = f => 3 + f.terreno * 3;

// Morre quem passou 24h de inverno sem aquecedor
function frio(f, agora = Date.now()) {
  const mortos = [];
  f.bichos = f.bichos.filter(b => {
    for (let i = idx(Math.max(f.visto, b.desde)); i <= idx(agora); i++) {
      if (i % 4 !== 3) continue;
      const ini = Math.max(i * ESTACAO, b.desde);
      const fim = Math.min((i + 1) * ESTACAO, agora, f.aquecedor[b.id] || agora);
      if (fim - ini >= DIA) { mortos.push(b.id); return false; }
    }
    return true;
  });
  // guarda o começo da estação para não perder o frio já acumulado
  f.visto = idx(agora) * ESTACAO;
  return mortos;
}
const temMato = (f, agora = Date.now()) => idx(agora) % 4 === 1 && agora - Math.max(f.capinado || 0, idx(agora) * ESTACAO) >= 3 * HORA;

function pagar(u, preco, fazer, ok) {
  if ((u.reais || 0) < preco) return '💸 Faltam *' + R(preco - (u.reais || 0)) + '*';
  u.reais -= preco; fazer(); return ok;
}
function plantar(u, p) {
  const f = dados(u), livres = qtdCanteiros(f) - f.canteiros.length;
  if (!livres) return '🌱 Todos os canteiros estão ocupados.';
  const n = Math.min(livres, Math.floor((u.reais || 0) / p.custo));
  if (!n) return '💸 Cada semente custa *' + R(p.custo) + '*';
  const pronto = Date.now() + p.horas * HORA * estacao(Date.now()).cresce;
  u.reais -= n * p.custo;
  for (let i = 0; i < n; i++) f.canteiros.push({ id: p.id, pronto });
  return '🌱 Plantou ' + p.emoji + ' *' + p.nome + '* ×' + n + ' (-' + R(n * p.custo) + ')\n⏳ Pronto em ' + tempo(pronto - Date.now());
}
function colher(u) {
  const f = dados(u), agora = Date.now();
  const prontos = f.canteiros.filter(c => c.pronto <= agora);
  if (!prontos.length) return '⏳ Nada pronto pra colher.';
  const mato = temMato(f);
  f.canteiros = f.canteiros.filter(c => c.pronto > agora);
  const soma = {};
  for (const c of prontos) soma[c.id] = (soma[c.id] || 0) + 1;
  const linhas = [];
  for (const [id, q] of Object.entries(soma)) {
    const p = PLANTAS.find(x => x.id === id), n = mato ? Math.ceil(q / 2) : q;
    f.celeiro[id] = (f.celeiro[id] || 0) + n;
    conta(f, 'colheu', n);
    linhas.push(p.emoji + ' ' + p.nome + ' ×' + n);
  }
  return (mato ? '🌿 O mato estragou metade da colheita!\n' : '') + '🧺 Colheita:\n' + linhas.join('\n');
}
function alimentar(f) {
  const agora = Date.now();
  let n = 0, faltou = 0;
  for (const b of f.bichos) {
    if (b.pronto || b.doente) continue;
    const t = BICHOS.find(x => x.id === b.id);
    if (f.racao < t.racao) { faltou++; continue; }
    f.racao -= t.racao; b.pronto = agora + t.horas * HORA; n++; conta(f, 'alimentou', 1);
  }
  if (!n && !faltou) return '😋 Ninguém está com fome.';
  return '🌾 Alimentou *' + n + '* bicho(s)' + (faltou ? '\n⚠️ Faltou ração para ' + faltou : '');
}
function coletar(f) {
  const agora = Date.now(), soma = {};
  for (const b of f.bichos) {
    if (!b.pronto || b.pronto > agora) continue;
    const t = BICHOS.find(x => x.id === b.id);
    f.celeiro[t.produto] = (f.celeiro[t.produto] || 0) + 1;
    soma[t.id] = (soma[t.id] || 0) + 1; conta(f, 'coletou', 1);
    delete b.pronto;
    if (!(f.vacina > agora) && Math.random() < 0.1) b.doente = true;
  }
  const linhas = Object.entries(soma).map(([id, q]) => { const t = BICHOS.find(x => x.id === id); return t.pEmoji + ' ' + t.pNome + ' ×' + q; });
  return linhas.length ? '🧺 Coletou:\n' + linhas.join('\n') : '⏳ Nada pra coletar ainda.';
}
const itens = () => [...PLANTAS.map(p => [p.id, p.emoji, p.nome, p.venda]), ...BICHOS.map(b => [b.produto, b.pEmoji, b.pNome, b.venda]), ['farinha', '🍞', 'Farinha', 500], ['mel', '🍯', 'Mel', 400], ...RECEITAS.map(r => [r.id, r.emoji, r.nome, r.venda])];
function valorCeleiro(f) {
  const base = itens().reduce((s, [id, , , v]) => s + (f.celeiro[id] || 0) * v, 0);
  return Math.floor(base * (1 + f.casa * 0.05) * (estacao(Date.now()).nome === 'Outono' ? 1.3 : 1));
}
const aluguel = f => Math.floor(IMOVEIS.reduce((s, m) => s + (f.imoveis[m.id] ? m.dia * Math.min(3, (Date.now() - f.imoveis[m.id]) / DIA) : 0), 0));

const MISSOES = [['colheu', 6, '🧺 Colha 6 plantas', 1500], ['alimentou', 3, '🌾 Alimente 3 bichos', 1200], ['coletou', 3, '🥚 Colete 3 produtos', 1800], ['vendeu', 2000, '💰 Venda R$ 2.000', 1500], ['moeu', 20, '⚙️ Moa 20 rações', 1000]];
const diaBR = () => Math.floor((Date.now() - 3 * HORA) / DIA);
function hoje(f) {
  if (f.hoje?.dia !== diaBR()) f.hoje = { dia: diaBR(), pegas: [] };
  return f.hoje;
}
const conta = (f, k, n) => { const h = hoje(f); h[k] = (h[k] || 0) + n; };
const doDia = () => [0, 1, 2].map(i => MISSOES[(diaBR() + i) % MISSOES.length]);
const NPCS = [['👨‍🌾 Seu Zé', 0.7], ['👵 Dona Cida', 0.9], ['🤠 Tião', 1.15], ['🎩 Coronel Bento', 1.5]];
function lote(f) {
  if (f.leilao) return f.leilao;
  const lotes = [...BICHOS.map(b => ({ bicho: b.id, nome: b.emoji + ' ' + b.nome, base: b.preco })), ...[['milho', 30], ['cafe', 10], ['abobora', 5]].map(([id, q]) => { const p = PLANTAS.find(x => x.id === id); return { item: id, q, nome: p.emoji + ' ' + p.nome + ' ×' + q, base: p.venda * q }; })];
  const [npc, fator] = NPCS[Math.floor(Math.random() * NPCS.length)];
  const l = lotes[Math.floor(Math.random() * lotes.length)];
  return (f.leilao = { ...l, npc, limite: Math.round(l.base * fator), lance: Math.round(l.base * 0.5) });
}
function lancar(u, f, alta) {
  const l = f.leilao, meu = Math.round(l.lance * (1 + alta));
  if (l.bicho && !f.cercados[l.bicho]) return '🔒 Construa o cercado desse animal primeiro.';
  if (l.bicho && f.bichos.filter(x => x.id === l.bicho).length >= LOTACAO) return '🚧 Cercado lotado.';
  if ((u.reais || 0) < meu) return '💸 Seu lance seria *' + R(meu) + '* e falta dinheiro.';
  if (meu < l.limite) {
    l.lance = Math.min(l.limite, Math.round(meu * 1.08));
    return l.npc + ' cobriu: *' + R(l.lance) + '*';
  }
  u.reais -= meu;
  if (l.bicho) f.bichos.push({ id: l.bicho, desde: Date.now() });
  else f.celeiro[l.item] = (f.celeiro[l.item] || 0) + l.q;
  f.leilao = null; f.leilaoCd = Date.now() + HORA;
  return '🔨 *Vendido!* Você levou ' + l.nome + ' por *' + R(meu) + '*';
}

const COLMEIA = 5000, MAX_COLMEIAS = 5, LAGO = 20000, MAX_PEIXES = 10, CACHORRO = 12000;
const PEIXES = [{ emoji: '🐟', nome: 'Tilápia', preco: 300, venda: 800, horas: 3 }, { emoji: '🐠', nome: 'Carpa', preco: 1000, venda: 2800, horas: 8 }, { emoji: '🎏', nome: 'Koi', preco: 5000, venda: 9000, horas: 24 }];
const guarda = f => f.cao && Date.now() - f.cao < 2 * DIA;
function raposa(f) {
  if (f.raposaDia === diaBR()) return;
  f.raposaDia = diaBR();
  const [id, q] = Object.entries(f.celeiro).sort((a, b) => b[1] - a[1])[0] || [];
  if (!q || Math.random() >= 0.2) return;
  if (guarda(f)) return '🐕 Seu cachorro espantou uma raposa!';
  const levou = Math.ceil(q / 2), item = itens().find(x => x[0] === id);
  f.celeiro[id] -= levou;
  return '🦊 Uma raposa levou ' + item[1] + ' ×' + levou + '! Veja o *!cao*';
}

const RECEITAS = [
  { id: 'omelete', emoji: '🍳', nome: 'Omelete', nivel: 1, usa: { ovo: 2 }, venda: 600 },
  { id: 'pao', emoji: '🥖', nome: 'Pão', nivel: 1, usa: { farinha: 1 }, venda: 800 },
  { id: 'queijo', emoji: '🧀', nome: 'Queijo', nivel: 1, usa: { leite: 1 }, venda: 3200 },
  { id: 'bolo', emoji: '🍰', nome: 'Bolo', nivel: 2, usa: { ovo: 1, farinha: 1, leite: 1 }, venda: 4200 },
  { id: 'torta', emoji: '🥧', nome: 'Torta de Mel', nivel: 3, usa: { mel: 1, farinha: 1, leite: 1 }, venda: 5000 }
];
const INGREDIENTES = [['ovo', '🥚', 'Ovos', 220], ['farinha', '🍞', 'Farinha', 550], ['leite', '🥛', 'Leite', 2400], ['mel', '🍯', 'Mel', 450]];
const LIMITE = 10;
function compras(f) {
  if (f.compras?.dia !== diaBR()) f.compras = { dia: diaBR() };
  return f.compras;
}
const MEIA = HORA / 2;
const chef = f => Math.min(5, 1 + Math.floor((f.cozinhou || 0) / 3));
const feiraAberta = () => Math.floor(Date.now() / MEIA) % 2 === 0;
const viraFeira = () => MEIA - (Date.now() % MEIA);
const DELIVERY = [['🍔 Lanche', 30, 30], ['🍕 Pizza', 70, 60], ['🍱 Banquete', 150, 100]];
export function fome(u) {
  u.comida = u.comida || { nivel: 100, t: Date.now(), despensa: 0 };
  return Math.max(0, Math.round(u.comida.nivel - (Date.now() - u.comida.t) / HORA * 2));
}
const comer = (u, n) => { u.comida.nivel = Math.min(100, fome(u) + n); u.comida.t = Date.now(); };

// DESIGN-V2
const TEMAS = { '𝐅𝐀𝐙𝐄𝐍𝐃𝐀': ['🚜', '🌻'], '𝐏𝐋𝐀𝐍𝐓𝐀𝐂̧𝐀̃𝐎': ['🌱', '🥕'], '𝐒𝐄𝐌𝐄𝐍𝐓𝐄𝐒': ['🌰', '🌽'], '𝐀𝐍𝐈𝐌𝐀𝐈𝐒': ['🐄', '🐔'], '𝐌𝐄𝐑𝐂𝐀𝐃𝐎': ['🛒', '🏪'], '𝐂𝐄𝐑𝐂𝐀𝐃𝐎𝐒': ['🚧', '🪵'], '𝐂𝐑𝐈𝐀𝐃𝐎𝐔𝐑𝐎': ['🐣', '🐑'], '𝐀𝐐𝐔𝐄𝐂𝐄𝐃𝐎𝐑𝐄𝐒': ['🔥', '❄️'], '𝐏𝐑𝐎𝐏𝐑𝐈𝐄𝐃𝐀𝐃𝐄': ['🏡', '🔨'], '𝐈𝐌𝐎́𝐕𝐄𝐈𝐒': ['🏢', '🔑'], '𝐂𝐄𝐋𝐄𝐈𝐑𝐎': ['📦', '🌾'], '𝐌𝐈𝐒𝐒𝐎̃𝐄𝐒': ['📜', '🎁'], '𝐋𝐄𝐈𝐋𝐀̃𝐎': ['🔨', '💰'], '𝐀𝐏𝐈𝐀́𝐑𝐈𝐎': ['🐝', '🍯'], '𝐂𝐎𝐙𝐈𝐍𝐇𝐀': ['👩‍🍳', '🍰'], '𝐅𝐄𝐈𝐑𝐀': ['🎪', '🧺'], '𝐂𝐎𝐌𝐈𝐃𝐀': ['🍽️', '🍕'], '𝐈𝐍𝐆𝐑𝐄𝐃𝐈𝐄𝐍𝐓𝐄𝐒': ['🛒', '🥚'], '𝐋𝐀𝐆𝐎': ['🎣', '🐟'], '𝐂𝐀̃𝐎 𝐃𝐄 𝐆𝐔𝐀𝐑𝐃𝐀': ['🐕', '🦴'], '𝐌𝐎𝐈𝐍𝐇𝐎': ['⚙️', '🌾'], '𝐕𝐄𝐓𝐄𝐑𝐈𝐍𝐀́𝐑𝐈𝐎': ['🩺', '💊'] };
const caixa = (titulo, linhas) => {
  const [a, b] = TEMAS[titulo] || ['🌾', '🌿'];
  const corte = linhas.findIndex(x => x.includes('\uFE0F\u20E3'));
  const info = linhas.slice(0, corte), opcoes = linhas.slice(corte);
  while (info.length && !info[info.length - 1]) info.pop();
  return ['✿ ━━━━━━━━━━━━ ✿', '    ' + a + ' *' + titulo + '* ' + b, '✿ ━━━━━━━━━━━━ ✿', '', ...info, '', '╭───── ' + a + ' ─────╮', ...opcoes.filter(Boolean).map(x => x.split('\n┃').join('\n')), '╰───── ' + b + ' ─────╯'];
};
const voltar = E(0) + ' 🔙 Voltar';

function tela(nome, u) {
  const f = dados(u), agora = Date.now(), est = estacao(agora);
  const saldo = '💵 *' + R(u.reais) + '*';
  if (nome === 'sede') {
    return caixa('𝐅𝐀𝐙𝐄𝐍𝐃𝐀', ['🏡 *' + f.nome + '*', '🏠 ' + CASAS[f.casa][0], saldo, est.emoji + ' *' + est.nome + '* (muda em ' + tempo((idx(agora) + 1) * ESTACAO - agora) + ')', '_' + est.aviso + '_', '', E(1) + ' 🌱 Plantação', E(2) + ' 🐄 Animais', E(3) + ' 🏪 Mercado', E(4) + ' 🏡 Casa, terra e imóveis', E(5) + ' 📦 Celeiro', E(6) + ' ⚙️ Moinho', E(7) + ' 🩺 Veterinário', E(8) + ' 📜 Missões', E(9) + ' 🔨 Leilão', '', '_Mais: !apiario · !lago · !cao_', '_!cozinhar · !feira_', '_Nome: !fazenda nome Sítio Feliz_']);
  }
  if (nome === 'plantacao') {
    const soma = {};
    for (const c of f.canteiros) { const k = c.id + (c.pronto <= agora ? ':ok' : ''); soma[k] = soma[k] || { n: 0, pronto: c.pronto, id: c.id }; soma[k].n++; soma[k].pronto = Math.max(soma[k].pronto, c.pronto); }
    const linhas = Object.values(soma).map(s => { const p = PLANTAS.find(x => x.id === s.id); return p.emoji + ' ' + p.nome + ' ×' + s.n + (s.pronto <= agora ? ' ✅' : ' ⏳ ' + tempo(s.pronto - agora)); });
    return caixa('𝐏𝐋𝐀𝐍𝐓𝐀𝐂̧𝐀̃𝐎', ['🟫 Canteiros: *' + f.canteiros.length + '/' + qtdCanteiros(f) + '*', ...linhas, temMato(f) ? '🌿 *O mato tomou conta!*' : '✨ Terreno limpo', '', E(1) + ' 🌱 Plantar', E(2) + ' 🧺 Colher', E(3) + ' ✂️ Cortar o mato', voltar]);
  }
  if (nome === 'sementes') {
    return caixa('𝐒𝐄𝐌𝐄𝐍𝐓𝐄𝐒', [saldo, '_Planta em todos os canteiros livres_', '', ...PLANTAS.map((p, i) => E(i + 1) + ' ' + p.emoji + ' ' + p.nome + ' · ' + R(p.custo) + ' ➜ ' + R(p.venda)), voltar]);
  }
  if (nome === 'animais') {
    const linhas = [];
    for (const b of BICHOS) {
      if (!f.cercados[b.id]) { linhas.push('🔒 _' + b.cercado + ' · ' + R(b.precoCerca) + '_'); continue; }
      const meus = f.bichos.filter(x => x.id === b.id);
      const ok = meus.filter(x => x.pronto && x.pronto <= agora).length, fome = meus.filter(x => !x.pronto && !x.doente).length, mal = meus.filter(x => x.doente).length;
      const status = !meus.length ? '💤 vazio' : [fome && '😋 ' + fome + ' com fome', ok && '✅ ' + ok + ' pra coletar', mal && '🤒 ' + mal + ' doente(s)'].filter(Boolean).join(' · ') || '⏳ produzindo';
      linhas.push(b.emoji + ' *' + b.cercado + '*' + (f.aquecedor[b.id] ? ' 🔥' : ''), '   ' + '▰'.repeat(meus.length) + '▱'.repeat(LOTACAO - meus.length) + '  ' + meus.length + '/' + LOTACAO, '   ' + status, '');
    }
    return caixa('𝐀𝐍𝐈𝐌𝐀𝐈𝐒', ['🌾 Ração no estoque: *' + f.racao + '*', '', ...linhas, E(1) + ' 🌾 Alimentar todos', E(2) + ' 🧺 Coletar', E(3) + ' 🏪 Ir ao mercado', voltar]);
  }
  if (nome === 'mercado') {
    return caixa('𝐌𝐄𝐑𝐂𝐀𝐃𝐎', [saldo, '', E(1) + ' 🌱 Sementes', E(2) + ' 🌾 20 rações · R$ 600', E(3) + ' 🚧 Cercados', E(4) + ' 🐔 Comprar animais', E(5) + ' 🔥 Aquecedores', voltar]);
  }
  if (nome === 'cercados') {
    return caixa('𝐂𝐄𝐑𝐂𝐀𝐃𝐎𝐒', [saldo, '', ...BICHOS.map((b, i) => E(i + 1) + ' ' + b.emoji + ' ' + b.cercado + ' · ' + (f.cercados[b.id] ? '✅' : R(b.precoCerca))), voltar]);
  }
  if (nome === 'loja') {
    return caixa('𝐂𝐑𝐈𝐀𝐃𝐎𝐔𝐑𝐎', [saldo, '', ...BICHOS.map((b, i) => E(i + 1) + ' ' + b.emoji + ' ' + b.nome + ' · ' + R(b.preco) + (f.cercados[b.id] ? '' : ' 🔒') + '\n┃      _' + b.pNome + ' ' + R(b.venda) + ' a cada ' + b.horas + 'h_'), voltar]);
  }
  if (nome === 'aquecedores') {
    return caixa('𝐀𝐐𝐔𝐄𝐂𝐄𝐃𝐎𝐑𝐄𝐒', [saldo, '', ...BICHOS.map((b, i) => E(i + 1) + ' 🔥 ' + b.cercado + ' · ' + (f.aquecedor[b.id] ? '✅' : R(AQUECEDOR))), voltar]);
  }
  if (nome === 'casa') {
    const c = CASAS[f.casa + 1], t = TERRENOS[f.terreno];
    return caixa('𝐏𝐑𝐎𝐏𝐑𝐈𝐄𝐃𝐀𝐃𝐄', [saldo, '🏠 ' + CASAS[f.casa][0] + ' (+' + f.casa * 5 + '% nas vendas)', '', E(1) + ' 🔨 ' + (c ? c[0] + ' · ' + R(c[1]) : 'Casa no máximo'), E(2) + ' 🟫 ' + (t ? '+3 canteiros · ' + R(t) : 'Terreno no máximo'), E(3) + ' 🏢 Imóveis', voltar]);
  }
  if (nome === 'imoveis') {
    return caixa('𝐈𝐌𝐎́𝐕𝐄𝐈𝐒', [saldo, '💰 Aluguel a receber: *' + R(aluguel(f)) + '*', '', ...IMOVEIS.map((m, i) => E(i + 1) + ' ' + m.emoji + ' ' + m.nome + ' · ' + (f.imoveis[m.id] ? '✅' : R(m.preco)) + ' _(' + R(m.dia) + '/dia)_'), E(4) + ' 💰 Receber aluguel', voltar]);
  }
  if (nome === 'moinho') {
    return caixa('𝐌𝐎𝐈𝐍𝐇𝐎', ['🌽 Milho: *' + (f.celeiro.milho || 0) + '*', '🌾 Trigo: *' + (f.celeiro.trigo || 0) + '*', '📦 Ração: *' + f.racao + '/' + cap(f) + '*', '', E(1) + ' 🌽 Milho ➜ 10 rações', E(2) + ' 🌾 Trigo ➜ 6 rações', E(3) + ' 🍞 3 trigos ➜ farinha', E(4) + ' 🌱 Plantar', voltar]);
  }
  if (nome === 'veterinario') {
    const mal = f.bichos.filter(b => b.doente);
    return caixa('𝐕𝐄𝐓𝐄𝐑𝐈𝐍𝐀́𝐑𝐈𝐎', [saldo, ...(mal.length ? mal.map(b => '🤒 ' + BICHOS.find(x => x.id === b.id).emoji + ' doente') : ['💚 Animais saudáveis']), f.vacina > agora ? '💉 Vacinados por ' + tempo(f.vacina - agora) : '💉 Sem vacina', '', E(1) + ' 💊 Tratar todos · ' + R(mal.reduce((s, b) => s + cura(b), 0)), E(2) + ' 💉 Vacinar 3 dias · ' + R(VACINA), E(3) + ' 🐾 Consulta do pet · R$ 1.000', voltar]);
  }
  if (nome === 'missoes') {
    const h = hoje(f), m = doDia();
    return caixa('𝐌𝐈𝐒𝐒𝐎̃𝐄𝐒', ['_Trocam todo dia. Toque o número pra receber_', '', ...m.map(([k, meta, t, p], i) => E(i + 1) + ' ' + t + '\n┃      ' + (h.pegas.includes(k) ? '✅ recebida' : Math.min(h[k] || 0, meta) + '/' + meta + ' · ' + R(p))), voltar]);
  }
  if (nome === 'leilao') {
    if (f.leilaoCd > agora) return caixa('𝐋𝐄𝐈𝐋𝐀̃𝐎', ['⏳ Próximo leilão em ' + tempo(f.leilaoCd - agora), '', voltar]);
    const l = lote(f);
    return caixa('𝐋𝐄𝐈𝐋𝐀̃𝐎', [saldo, '🎁 *' + l.nome + '*', '🏷️ Vale ' + R(l.base), '🙋 Disputando: ' + l.npc, '🔨 Lance atual: *' + R(l.lance) + '*', '', E(1) + ' ✋ Lance +10% · ' + R(l.lance * 1.1), E(2) + ' 🚀 Lance +30% · ' + R(l.lance * 1.3), E(3) + ' 🏳️ Desistir', voltar]);
  }
  if (nome === 'apiario') {
    const c = f.colmeias || [], ok = c.filter(t => t <= agora).length, falta = c.filter(t => t > agora);
    return caixa('𝐀𝐏𝐈𝐀́𝐑𝐈𝐎', [saldo, '🐝 Colmeias: *' + c.length + '/' + MAX_COLMEIAS + '*', '🍯 Prontas: *' + ok + '*', ...(falta.length ? ['⏳ Próxima em ' + tempo(Math.min(...falta) - agora)] : []), '', E(1) + ' 🐝 Nova colmeia · ' + R(COLMEIA), E(2) + ' 🍯 Colher mel', voltar]);
  }
  if (nome === 'lago') {
    if (!f.lago) return caixa('𝐋𝐀𝐆𝐎', [saldo, '🕳️ Você ainda não tem um lago', '', E(1) + ' ⛏️ Cavar lago · ' + R(LAGO), voltar]);
    const meus = f.peixes || [];
    return caixa('𝐋𝐀𝐆𝐎', [saldo, '🌊 Peixes: *' + meus.length + '/' + MAX_PEIXES + '*', ...PEIXES.map((p, i) => { const q = meus.filter(x => x.id === i); return q.length ? p.emoji + ' ' + p.nome + ' ×' + q.length + ' · ✅ ' + q.filter(x => x.pronto <= agora).length : ''; }).filter(Boolean), '', ...PEIXES.map((p, i) => E(i + 1) + ' ' + p.emoji + ' ' + p.nome + ' · ' + R(p.preco) + ' ➜ ' + R(p.venda)), E(4) + ' 💰 Vender tilápias e carpas', E(5) + ' 🎏 Vender kois adultos', voltar]);
  }
  if (nome === 'cao') {
    return caixa('𝐂𝐀̃𝐎 𝐃𝐄 𝐆𝐔𝐀𝐑𝐃𝐀', [saldo, !f.cao ? '🏚️ Fazenda sem proteção' : guarda(f) ? '🐕 De guarda por mais ' + tempo(f.cao + 2 * DIA - agora) : '😴 Com fome, não está vigiando', '🌾 Ração: *' + f.racao + '*', '_Sem ele, a raposa pode roubar o celeiro_', '', E(1) + (f.cao ? ' 🦴 Alimentar · 2 rações' : ' 🐕 Adotar cachorro · ' + R(CACHORRO)), voltar]);
  }
  if (nome === 'cozinhar') {
    const nv = chef(f), ing = Object.fromEntries(itens().map(x => [x[0], x[1]]));
    return caixa('𝐂𝐎𝐙𝐈𝐍𝐇𝐀', ['👩‍🍳 Nível *' + nv + '* · ' + (f.cozinhou || 0) + ' pratos', '_Venda os pratos no !celeiro_', saldo, '', ...RECEITAS.map((r, i) => E(i + 1) + ' ' + r.emoji + ' ' + r.nome + (nv < r.nivel ? ' 🔒 nv ' + r.nivel : ' ➜ ' + R(r.venda)) + '\n┃      ' + Object.entries(r.usa).map(([k, q]) => ing[k] + ' ' + (f.celeiro[k] || 0) + '/' + q).join(' · ')), E(6) + ' 🛒 Mercado de ingredientes', voltar]);
  }
  if (nome === 'ingredientes') {
    const c = compras(f);
    return caixa('𝐈𝐍𝐆𝐑𝐄𝐃𝐈𝐄𝐍𝐓𝐄𝐒', [saldo, '_Cada toque compra 2_', '', ...INGREDIENTES.map(([id, e, n, p], i) => E(i + 1) + ' ' + e + ' ' + n + ' · ' + R(p * 2) + '\n┃      tem ' + (f.celeiro[id] || 0) + ' · hoje ' + (c[id] || 0) + '/' + LIMITE), E(5) + ' 👩‍🍳 Cozinhar', voltar]);
  }
  if (nome === 'feira') {
    const trab = f.feiraTrab > agora ? '⏳ ' + tempo(f.feiraTrab - agora) : 'ganhe R$ 800';
    if (!feiraAberta()) return caixa('𝐅𝐄𝐈𝐑𝐀', [saldo, '🔒 Fechada · abre em ' + tempo(viraFeira()), '', E(4) + ' 💼 Trabalhar · ' + trab, voltar]);
    return caixa('𝐅𝐄𝐈𝐑𝐀', [saldo, '🎉 *Feira aberta!* Fecha em ' + tempo(viraFeira()), '', E(1) + ' 🌾 20 rações · R$ 420', E(2) + ' 🧪 Adubo (metade do tempo) · R$ 1.000', E(3) + ' 🐔 Galinha · R$ 1.400', E(4) + ' 💼 Trabalhar · ' + trab, voltar]);
  }
  if (nome === 'comida') {
    const n = fome(u);
    return caixa('𝐂𝐎𝐌𝐈𝐃𝐀', [saldo, '🍽️ ' + '▰'.repeat(Math.round(n / 10)) + '▱'.repeat(10 - Math.round(n / 10)) + ' ' + n + '%', '🧺 Despensa: *' + u.comida.despensa + '* refeições', n ? '' : '🥴 Com fome: energia máxima 50', '', ...DELIVERY.map(([t, p, g], i) => E(i + 1) + ' ' + t + ' · ' + R(p) + ' (+' + g + '%)'), E(4) + ' 🛒 Compras (5 refeições) · R$ 200', E(5) + ' 🏠 Comer em casa (+50%)', E(6) + ' 🍰 Comer um prato seu (+80%)', voltar]);
  }
  const linhas = itens().filter(([id]) => f.celeiro[id]).map(([id, e, n]) => e + ' ' + n + ' ×' + f.celeiro[id]);
  return caixa('𝐂𝐄𝐋𝐄𝐈𝐑𝐎', [saldo, '🏚️ Tamanho *' + SILOS[f.silo || 0][0] + '*', '🌾 Ração: *' + f.racao + '/' + cap(f) + '*', '', ...(linhas.length ? linhas : ['📭 Sem produtos.']), '💰 Vale *' + R(valorCeleiro(f)) + '*', '', E(1) + ' 💰 Vender tudo', E(2) + ' 🔨 ' + (SILOS[(f.silo || 0) + 1] ? SILOS[(f.silo || 0) + 1][0] + ' (' + SILOS[(f.silo || 0) + 1][1] + ') · ' + R(SILOS[(f.silo || 0) + 1][2]) : 'Tamanho máximo'), voltar]);
}

// Devolve [proximaTela, aviso]
function agir(nome, n, u) {
  const f = dados(u), b = BICHOS[n - 1];
  if (nome === 'sede') {
    const t = ['plantacao', 'animais', 'mercado', 'casa', 'celeiro', 'moinho', 'veterinario', 'missoes', 'leilao'][n - 1];
    return t ? [t] : null;
  }
  if (n === 0) return [{ sementes: 'plantacao', cercados: 'mercado', loja: 'mercado', aquecedores: 'mercado', imoveis: 'casa' }[nome] || 'sede'];
  if (nome === 'plantacao') {
    if (n === 1) return ['sementes'];
    if (n === 2) return [nome, colher(u)];
    if (n === 3) { f.capinado = Date.now(); return [nome, '✂️ Mato cortado!']; }
  }
  if (nome === 'sementes' && PLANTAS[n - 1]) return ['plantacao', plantar(u, PLANTAS[n - 1])];
  if (nome === 'animais') {
    if (n === 1) return [nome, alimentar(f)];
    if (n === 2) return [nome, coletar(f)];
    if (n === 3) return ['mercado'];
  }
  if (nome === 'mercado') {
    if (n === 2 && f.racao + 20 > cap(f)) return [nome, '📦 Ração no limite. Amplie o *!celeiro*.'];
    if (n === 2) return [nome, pagar(u, 600, () => { f.racao += 20; }, '✅ +20 rações')];
    const t = ['sementes', null, 'cercados', 'loja', 'aquecedores'][n - 1];
    return t ? [t] : null;
  }
  if (nome === 'cercados' && b) return [nome, f.cercados[b.id] ? '✅ Você já tem.' : pagar(u, b.precoCerca, () => { f.cercados[b.id] = 1; }, '✅ *' + b.cercado + '* construído!')];
  if (nome === 'loja' && b) {
    if (!f.cercados[b.id]) return [nome, '🔒 Construa o *' + b.cercado + '* primeiro.'];
    if (f.bichos.filter(x => x.id === b.id).length >= LOTACAO) return [nome, '🚧 ' + b.cercado + ' lotado.'];
    return [nome, pagar(u, b.preco, () => { f.bichos.push({ id: b.id, desde: Date.now() }); }, '✅ ' + b.emoji + ' *' + b.nome + '* é sua família agora!')];
  }
  if (nome === 'aquecedores' && b) return [nome, f.aquecedor[b.id] ? '✅ Já está aquecido.' : pagar(u, AQUECEDOR, () => { f.aquecedor[b.id] = Date.now(); }, '🔥 Aquecedor instalado!')];
  if (nome === 'casa') {
    if (n === 1) { const c = CASAS[f.casa + 1]; return [nome, c ? pagar(u, c[1], () => { f.casa++; }, '🔨 Agora você mora em: *' + c[0] + '*') : '🏠 Já é a melhor.']; }
    if (n === 2) { const t = TERRENOS[f.terreno]; return [nome, t ? pagar(u, t, () => { f.terreno++; }, '🟫 +3 canteiros!') : '🟫 Terreno no máximo.']; }
    if (n === 3) return ['imoveis'];
  }
  if (nome === 'imoveis') {
    if (n === 4) {
      const v = aluguel(f);
      if (!v) return [nome, '📭 Nada a receber.'];
      u.reais += v;
      for (const id of Object.keys(f.imoveis)) f.imoveis[id] = Date.now();
      return [nome, '💰 Recebeu *' + R(v) + '* de aluguel'];
    }
    const m = IMOVEIS[n - 1];
    if (m) {
      if (f.imoveis[m.id]) return [nome, '✅ Você já tem.'];
      return [nome, pagar(u, m.preco, () => { f.imoveis[m.id] = Date.now(); }, '✅ ' + m.emoji + ' *' + m.nome + '* comprado!')];
    }
  }
  if (nome === 'moinho') {
    if (n === 1) return [nome, moer(f, 'milho', 10)];
    if (n === 2) return [nome, moer(f, 'trigo', 6)];
    if (n === 3) {
      const q = Math.floor((f.celeiro.trigo || 0) / 3);
      if (!q) return [nome, '📭 Precisa de 3 trigos.'];
      f.celeiro.trigo -= q * 3; f.celeiro.farinha = (f.celeiro.farinha || 0) + q;
      return [nome, '🍞 Fez *' + q + '* farinha(s). Venda no *!celeiro*'];
    }
    if (n === 4) return ['sementes'];
  }
  if (nome === 'veterinario') {
    if (n === 1) {
      const mal = f.bichos.filter(b => b.doente);
      if (!mal.length) return [nome, '💚 Ninguém doente.'];
      return [nome, pagar(u, mal.reduce((s, b) => s + cura(b), 0), () => { mal.forEach(b => delete b.doente); }, '💊 Todos curados!')];
    }
    if (n === 2) return [nome, f.vacina > Date.now() ? '✅ Já vacinados.' : pagar(u, VACINA, () => { f.vacina = Date.now() + 3 * DIA; }, '💉 Animais vacinados!')];
    if (n === 3) {
      if (!u.pet) return [nome, '🐾 Você não tem pet.'];
      if (!u.pet.perda) return [nome, '💚 Seu pet está ótimo.'];
      return [nome, pagar(u, 1000, () => { u.pet.perda--; }, '🩺 Seu pet recuperou 1 ano de vida!')];
    }
  }
  if (nome === 'missoes') {
    const m = doDia()[n - 1], h = hoje(f);
    if (!m) return null;
    const [k, meta, , premio] = m;
    if (h.pegas.includes(k)) return [nome, '✅ Já recebeu.'];
    if ((h[k] || 0) < meta) return [nome, '⏳ Ainda não completou.'];
    h.pegas.push(k); u.reais = (u.reais || 0) + premio;
    return [nome, '🎁 Recebeu *' + R(premio) + '*'];
  }
  if (nome === 'leilao') {
    if (n > 3) return null;
    if (f.leilaoCd > Date.now() || !f.leilao) return [nome];
    if (n === 3) { f.leilao = null; f.leilaoCd = Date.now() + HORA; return [nome, '🏳️ Você saiu do leilão.']; }
    return [nome, lancar(u, f, n === 1 ? 0.1 : 0.3)];
  }
  if (nome === 'apiario') {
    f.colmeias = f.colmeias || [];
    const novo = () => Date.now() + 4 * HORA * estacao(Date.now()).cresce;
    if (n === 1) return [nome, f.colmeias.length >= MAX_COLMEIAS ? '🐝 Apiário cheio.' : pagar(u, COLMEIA, () => { f.colmeias.push(novo()); }, '🐝 Colmeia instalada!')];
    if (n === 2) {
      let q = 0;
      f.colmeias = f.colmeias.map(t => t <= Date.now() ? (q++, novo()) : t);
      if (!q) return [nome, '⏳ O mel ainda não está pronto.'];
      f.celeiro.mel = (f.celeiro.mel || 0) + q;
      return [nome, '🍯 Colheu *' + q + '* mel. Venda no *!celeiro*'];
    }
  }
  if (nome === 'lago') {
    if (!f.lago) return n === 1 ? [nome, pagar(u, LAGO, () => { f.lago = 1; }, '🌊 Lago pronto!')] : null;
    f.peixes = f.peixes || [];
    const p = PEIXES[n - 1];
    if (p) return [nome, f.peixes.length >= MAX_PEIXES ? '🌊 Lago cheio.' : pagar(u, p.preco, () => { f.peixes.push({ id: n - 1, pronto: Date.now() + p.horas * HORA }); }, p.emoji + ' ' + p.nome + ' no lago!')];
    if (n === 4 || n === 5) {
      const sai = x => x.pronto <= Date.now() && (n === 5) === (x.id === 2);
      const v = f.peixes.filter(sai).reduce((s, x) => s + PEIXES[x.id].venda, 0);
      if (!v) return [nome, '⏳ Nenhum peixe adulto pra vender.'];
      f.peixes = f.peixes.filter(x => !sai(x)); u.reais = (u.reais || 0) + v; conta(f, 'vendeu', v);
      return [nome, '💰 Vendeu por *' + R(v) + '*'];
    }
  }
  if (nome === 'cao' && n === 1) {
    if (!f.cao) return [nome, pagar(u, CACHORRO, () => { f.cao = Date.now(); }, '🐕 Seu cachorro chegou!')];
    if (f.racao < 2) return [nome, '🌾 Faltam rações. Use o *!moinho*'];
    f.racao -= 2; f.cao = Date.now();
    return [nome, '🦴 Alimentado! Vigia por 2 dias.'];
  }
  if (nome === 'cozinhar') {
    if (n === 6) return ['ingredientes'];
    const r = RECEITAS[n - 1];
    if (!r) return null;
    if (chef(f) < r.nivel) return [nome, '🔒 Precisa de nível ' + r.nivel];
    if (Object.entries(r.usa).some(([k, q]) => (f.celeiro[k] || 0) < q)) return [nome, '📭 Faltam ingredientes.'];
    for (const [k, q] of Object.entries(r.usa)) f.celeiro[k] -= q;
    f.celeiro[r.id] = (f.celeiro[r.id] || 0) + 1; f.cozinhou = (f.cozinhou || 0) + 1;
    return [nome, r.emoji + ' *' + r.nome + '* pronto!'];
  }
  if (nome === 'ingredientes') {
    if (n === 5) return ['cozinhar'];
    const ing = INGREDIENTES[n - 1];
    if (!ing) return null;
    const [id, e, nm, p] = ing, c = compras(f);
    if ((c[id] || 0) + 2 > LIMITE) return [nome, '🚫 Limite de hoje: ' + nm];
    return [nome, pagar(u, p * 2, () => { c[id] = (c[id] || 0) + 2; f.celeiro[id] = (f.celeiro[id] || 0) + 2; }, '✅ ' + e + ' +2 ' + nm)];
  }
  if (nome === 'feira') {
    if (n === 4) {
      if (f.feiraTrab > Date.now()) return [nome, '⏳ Descanse um pouco.'];
      f.feiraTrab = Date.now() + MEIA; u.reais = (u.reais || 0) + 800;
      return [nome, '💼 Trabalhou na feira: *+R$ 800*'];
    }
    if (n > 3) return null;
    if (!feiraAberta()) return [nome, '🔒 A feira está fechada.'];
    if (n === 1) return [nome, f.racao + 20 > cap(f) ? '📦 Ração no limite.' : pagar(u, 420, () => { f.racao += 20; }, '✅ +20 rações')];
    if (n === 2) {
      if (f.adubo === diaBR()) return [nome, '🧪 Só um adubo por dia.'];
      if (!f.canteiros.some(c => c.pronto > Date.now())) return [nome, '🌱 Nada crescendo.'];
      return [nome, pagar(u, 1000, () => { f.adubo = diaBR(); for (const c of f.canteiros) if (c.pronto > Date.now()) c.pronto = Date.now() + (c.pronto - Date.now()) / 2; }, '🧪 Plantas adubadas!')];
    }
    if (!f.cercados.galinha) return [nome, '🔒 Construa o Galinheiro primeiro.'];
    if (f.bichos.filter(x => x.id === 'galinha').length >= LOTACAO) return [nome, '🚧 Galinheiro lotado.'];
    return [nome, pagar(u, 1400, () => { f.bichos.push({ id: 'galinha', desde: Date.now() }); }, '🐔 Galinha comprada!')];
  }
  if (nome === 'comida') {
    if (n > 6) return null;
    fome(u);
    const d = DELIVERY[n - 1];
    if (d) return [nome, fome(u) >= 95 ? '😋 Você está cheio.' : pagar(u, d[1], () => comer(u, d[2]), d[0] + ' chegou!')];
    if (n === 4) return [nome, pagar(u, 200, () => { u.comida.despensa += 5; }, '🛒 Despensa cheia: +5 refeições')];
    if (fome(u) >= 95) return [nome, '😋 Você está cheio.'];
    if (n === 5) {
      if (!u.comida.despensa) return [nome, '📭 Despensa vazia.'];
      u.comida.despensa--; comer(u, 50);
      return [nome, '🏠 Comeu em casa!'];
    }
    const r = RECEITAS.find(x => f.celeiro[x.id]);
    if (!r) return [nome, '📭 Faça um prato no *!cozinhar*'];
    f.celeiro[r.id]--; comer(u, 80);
    return [nome, r.emoji + ' Que delícia!'];
  }
  if (nome === 'celeiro' && n === 2) {
    const s = SILOS[(f.silo || 0) + 1];
    return [nome, s ? pagar(u, s[2], () => { f.silo = (f.silo || 0) + 1; }, '🔨 Celeiro *' + s[0] + '* pronto!') : '📦 Já é o maior.'];
  }
  if (nome === 'celeiro' && n === 1) {
    const v = valorCeleiro(f);
    if (!v) return [nome, '📭 Nada pra vender.'];
    u.reais = (u.reais || 0) + v; f.celeiro = {}; conta(f, 'vendeu', v);
    return [nome, '💰 Vendeu tudo por *' + R(v) + '*'];
  }
  return null;
}

async function enviar(G, nome, u, aviso) {
  const mortos = frio(dados(u));
  G.salvarShizuki(G.sender, u);
  const l = tela(nome, u);
  G.salvarShizuki(G.sender, u);
  if (mortos.length) l.splice(3, 0, '\n🥶💀 *Morreram de frio:* ' + mortos.map(id => BICHOS.find(b => b.id === id).emoji).join(' ') + '\n');
  if (aviso) l.splice(3, 0, '\n' + aviso + '\n');
  const env = await G.sock.sendMessage(G.from, { text: l.join('\n') }, { quoted: G.msg });
  for (const [k, s] of estados) if (s.exp < Date.now()) estados.delete(k);
  estados.set(env.key.id, { nome, dono: key(G.sender), exp: Date.now() + 180000 });
}

export async function tratarRural(sock, msg, from, sender, text, stanzaId, deps) {
  const st = stanzaId && estados.get(stanzaId);
  if (!st || st.dono !== key(sender) || st.exp < Date.now()) return false;
  const t = String(text || '').trim();
  if (!/^[0-9]$/.test(t)) return false;
  const G = { ...deps, sock, msg, from, sender };
  const u = G.shizukiUser(sender);
  const mortos = frio(dados(u));
  const res = agir(st.nome, Number(t), u);
  if (!res) return false;
  estados.delete(stanzaId);
  const aviso = mortos.length ? '🥶💀 *Morreram de frio:* ' + mortos.map(id => BICHOS.find(b => b.id === id).emoji).join(' ') + (res[1] ? '\n' + res[1] : '') : res[1];
  await enviar(G, res[0], u, aviso);
  return true;
}

export async function ruralTela(G, nome) {
  const u = G.shizukiUser(G.sender);
  return enviar(G, nome, u, raposa(dados(u)));
}

export async function ruralCmd(G) {
  const a = G.args || [], u = G.shizukiUser(G.sender);
  if (String(a[0] || '').toLowerCase() === 'nome') {
    const nome = a.slice(1).join(' ').replace(/[*_~`\n]/g, '').trim().slice(0, 30);
    if (!nome) return enviar(G, 'sede', u, '✏️ Use: *!fazenda nome Sítio Feliz*');
    dados(u).nome = nome;
    return enviar(G, 'sede', u, '✅ Sua fazenda agora se chama *' + nome + '*');
  }
  return enviar(G, 'sede', u, raposa(dados(u)));
}
