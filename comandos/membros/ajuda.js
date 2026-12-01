import fs from 'fs';

const ROT = { adm: 'ADMINISTRAÇÃO', brincadeiras: 'BRINCADEIRAS', baixar: 'DOWNLOADS', shizuki: 'SHIZUKI CITY', pokemon: 'POKÉMON', vip: 'VIP', dono: 'DONO', outros: 'OUTROS' };
const EMO = { adm: '👮', brincadeiras: '🎲', baixar: '📥', shizuki: '🏙️', pokemon: '🐾', vip: '⭐', dono: '👑', outros: '📂' };
let _cache = null, _cacheEm = 0;
const _cd = new Map();
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const rotulo = k => ROT[k] || String(k).toUpperCase();
const emoji = k => EMO[k] || '📂';

function lerMenu(src) {
  const secoes = [];
  let atual = { titulo: '', cmds: [] };
  secoes.push(atual);
  for (const linha of src.split('\n')) {
    const h = linha.match(/^\s*'┃\s*([^'◗*]*)\*([^*'\\]+)\*/);
    if (h && !linha.includes('◗')) {
      atual = { titulo: (h[1].trim() + ' ' + h[2].trim()).trim(), cmds: [] };
      secoes.push(atual);
      continue;
    }
    const c = linha.match(/◗[^'\n]*'\s*\+\s*[A-Za-z_$][\w$.]*\s*\+\s*'([^'\\\s]+)/);
    if (c) {
      const n = c[1].toLowerCase();
      if (!n.endsWith('_off') && !atual.cmds.includes(n)) atual.cmds.push(n);
    }
  }
  return secoes.filter(s => s.cmds.length);
}

function ler() {
  if (_cache && Date.now() - _cacheEm < 60000) return _cache;
  const raiz = './comandos';
  const existentes = globalThis.__comandos || {};
  const menus = {};
  const nomesMenu = new Set(['menu', 'ajuda', 'help', 'comandos']);
  const donoSet = new Set();
  const vistos = new Set();
  let pastas = [];
  try { pastas = fs.readdirSync(raiz).filter(p => fs.statSync(raiz + '/' + p).isDirectory()).sort(); } catch (_) {}
  for (const p of pastas) {
    let arqs = [];
    try { arqs = fs.readdirSync(raiz + '/' + p).filter(f => f.endsWith('.js')).sort(); } catch (_) {}
    for (const f of arqs) {
      const base = f.replace(/\.js$/, '').toLowerCase();
      let src = '';
      try { src = fs.readFileSync(raiz + '/' + p + '/' + f, 'utf8'); } catch (_) { continue; }
      if (p === 'dono') {
        const m = src.match(/nomes\s*[:=]\s*\[([^\]]*)\]/);
        if (m) [...m[1].matchAll(/['"]([^'"]+)['"]/g)].forEach(x => donoSet.add(x[1].toLowerCase()));
        donoSet.add(base);
      }
      if (/^menu.+/.test(base)) {
        nomesMenu.add(base);
        const chave = base.replace(/^menu/, '');
        const secoes = lerMenu(src);
        if (secoes.length) menus[chave] = secoes;
      }
    }
  }
  for (const k of Object.keys(menus).sort()) {
    for (const s of menus[k]) {
      s.cmds = s.cmds.filter(n => !vistos.has(n));
      s.cmds.forEach(n => vistos.add(n));
    }
    menus[k] = menus[k].filter(s => s.cmds.length);
    if (!menus[k].length) delete menus[k];
  }
  const jaVisto = new Set();
  const outros = [], outrosDono = [];
  const unicos = new Map();
  for (const [k, v] of Object.entries(existentes)) {
    const arr = v && Array.isArray(v.nomes) ? v.nomes : null;
    const c = arr && arr[0] ? String(arr[0]).toLowerCase() : k;
    if (!unicos.has(v)) unicos.set(v, { canon: c, nomes: arr ? arr.map(x => String(x).toLowerCase()) : [k] });
  }
  for (const { canon, nomes } of unicos.values()) {
    if (canon.endsWith('_off') || nomesMenu.has(canon)) continue;
    if (nomes.some(n => vistos.has(n))) continue;
    if (jaVisto.has(canon)) continue;
    jaVisto.add(canon);
    (donoSet.has(canon) ? outrosDono : outros).push(canon);
  }
  _cache = { menus, outros: outros.sort(), outrosDono: outrosDono.sort() };
  _cacheEm = Date.now();
  return _cache;
}

const total = secoes => secoes.reduce((s, x) => s + x.cmds.length, 0);

function montar(chave, secoes, pf) {
  const linhas = [];
  for (const s of secoes) {
    if (s.titulo) { linhas.push('┃'); linhas.push('┃ *' + s.titulo + '*'); }
    for (let i = 0; i < s.cmds.length; i += 3) linhas.push('┃ ' + s.cmds.slice(i, i + 3).map(n => pf + n).join('   '));
  }
  const partes = [];
  let atual = [], tam = 0;
  for (const l of linhas) {
    if (tam + l.length > 3000 && atual.length) { partes.push(atual); atual = []; tam = 0; }
    atual.push(l); tam += l.length + 1;
  }
  if (atual.length) partes.push(atual);
  return partes.map((ls, i) =>
    '╭━━〔 ' + emoji(chave) + ' *' + rotulo(chave) + '*' + (partes.length > 1 ? ' (' + (i + 1) + '/' + partes.length + ')' : '') + ' 〕━━╮\n' +
    ls.join('\n') + '\n╰━━━━━━━━━━━━━━━━━━╯'
  );
}

async function executar(ctx) {
  const { sock, from, msg, args, sender } = ctx;
  let pf = '!';
  try { pf = (ctx.utils && ctx.utils.getPrefixo ? ctx.utils.getPrefixo(from) : (ctx.config && ctx.config.prefixo)) || '!'; } catch (_) {}
  const enviar = (t, citar) => sock.sendMessage(from, { text: t }, citar ? { quoted: msg } : {});

  if (!ctx.isDono) {
    const k = from + '|' + (sender || '');
    if (Date.now() - (_cd.get(k) || 0) < 20000) return enviar('⏳ Calma! Espera uns segundos pra usar o ' + pf + 'ajuda de novo.', true);
    _cd.set(k, Date.now());
  }

  const d = ler();
  const cats = [];
  for (const k of Object.keys(d.menus).sort()) {
    if (k === 'dono' && !ctx.isDono) continue;
    cats.push({ chave: k, secoes: d.menus[k] });
  }
  const outros = d.outros.concat(ctx.isDono ? d.outrosDono : []).sort();
  if (outros.length) cats.push({ chave: 'outros', secoes: [{ titulo: '', cmds: outros }] });
  const geral = cats.reduce((s, c) => s + total(c.secoes), 0);

  const q = norm((args || [])[0]).replace(/^menu/, '');
  if (!q) {
    return enviar(
      '╭━━〔 📖 *AJUDA SHIZUKI* 〕━━╮\n' +
      '┃ *' + geral + '* comandos\n' +
      '┃\n' +
      '┃ 👇 Escolha um menu:\n' +
      '┃\n' +
      cats.map(c => '┃ ' + emoji(c.chave) + ' ' + pf + 'ajuda ' + c.chave + ' (' + total(c.secoes) + ')').join('\n') + '\n' +
      '╰━━━━━━━━━━━━━━━━━━╯', true);
  }
  const alvo = cats.find(c => c.chave === q) || cats.find(c => norm(rotulo(c.chave)).includes(q) || c.chave.startsWith(q));
  if (!alvo) return enviar('❓ Não achei esse menu. Use ' + pf + 'ajuda pra ver a lista.', true);
  const partes = montar(alvo.chave, alvo.secoes, pf);
  for (let i = 0; i < partes.length; i++) {
    if (i) await new Promise(r => setTimeout(r, 900));
    await enviar(partes[i], i === 0);
  }
}

export default { nomes: ['ajuda', 'help', 'comandos'], executar };
