const estado = new Map();
export const MINIMO = 70;

const PASTAS = {
  pedirnamoro: 'membros', terminar: 'membros', casar: 'jogos', divorciar: 'membros',
  meusfilhos: 'membros', pensao: 'membros', minhadupla: 'membros', arvoregeneologica: 'membros',
  carinho: 'membros', encontro: 'membros', presente: 'membros'
};
const NOMES = {
  terminar: '💔 Terminar', casar: '💍 Casar', meusfilhos: '👶 Meus filhos', pensao: '💰 Pensão',
  minhadupla: '👫 Minha dupla', arvoregeneologica: '🌳 Árvore', carinho: '🤗 Carinho',
  encontro: '🌹 Encontro', presente: '🎁 Presente'
};
const SUG = {
  pedirnamoro: ['carinho', 'minhadupla', 'arvoregeneologica'],
  terminar: ['minhadupla', 'arvoregeneologica', 'meusfilhos'],
  casar: ['carinho', 'encontro', 'presente'],
  divorciar: ['arvoregeneologica', 'meusfilhos', 'minhadupla'],
  criarfamilia: ['arvoregeneologica', 'meusfilhos', 'minhadupla'],
  adotar: ['meusfilhos', 'arvoregeneologica', 'pensao'],
  meusfilhos: ['arvoregeneologica', 'pensao', 'minhadupla'],
  mudarnome: ['minhadupla', 'arvoregeneologica', 'meusfilhos'],
  pensao: ['meusfilhos', 'arvoregeneologica', 'minhadupla'],
  minhadupla: ['carinho', 'encontro', 'casar'],
  arvoregeneologica: ['meusfilhos', 'minhadupla', 'carinho'],
  carinho: ['encontro', 'presente', 'casar'],
  encontro: ['carinho', 'presente', 'casar'],
  presente: ['carinho', 'encontro', 'casar']
};
const NUM = ['1️⃣', '2️⃣', '3️⃣'];

export function parceiroDe(u) { return u.casado || u.namorando || null; }
export function valorAfeto(u) { return u.afetoCom === parceiroDe(u) ? (u.afeto || 0) : 0; }
export function barra(n) {
  const c = Math.floor(n / 10);
  return '█'.repeat(c) + '░'.repeat(10 - c) + ' ' + n + '/100';
}

export function comSugestoes(x, nome) {
  const base = Object.assign({}, x.utils, x);
  const real = base.sock;
  const sock = Object.create(real);
  let feito = false;
  sock.sendMessage = async (jid, conteudo, opts) => {
    const txt = conteudo && conteudo.text;
    if (feito || !txt || txt.includes('Responda *SIM*')) return real.sendMessage(jid, conteudo, opts);
    feito = true;
    let extra = '';
    if (nome === 'minhadupla') {
      const u = base.shizukiUser(base.sender);
      if (parceiroDe(u)) extra += '\n\n💗 Afeto: ' + barra(valorAfeto(u));
    }
    extra += '\n\n╭─〔 💡 Sugestões 〕\n';
    SUG[nome].forEach((c, i) => { extra += '│ ' + NUM[i] + ' ' + NOMES[c] + '\n'; });
    extra += '╰ Marque e responda o número';
    const env = await real.sendMessage(jid, Object.assign({}, conteudo, { text: txt + extra }), opts);
    estado.set(env.key.id, { x: x, dono: base.sender, chat: jid, ops: SUG[nome] });
    if (estado.size > 500) estado.delete(estado.keys().next().value);
    return env;
  };
  return Object.assign({}, x, { sock: sock });
}

export async function tratarRelacao(sock, msg, from, sender, text, stanzaId) {
  const e = stanzaId && estado.get(stanzaId);
  if (!e || e.dono !== sender || e.chat !== from) return false;
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  const cmd = e.ops[Number(t) - 1];
  const mod = await import('../comandos/' + PASTAS[cmd] + '/' + cmd + '.js');
  await mod.default.executar(Object.assign({}, e.x, { sock: sock, msg: msg, from: from, sender: sender, args: [] }));
  return true;
}

const ACOES = {
  carinho: { pontos: 5, custo: 0, espera: 1, frase: '🤗 Você fez um carinho em' },
  encontro: { pontos: 12, custo: 50, espera: 6, frase: '🌹 Você teve um encontro com' },
  presente: { pontos: 20, custo: 200, espera: 24, frase: '🎁 Você deu um presente para' }
};

export async function afeto(x, tipo) {
  const c = comSugestoes(x, tipo);
  const { shizukiUser, salvarShizuki, sender, sock, from, msg } = Object.assign({}, c.utils, c);
  const a = ACOES[tipo];
  const u = shizukiUser(sender);
  const par = parceiroDe(u);
  const dizer = (t, m) => sock.sendMessage(from, { text: '╭━━━〔 💗 𝐀𝐅𝐄𝐓𝐎 〕━━━╮\n┃\n' + t + '\n┃\n╰━━━━━━━━━━━━━━━━━━╯', mentions: m || [] }, { quoted: msg });
  if (!par) return dizer('┃ ❌ Você não está namorando!\n┃ 💡 Use !pedirnamoro @pessoa');
  const chaveEspera = 'cd_' + tipo;
  const falta = (u[chaveEspera] || 0) + a.espera * 3600000 - Date.now();
  if (falta > 0) {
    const min = Math.ceil(falta / 60000);
    return dizer('┃ ⏳ Espere ' + Math.floor(min / 60) + 'h ' + (min % 60) + 'min');
  }
  if ((u.reais || 0) < a.custo) return dizer('┃ 💸 Você precisa de R$ ' + a.custo);
  const p = shizukiUser(par);
  const novo = Math.min(100, valorAfeto(u) + a.pontos);
  u.reais -= a.custo;
  u[chaveEspera] = Date.now();
  u.afeto = novo; u.afetoCom = par;
  p.afeto = novo; p.afetoCom = sender;
  salvarShizuki(sender, u);
  salvarShizuki(par, p);
  return dizer('┃ ' + a.frase + '\n┃ 💜 @' + par.split('@')[0] + '\n┃\n┃ ' + barra(novo) + (a.custo ? '\n┃ 💰 -R$ ' + a.custo : ''), [par]);
}
