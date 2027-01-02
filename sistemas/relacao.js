import { comGift, esquecer } from './gift.js';

const estado = new Map();
export const MINIMO = 70;
const LINHA = '┈┈┈┈┈┈┈┈┈┈';
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣'];
const NOMES = {
  casar: '💍 Casar', carinho: '🤗 Carinho', encontro: '🌹 Encontro', presente: '🎁 Presente',
  minhadupla: '👫 Minha dupla', meusfilhos: '👶 Meus filhos', pensao: '💰 Pensão', arvoregeneologica: '🌳 Árvore'
};
Object.assign(NOMES, { bebe: '🍼 Ter um bebê', prenatal: '🩺 Pré-natal', parto: '👶 Parto' });
const SUG = {
  bebe: ['minhadupla', 'meusfilhos'],
  prenatal: ['parto', 'minhadupla'],
  parto: ['meusfilhos', 'arvoregeneologica', 'minhadupla'],
  pedirnamoro: ['minhadupla', 'arvoregeneologica', 'meusfilhos'],
  minhadupla: ['carinho', 'encontro', 'presente'],
  casar: ['carinho', 'encontro', 'presente'],
  carinho: ['encontro', 'presente', 'minhadupla'],
  encontro: ['carinho', 'presente', 'minhadupla'],
  presente: ['carinho', 'encontro', 'minhadupla'],
  terminar: ['arvoregeneologica', 'meusfilhos'],
  divorciar: ['arvoregeneologica', 'meusfilhos'],
  criarfamilia: ['arvoregeneologica', 'bebe', 'minhadupla'],
  adotar: ['meusfilhos', 'arvoregeneologica', 'pensao'],
  meusfilhos: ['arvoregeneologica', 'pensao', 'minhadupla'],
  pensao: ['meusfilhos', 'arvoregeneologica', 'minhadupla'],
  arvoregeneologica: ['meusfilhos', 'minhadupla', 'pensao'],
  mudarnome: ['minhadupla', 'arvoregeneologica']
};
const SOLO = ['carinho', 'encontro', 'presente', 'casar', 'minhadupla'];
const LOJA = [
  { nome: '🍫 Chocolate', custo: 30, pontos: 5 },
  { nome: '🌹 Flores', custo: 50, pontos: 9 },
  { nome: '💌 Carta', custo: 80, pontos: 15 },
  { nome: '🧸 Pelúcia', custo: 200, pontos: 30 },
  { nome: '👗 Roupa', custo: 350, pontos: 50 },
  { nome: '⌚ Relógio', custo: 500, pontos: 70 },
  { nome: '💎 Joia', custo: 800, pontos: 120 },
  { nome: '✈️ Viagem', custo: 2000, pontos: 300 }
];
const ACOES = {
  carinho: { pontos: 5, custo: 0, espera: 10, frase: 'Você fez carinho em' },
  encontro: { pontos: 12, custo: 50, espera: 10, frase: 'Você saiu com' },
  presente: { espera: 10, frase: 'Você presenteou' }
};

const TITULOS = ['🌱 Começo', '💞 Paixão', '🤝 Cumplicidade', '🔥 Amor forte', '✨ Almas gêmeas', '👑 Casal lendário'];
const nivel = xp => Math.floor(xp / 100) + 1;
const titulo = xp => TITULOS[Math.min(nivel(xp), TITULOS.length) - 1];
const FRASES = ['Sempre fortalecendo o laço 💞', 'Cada momento une vocês ainda mais 🌸', 'O amor de vocês só cresce 🌷',
  'Juntos, um passo de cada vez 🤝', 'Esse laço tá ficando inquebrável ✨', 'Que carinho lindo de ver 🥹'];
const frase = () => '_' + FRASES[Math.floor(Math.random() * FRASES.length)] + '_';
const tag = j => '@' + String(j).split('@')[0];
const reais = v => 'R$ ' + Number(v || 0).toLocaleString('pt-BR');
const card = (titulo, linhas) => '╭── ⋆ 🌸 ⋆ ──╮\n  *' + titulo + '*\n╰── ⋆ 🌸 ⋆ ──╯\n\n' + linhas.join('\n');
export function parceiroDe(u) { return u.casado || u.namorando || null; }
export function valorAfeto(u) { return u.afetoCom === parceiroDe(u) ? (u.afeto || 0) : 0; }
function barra(n) {
  const c = Math.floor((n % 100) / 10);
  return '🟥'.repeat(c) + '⬜'.repeat(10 - c);
}
function duracao(ms) {
  const m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  if (d) return d + (d === 1 ? ' dia, ' : ' dias, ') + h + 'h';
  if (h) return h + 'h ' + (m % 60) + 'min';
  return Math.max(m, 0) + 'min';
}
const faltaDe = (u, t) => (u['cd_' + t] || 0) + ACOES[t].espera * 60000 - Date.now();
function limpar(u) {
  u.namorando = null; u.afeto = 0; u.afetoCom = null;
  delete u.mimos; delete u.dataNamoro; delete u.ultimoPresente;
}
function opcoes(nome, u) {
  let l = SUG[nome] || [];
  if (!parceiroDe(u)) return l.filter(c => !SOLO.includes(c));
  if (u.casado && nome === 'minhadupla') return ['carinho', 'presente', u.gravidez ? 'prenatal' : 'bebe'];
  if (!u.casado && valorAfeto(u) >= MINIMO && ['minhadupla', 'carinho', 'encontro', 'presente'].includes(nome)) {
    l = ['casar'].concat(l.slice(1));
  }
  return l;
}

async function enviar(c, titulo, linhas, mentions, ops) {
  let txt = card(titulo, linhas);
  let lista = ops;
  if (ops === undefined) {
    lista = opcoes(c.nome, c.shizukiUser(c.sender));
    if (lista.length) {
      txt += '\n\n' + LINHA + '\n💡 Marque e responda:\n';
      txt += lista.map((o, i) => NUM[i] + ' ' + NOMES[o]).join('\n');
    }
  }
  const env = await c.sock.sendMessage(c.from, { text: txt, mentions: mentions || [] }, { quoted: c.msg });
  if (lista && lista.length) {
    estado.set(env.key.id, { x: c.x, dono: c.sender, chat: c.from, ops: lista });
    if (estado.size > 500) estado.delete(estado.keys().next().value);
  }
  return env;
}
const erro = (c, frase, mentions) => enviar(c, '⚠️ OPS', [frase], mentions);

async function pedir(c, mapa, dados, titulo, linhas) {
  const alvo = dados.para;
  const env = await enviar(c, titulo, linhas.concat(['', '✍️ Responda *SIM* ou *NÃO*', '    marcando esta mensagem', '⏰ 2 minutos']), [c.sender, alvo], false);
  const id = env.key.id;
  const pend = globalThis[mapa] || (globalThis[mapa] = new Map());
  dados.timer = setTimeout(async () => {
    if (!pend.has(id)) return;
    pend.delete(id);
    try { await c.sock.sendMessage(c.from, { text: card('⏰ PEDIDO EXPIRADO', [tag(alvo) + ' não respondeu.']), mentions: [alvo] }); } catch (e) {}
  }, 120000);
  pend.set(id, dados);
}

async function mimo(c, tipo, item) {
  const u = c.shizukiUser(c.sender);
  const par = parceiroDe(u);
  if (!par) return erro(c, 'Você não está namorando.\nUse *!pedirnamoro @pessoa*');
  const a = ACOES[tipo];
  const custo = item ? item.custo : a.custo;
  const pontos = item ? item.pontos : a.pontos;
  const falta = faltaDe(u, tipo);
  if (falta > 0) return erro(c, '⏳ Espere ' + duracao(falta));
  if ((u.reais || 0) < custo) return erro(c, '💸 Você precisa de ' + reais(custo));
  const p = c.shizukiUser(par);
  const antes = valorAfeto(u);
  const novo = antes + pontos;
  const mimos = Object.assign({ carinho: 0, encontro: 0, presente: 0 }, u.afetoCom === par ? u.mimos : null);
  mimos[tipo]++;
  u.reais -= custo;
  u['cd_' + tipo] = Date.now();
  u.afeto = novo; u.afetoCom = par; u.mimos = mimos;
  p.afeto = novo; p.afetoCom = c.sender; p.mimos = mimos;
  if (item) { u.ultimoPresente = item.nome; p.ultimoPresente = item.nome; }
  c.salvarShizuki(c.sender, u);
  c.salvarShizuki(par, p);
  const linhas = [a.frase, '💜 ' + tag(par)];
  if (item) linhas.push('', item.nome);
  linhas.push('', '💗 *Nível ' + nivel(novo) + '* • ' + titulo(novo), barra(novo), '✨ +' + pontos + ' XP  (total ' + novo + ')');
  if (nivel(novo) > nivel(antes)) linhas.push('', '🎉 *SUBIRAM PRO NÍVEL ' + nivel(novo) + '!*');
  if (custo) linhas.push('', '💰 -' + reais(custo));
  linhas.push('', frase());
  return enviar(c, NOMES[tipo].toUpperCase(), linhas, [par]);
}

async function exigirCasado(c) {
  const u = c.shizukiUser(c.sender);
  if (u.casado) return false;
  const par = parceiroDe(u);
  const af = valorAfeto(u);
  const linhas = ['Você ainda não é casado(a).', '', '💗 *Nível ' + nivel(af) + '* • ' + af + ' XP', barra(af)];
  if (!par) linhas.push('', '💘 Comece com *!pedirnamoro @pessoa*');
  else linhas.push(af >= MINIMO ? '💍 Já pode casar!' : '💍 Faltam ' + (MINIMO - af) + ' XP pra casar');
  await enviar(Object.assign({}, c, { nome: 'minhadupla' }), '🔒 SÓ PARA CASADOS', linhas, par ? [par] : []);
  return true;
}

const totalFilhos = u => (u.filhos || []).length + (u.bebes || []).length;
const icone = s => s === 'Menino' ? '👦' : '👧';
const linhasBebes = u => (u.bebes || []).map(b => icone(b.sexo) + ' ' + b.nome + ' • ' + new Date(b.nasc).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }));
const CONSULTA_MS = 5 * 60000;
const GESTACAO_MS = 30 * 60000;

const CMD = {
  async bebe(c) {
    if (await exigirCasado(c)) return;
    const u = c.shizukiUser(c.sender);
    const par = u.casado, p = c.shizukiUser(par);
    if (u.gravidez || p.gravidez) return erro(c, 'Já tem um bebê a caminho.\nUse *!prenatal*');
    if (totalFilhos(u) >= 5 || totalFilhos(p) >= 5) return erro(c, 'Limite de 5 filhos.');
    const falta = (u.cd_bebe || 0) + 10 * 60000 - Date.now();
    if (falta > 0) return erro(c, '⏳ Tentem de novo em ' + duracao(falta));
    const quem = String(c.args?.[0] || '').toLowerCase();
    if (quem !== 'eu' && quem !== 'par') {
      return enviar(c, '🍼 TER UM BEBÊ', ['Quem vai engravidar?', '', '1️⃣ Eu', '2️⃣ ' + tag(par), '', '💡 Marque e responda 1 ou 2'], [par], ['bebe:eu', 'bebe:par']);
    }
    const mae = quem === 'eu' ? c.sender : par;
    return pedir(c, '__pedidosCasar', { de: c.sender, para: par, tipo: 'bebe', mae: mae }, '💞 TENTAR UM BEBÊ',
      ['💜 De: ' + tag(c.sender), '💌 Para: ' + tag(par), '🤰 Quem engravida: ' + tag(mae)]);
  },
  async prenatal(c) {
    const u = c.shizukiUser(c.sender);
    const g = u.gravidez;
    if (!g) return erro(c, 'Não há bebê a caminho.\nUse *!bebe*');
    const outro = g.mae === c.sender ? g.outro : g.mae;
    const espera = g.ultima + CONSULTA_MS - Date.now();
    let aviso = '';
    if (g.consultas < 3 && espera <= 0) {
      const p = c.shizukiUser(outro);
      g.consultas++;
      g.ultima = Date.now();
      p.gravidez = g;
      c.salvarShizuki(c.sender, u); c.salvarShizuki(outro, p);
    } else if (g.consultas < 3) aviso = '⏳ Próxima consulta em ' + duracao(espera);
    const textos = ['Nenhuma consulta ainda.', '💓 Coração batendo forte!', '🖥️ Ultrassom feito!', '✅ Tudo pronto pro parto!'];
    const linhas = ['🏥 Consulta ' + g.consultas + '/3', '🤰 ' + tag(g.mae), '', textos[g.consultas]];
    if (g.consultas >= 2) linhas.push(icone(g.sexo) + ' Sexo: *' + g.sexo + '*');
    if (aviso) linhas.push('', aviso);
    const falta = g.inicio + GESTACAO_MS - Date.now();
    linhas.push('', falta > 0 ? '📅 Parto em ' + duracao(falta) : '👶 Já pode: *!parto Nome*');
    return enviar(c, '🩺 PRÉ-NATAL', linhas, [g.mae]);
  },
  async parto(c) {
    const u = c.shizukiUser(c.sender);
    const g = u.gravidez;
    if (!g) return erro(c, 'Não há bebê a caminho.');
    if (g.consultas < 3) return erro(c, 'Faltam consultas (' + g.consultas + '/3).\nUse *!prenatal*');
    const falta = g.inicio + GESTACAO_MS - Date.now();
    if (falta > 0) return erro(c, '⏳ Parto em ' + duracao(falta));
    const nome = (c.args || []).join(' ').replace(/[@*_~\n]/g, '').trim();
    if (!nome || nome.length > 30) return erro(c, 'Dê um nome (até 30 letras):\n*!parto Nome*');
    const outro = g.mae === c.sender ? g.outro : g.mae;
    const p = c.shizukiUser(outro);
    const bebe = { nome: nome, sexo: g.sexo, nasc: Date.now(), mae: g.mae, pai: g.outro };
    u.bebes = (u.bebes || []).concat(bebe);
    p.bebes = (p.bebes || []).concat(bebe);
    delete u.gravidez; delete p.gravidez;
    c.salvarShizuki(c.sender, u); c.salvarShizuki(outro, p);
    return enviar(c, '🎉 NASCEU!', [icone(bebe.sexo) + ' *' + nome + '*', '', '🤰 ' + tag(bebe.mae), '💜 ' + tag(bebe.pai), '', '🏥 Mãe e bebê passam bem.'], [bebe.mae, bebe.pai]);
  },
  async pedirnamoro(c) {
    const alvo = c.msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo) return erro(c, 'Marque alguém:\n*!pedirnamoro @pessoa*');
    if (alvo === c.sender) return erro(c, 'Não dá pra namorar consigo.');
    const eu = c.shizukiUser(c.sender), al = c.shizukiUser(alvo);
    if (eu.casado || al.casado) return erro(c, 'Alguém já é casado(a).');
    if (eu.namorando) return erro(c, 'Você já namora ' + tag(eu.namorando) + '.', [eu.namorando]);
    if (al.namorando) return erro(c, tag(alvo) + ' já está namorando.', [alvo]);
    return pedir(c, '__pedidosNamoro', { de: c.sender, para: alvo }, '💘 PEDIDO DE NAMORO',
      ['💜 De: ' + tag(c.sender), '💌 Para: ' + tag(alvo)]);
  },
  async casar(c) {
    if (!c.isGroup) return;
    const eu = c.shizukiUser(c.sender);
    const alvo = c.msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || eu.namorando;
    if (eu.casado) return erro(c, 'Você já é casado(a) com ' + tag(eu.casado) + '.', [eu.casado]);
    if (!alvo) return erro(c, 'Você precisa estar namorando.\nUse *!pedirnamoro @pessoa*');
    const al = c.shizukiUser(alvo);
    if (al.casado) return erro(c, tag(alvo) + ' já é casado(a).', [alvo]);
    if (eu.namorando !== alvo || al.namorando !== c.sender) return erro(c, 'Só dá pra casar com quem você namora.');
    const af = valorAfeto(eu);
    if (af < MINIMO) return erro(c, '💗 *Nível ' + nivel(af) + '* • ' + af + ' XP\n' + barra(af) + '\n💍 Faltam ' + (MINIMO - af) + ' XP pra casar');
    return pedir(c, '__pedidosCasar', { de: c.sender, para: alvo, tipo: 'casar' }, '💍 PEDIDO DE CASAMENTO',
      ['💜 De: ' + tag(c.sender), '💌 Para: ' + tag(alvo), '💗 ' + af + ' XP de laço']);
  },
  async terminar(c) {
    const u = c.shizukiUser(c.sender);
    if (u.casado) return erro(c, 'Você é casado(a).\nUse *!divorciar*');
    if (!u.namorando) return erro(c, 'Você não está namorando.');
    const ex = u.namorando, e = c.shizukiUser(ex);
    limpar(u); limpar(e);
    c.salvarShizuki(c.sender, u); c.salvarShizuki(ex, e);
    return enviar(c, '💔 FIM DE NAMORO', ['Você e ' + tag(ex) + ' terminaram.', '', '💗 O afeto zerou.'], [ex]);
  },
  async divorciar(c) {
    const u = c.shizukiUser(c.sender);
    if (!u.casado) return erro(c, 'Você não é casado(a).');
    const ex = u.casado, e = c.shizukiUser(ex);
    const metade = Math.floor(((u.reais || 0) + (e.reais || 0)) / 2);
    u.reais = metade; e.reais = metade;
    u.casado = null; e.casado = null;
    limpar(u); limpar(e);
    c.salvarShizuki(c.sender, u); c.salvarShizuki(ex, e);
    return enviar(c, '⚖️ DIVÓRCIO', ['💔 Ex: ' + tag(ex), '💰 Cada um ficou com:', '    ' + reais(metade)], [ex]);
  },
  async minhadupla(c) {
    const u = c.shizukiUser(c.sender);
    const par = parceiroDe(u);
    if (!par) return erro(c, 'Você ainda não tem dupla.\nUse *!pedirnamoro @pessoa*');
    const p = c.shizukiUser(par);
    const inicio = u.casado ? u.dataCasamento : u.dataNamoro;
    const af = valorAfeto(u);
    const linhas = ['💑 ' + tag(c.sender) + ' + ' + tag(par), u.casado ? '💍 Casados' : '💘 Namorando'];
    if (inicio) linhas.push('📅 Desde ' + new Date(inicio).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }), '⏳ ' + duracao(Date.now() - inicio));
    linhas.push('', '💗 *Nível ' + nivel(af) + '* • ' + af + ' XP', barra(af));
    if (!u.casado) linhas.push(af >= MINIMO ? '💍 Já podem casar!' : '💍 Faltam ' + (MINIMO - af) + ' XP pra casar');
    const m = (u.afetoCom === par && u.mimos) || {};
    linhas.push('', '📊 *HISTÓRICO*', '🤗 Carinhos: ' + (m.carinho || 0), '🌹 Encontros: ' + (m.encontro || 0), '🎁 Presentes: ' + (m.presente || 0));
    if (u.afetoCom === par && u.ultimoPresente) linhas.push('🛍️ Último: ' + u.ultimoPresente);
    linhas.push('', '⏰ *DISPONÍVEL*');
    for (const t of ['carinho', 'encontro', 'presente']) {
      const f = faltaDe(u, t);
      linhas.push(NOMES[t] + ': ' + (f > 0 ? 'em ' + duracao(f) : '✅'));
    }
    linhas.push('', '👨‍👩‍👧 Filhos: ' + totalFilhos(u), '💰 Saldo da dupla: ' + reais(p.reais));
    if (u.gravidez) linhas.push('', '🤰 Bebê a caminho! *!prenatal*');
    linhas.push('', titulo(af), frase());
    return enviar(c, '👫 MINHA DUPLA', linhas, [c.sender, par]);
  },
  async carinho(c) { return mimo(c, 'carinho'); },
  async encontro(c) { return mimo(c, 'encontro'); },
  async presente(c) {
    const item = LOJA[Number(c.args?.[0]) - 1];
    if (item) return mimo(c, 'presente', item);
    const u = c.shizukiUser(c.sender);
    if (!parceiroDe(u)) return erro(c, 'Você não está namorando.\nUse *!pedirnamoro @pessoa*');
    const linhas = [];
    LOJA.forEach((i, n) => linhas.push(NUM[n] + ' ' + i.nome, '     ' + reais(i.custo) + ' • +' + i.pontos + ' XP', ''));
    const f = faltaDe(u, 'presente');
    linhas.push(f > 0 ? '⏳ Próximo presente em ' + duracao(f) : '💡 Marque e responda de 1 a 8');
    return enviar(c, '🎁 PRESENTES', linhas, [], LOJA.map((i, n) => 'presente:' + (n + 1)));
  },
  async criarfamilia(c) {
    if (await exigirCasado(c)) return;
    const alvo = c.msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const sobrenome = (c.args || []).filter(a => !a.startsWith('@'))[0];
    if (!alvo || !sobrenome) return erro(c, 'Marque e diga o sobrenome:\n*!criarfamilia @pessoa Silva*');
    const eu = c.shizukiUser(c.sender), al = c.shizukiUser(alvo);
    if (eu.familia) return erro(c, 'Você já tem a família ' + eu.familia.sobrenome + '.');
    if (al.familia) return erro(c, tag(alvo) + ' já tem família.', [alvo]);
    const fam = { sobrenome: sobrenome, membros: [c.sender, alvo] };
    eu.familia = fam; al.familia = fam;
    c.salvarShizuki(c.sender, eu); c.salvarShizuki(alvo, al);
    return enviar(c, '👨‍👩‍👧 FAMÍLIA CRIADA', ['🏠 Família *' + sobrenome + '*', '', '💜 ' + tag(c.sender), '💜 ' + tag(alvo)], [c.sender, alvo]);
  },
  async adotar(c) {
    if (await exigirCasado(c)) return;
    if (!c.isGroup) return;
    const ctx = c.msg.message.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo) return erro(c, 'Marque a pessoa:\n*!adotar @pessoa*');
    if (alvo === c.sender) return erro(c, 'Você não pode se adotar.');
    const eu = c.shizukiUser(c.sender), al = c.shizukiUser(alvo);
    if (totalFilhos(eu) >= 5) return erro(c, 'Você já tem 5 filhos (máximo).');
    if (al.pai || al.mae) return erro(c, tag(alvo) + ' já tem família.', [alvo]);
    return pedir(c, '__pedidosCasar', { de: c.sender, para: alvo, tipo: 'adotar' }, '🍼 PEDIDO DE ADOÇÃO',
      ['💜 De: ' + tag(c.sender), '👶 Para: ' + tag(alvo)]);
  },
  async meusfilhos(c) {
    const u = c.shizukiUser(c.sender);
    const filhos = u.filhos || [];
    if (!totalFilhos(u)) return erro(c, 'Você não tem filhos ainda.');
    const linhas = ['Total: ' + totalFilhos(u) + '/5', ''].concat(filhos.map(f => '🫂 ' + tag(f) + ' (adotado)'), linhasBebes(u));
    return enviar(c, '👶 MEUS FILHOS', linhas, filhos);
  },
  async pensao(c) {
    const u = c.shizukiUser(c.sender);
    if (!u.casado) return erro(c, 'Só casados pagam pensão.');
    if (!totalFilhos(u)) return erro(c, 'Você não tem filhos.');
    const alvo = u.casado, p = c.shizukiUser(alvo);
    const valor = Math.floor(u.reais * 0.20);
    if (valor < 1) return erro(c, 'Saldo baixo demais pra pensão.\nUse *!trabalhar*');
    u.reais -= valor; p.reais += valor;
    c.salvarShizuki(c.sender, u); c.salvarShizuki(alvo, p);
    return enviar(c, '💰 PENSÃO PAGA', ['💜 De: ' + tag(c.sender), '💜 Para: ' + tag(alvo), '💰 ' + reais(valor) + ' (20%)'], [c.sender, alvo]);
  },
  async arvoregeneologica(c) {
    const u = c.shizukiUser(c.sender);
    const par = parceiroDe(u);
    const avo = u.pai ? c.shizukiUser(u.pai).pai : null;
    const filhos = u.filhos || [];
    const linhas = ['👑 ' + tag(c.sender), '', '👴 Avô: ' + (avo ? tag(avo) : '—'), '👨 Pai: ' + (u.pai ? tag(u.pai) : '—'),
      (u.casado ? '💍 Cônjuge: ' : '💘 Namoro: ') + (par ? tag(par) : '—'), '', '🌱 *FILHOS: ' + totalFilhos(u) + '*'];
    filhos.forEach(f => linhas.push('👶 ' + tag(f)));
    linhas.push(...linhasBebes(u));
    return enviar(c, '🌳 ÁRVORE', linhas, [c.sender, par, u.pai, avo, ...filhos].filter(Boolean));
  },
  async mudarnome(c) {
    if (!c.eVIP(c.sender) && !c.isDono) return erro(c, 'Apenas VIPs podem usar.');
    const novo = (c.args || []).join(' ').trim();
    if (!novo) return erro(c, 'Use: *!mudarnome novo nome*');
    if (novo.length > 50) return erro(c, 'Máximo de 50 caracteres.');
    const db = c.vipDB();
    db.vips = db.vips || {};
    db.vips[c.sender] = db.vips[c.sender] || { desde: Date.now(), expira: null };
    db.vips[c.sender].apelido = novo;
    c.salvarVipDB(db);
    return enviar(c, '✏️ NOME MUDADO', ['👑 『 ' + novo + ' 』'], [c.sender]);
  }
};

export async function rodar(x, nome) {
  const c = Object.assign({}, x.utils, x, { x: x, nome: nome });
  await CMD[nome](c);
}

export async function tratarRelacao(sock, msg, from, sender, text, stanzaId) {
  const e = stanzaId && estado.get(stanzaId);
  if (!e || e.dono !== sender || e.chat !== from) return false;
  const t = String(text || '').trim();
  if (!/^[1-9]$/.test(t)) return false;
  const op = e.ops[Number(t) - 1];
  if (!op) return false;
  const [cmd, arg] = op.split(':');
  esquecer(stanzaId);
  await rodar(Object.assign({}, e.x, { sock: comGift(sock, cmd), msg: msg, from: from, sender: sender, args: arg ? [arg] : [] }), cmd);
  return true;
}

export async function concluirPedido(sock, from, msg, pedido, isCasar, sim, db) {
  const de = pedido.de, para = pedido.para;
  const diz = (titulo, linhas) => sock.sendMessage(from, { text: card(titulo, linhas), mentions: [de, para] }, { quoted: msg });
  if (!sim) { await diz('💔 PEDIDO RECUSADO', [tag(para) + ' disse não para ' + tag(de) + '.']); return true; }
  const a = db.shizukiUser(de), b = db.shizukiUser(para);
  if (isCasar && pedido.tipo === 'bebe') {
    if (a.casado !== para || a.gravidez || b.gravidez) { await diz('⚠️ OPS', ['Não dá pra tentar agora.']); return true; }
    a.cd_bebe = b.cd_bebe = Date.now();
    const deu = Math.random() < 0.7;
    if (deu) a.gravidez = b.gravidez = { inicio: Date.now(), mae: pedido.mae, outro: pedido.mae === de ? para : de, sexo: Math.random() < 0.5 ? 'Menino' : 'Menina', consultas: 0, ultima: 0 };
    db.salvarShizuki(de, a); db.salvarShizuki(para, b);
    if (deu) await diz('🤰 POSITIVO!', [tag(pedido.mae) + ' está grávida!', '', '💡 Acompanhem em *!prenatal*']);
    else await diz('🧪 NEGATIVO', ['Não foi dessa vez.', '⏳ Tentem de novo em 10min.']);
    return true;
  }
  if (isCasar && pedido.tipo === 'adotar') {
    a.filhos = a.filhos || [];
    a.filhos.push(para);
    b.pai = de;
    db.salvarShizuki(de, a); db.salvarShizuki(para, b);
    await diz('🍼 ADOÇÃO FEITA', ['👨 ' + tag(de), '👶 ' + tag(para), '', '💡 Veja em *!meusfilhos*']);
    return true;
  }
  if (isCasar) {
    if (a.namorando !== para || b.namorando !== de) { await diz('⚠️ OPS', ['O namoro já terminou.']); return true; }
    a.casado = para; b.casado = de;
    a.dataCasamento = b.dataCasamento = Date.now();
    db.salvarShizuki(de, a); db.salvarShizuki(para, b);
    await diz('💒 CASAMENTO', ['💍 ' + tag(de), '💍 ' + tag(para), '', '🥂 Viva os noivos!', '💡 Veja em *!minhadupla*']);
    return true;
  }
  if (a.casado || b.casado || a.namorando || b.namorando) { await diz('⚠️ OPS', ['Alguém já está em um relacionamento.']); return true; }
  limpar(a); limpar(b);
  a.namorando = para; b.namorando = de;
  a.dataNamoro = b.dataNamoro = Date.now();
  db.salvarShizuki(de, a); db.salvarShizuki(para, b);
  await diz('💘 NOVO CASAL', ['💜 ' + tag(de), '💜 ' + tag(para), '', '💗 0 XP de laço', '💡 Comecem em *!minhadupla*']);
  return true;
}
