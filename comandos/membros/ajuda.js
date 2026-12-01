import fs from 'fs';

const CATS = {
  membros: ['👤', 'MEMBROS'],
  admin: ['👮', 'ADMINISTRAÇÃO'],
  jogos: ['🎮', 'JOGOS'],
  pokemon: ['🐾', 'POKÉMON'],
  gifs: ['🎞️', 'AÇÕES E GIFS'],
  vip: ['⭐', 'VIP'],
  dono: ['👑', 'DONO']
};
const ORDEM = ['membros', 'admin', 'jogos', 'pokemon', 'gifs', 'vip', 'dono'];
let _cache = null, _cacheEm = 0;
const _cd = new Map();
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function ler() {
  if (_cache && Date.now() - _cacheEm < 60000) return _cache;
  const raiz = './comandos';
  const mapa = new Map();
  let pastas = [];
  try { pastas = fs.readdirSync(raiz).filter(p => fs.statSync(raiz + '/' + p).isDirectory()).sort(); } catch (_) {}
  for (const p of pastas) {
    let arqs = [];
    try { arqs = fs.readdirSync(raiz + '/' + p).filter(f => f.endsWith('.js')).sort(); } catch (_) {}
    for (const f of arqs) {
      let src = '';
      try { src = fs.readFileSync(raiz + '/' + p + '/' + f, 'utf8'); } catch (_) { continue; }
      const m = src.match(/nomes\s*[:=]\s*\[([^\]]*)\]/);
      if (!m) continue;
      const nomes = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map(x => x[1].toLowerCase());
      if (nomes.length) mapa.set(nomes[0], p);
    }
  }
  const porPasta = {};
  for (const [n, p] of mapa) (porPasta[p] = porPasta[p] || []).push(n);
  for (const p of Object.keys(porPasta)) porPasta[p].sort();
  _cache = porPasta; _cacheEm = Date.now();
  return porPasta;
}

function rotulo(p) {
  const c = CATS[p];
  return c ? c : ['📂', String(p).toUpperCase()];
}

function montar(p, nomes, pf) {
  const [emoji, nome] = rotulo(p);
  const linhas = [];
  for (let i = 0; i < nomes.length; i += 3) linhas.push('┃ ' + nomes.slice(i, i + 3).map(n => pf + n).join('   '));
  const partes = [];
  let atual = [];
  let tam = 0;
  for (const l of linhas) {
    if (tam + l.length > 3000 && atual.length) { partes.push(atual); atual = []; tam = 0; }
    atual.push(l); tam += l.length + 1;
  }
  if (atual.length) partes.push(atual);
  return partes.map((ls, i) =>
    '╭━━〔 ' + emoji + ' *' + nome + '*' + (partes.length > 1 ? ' (' + (i + 1) + '/' + partes.length + ')' : '') + ' 〕━━╮\n' +
    ls.join('\n') + '\n╰━━━━━━━━━━━━━━━━━━╯'
  );
}

async function executar(ctx) {
  const { sock, from, msg, args, sender } = ctx;
  let pf = '!';
  try { pf = (ctx.utils && ctx.utils.getPrefixo ? ctx.utils.getPrefixo(from) : (ctx.config && ctx.config.prefixo)) || '!'; } catch (_) {}
  const enviar = (t, citar) => sock.sendMessage(from, { text: t }, citar ? { quoted: msg } : {});
  const esperar = ms => new Promise(r => setTimeout(r, ms));

  if (!ctx.isDono) {
    const k = from + '|' + (sender || '');
    if (Date.now() - (_cd.get(k) || 0) < 20000) return enviar('⏳ Calma! Espera uns segundos pra usar o ' + pf + 'ajuda de novo.', true);
    _cd.set(k, Date.now());
  }

  const porPasta = ler();
  const chaves = [...ORDEM.filter(p => porPasta[p]), ...Object.keys(porPasta).filter(p => !ORDEM.includes(p)).sort()]
    .filter(p => (p !== 'dono' || ctx.isDono) && porPasta[p] && porPasta[p].length);
  const total = chaves.reduce((s, p) => s + porPasta[p].length, 0);

  const q = norm((args || [])[0]);
  let alvos = chaves;
  if (q) {
    alvos = chaves.filter(p => norm(p) === q || norm(rotulo(p)[1]).includes(q));
    if (!alvos.length) {
      return enviar('❓ Não achei essa categoria.\n\nCategorias: ' + chaves.map(p => pf + 'ajuda ' + p).join(' | '), true);
    }
  }

  if (!q) {
    await enviar(
      '╭━━〔 📖 *AJUDA SHIZUKI* 〕━━╮\n' +
      '┃ Total: *' + total + '* comandos\n' +
      '┃\n' +
      chaves.map(p => '┃ ' + rotulo(p)[0] + ' ' + pf + 'ajuda ' + p + ' (' + porPasta[p].length + ')').join('\n') + '\n' +
      '┃\n' +
      '┃ 👆 Escolha uma categoria\n' +
      '┃ e mande o comando dela\n' +
      '╰━━━━━━━━━━━━━━━━━━╯', true);
  }
  for (const p of (q ? alvos : [])) {
    for (const parte of montar(p, porPasta[p], pf)) {
      await esperar(900);
      await enviar(parte, false);
    }
  }
}

export default { nomes: ['ajuda', 'help', 'comandos'], executar };
