import fs from 'fs';
import { execFile } from 'child_process';

const CACHE = './emoji_cache';
const CDN = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/';
const __fm = {};

function ehEmoji(g) {
  const c = g.codePointAt(0);
  if (/^[0-9#*]\uFE0F?\u20E3$/u.test(g)) return true;
  if (c >= 0x1F1E6 && c <= 0x1F1FF) return true;
  return c > 0x2000 && /\p{Extended_Pictographic}/u.test(g);
}

function metricas(path) {
  if (__fm[path]) return __fm[path];
  const b = fs.readFileSync(path);
  const nt = b.readUInt16BE(4);
  const T = {};
  for (let i = 0; i < nt; i++) { const o = 12 + i * 16; T[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
  const upm = b.readUInt16BE(T.head + 18);
  const nh = b.readUInt16BE(T.hhea + 34);
  const cm = T.cmap;
  const n = b.readUInt16BE(cm + 2);
  let sub = -1;
  for (let i = 0; i < n; i++) {
    const o = cm + 4 + i * 8;
    const pl = b.readUInt16BE(o), en = b.readUInt16BE(o + 2), off = b.readUInt32BE(o + 4);
    if ((pl === 3 && en === 10) || (pl === 0 && en === 4)) { sub = cm + off; break; }
    if (sub < 0 && ((pl === 3 && en === 1) || pl === 0)) sub = cm + off;
  }
  if (sub < 0) throw new Error('cmap nao encontrado');
  const fmt = b.readUInt16BE(sub);
  const glifo = (c) => {
    if (fmt === 4) {
      const sc = b.readUInt16BE(sub + 6) / 2;
      const endO = sub + 14, startO = endO + sc * 2 + 2, deltaO = startO + sc * 2, rangeO = deltaO + sc * 2;
      for (let i = 0; i < sc; i++) {
        if (b.readUInt16BE(endO + i * 2) >= c) {
          const st = b.readUInt16BE(startO + i * 2);
          if (st > c) return 0;
          const ro = b.readUInt16BE(rangeO + i * 2);
          const dl = b.readUInt16BE(deltaO + i * 2);
          if (ro === 0) return (c + dl) & 0xFFFF;
          const g = b.readUInt16BE(rangeO + i * 2 + ro + (c - st) * 2);
          return g === 0 ? 0 : (g + dl) & 0xFFFF;
        }
      }
      return 0;
    }
    if (fmt === 12) {
      const ng = b.readUInt32BE(sub + 12);
      for (let i = 0; i < ng; i++) {
        const o = sub + 16 + i * 12;
        const s = b.readUInt32BE(o), e = b.readUInt32BE(o + 4);
        if (c >= s && c <= e) return b.readUInt32BE(o + 8) + (c - s);
      }
    }
    return 0;
  };
  const larg = (c) => b.readUInt16BE(T.hmtx + Math.min(glifo(c), nh - 1) * 4) / upm;
  return (__fm[path] = { larg });
}

function quebrar(gs, tam, M, W) {
  const w = (g) => (ehEmoji(g) ? tam : M.larg(g.codePointAt(0)) * tam);
  const sp = M.larg(32) * tam;
  const palavras = [];
  let at = [];
  for (const g of gs) {
    if (/^\s+$/.test(g)) { if (at.length) palavras.push(at); at = []; } else at.push(g);
  }
  if (at.length) palavras.push(at);
  const linhas = [];
  let L = [], lw = 0;
  for (const p of palavras) {
    const pw = p.reduce((a, g) => a + w(g), 0);
    if (L.length && lw + sp + pw > W) { linhas.push(L); L = []; lw = 0; }
    if (pw > W) {
      for (const g of p) {
        const gw = w(g);
        if (lw + gw > W && L.length) { linhas.push(L); L = []; lw = 0; }
        L.push(g); lw += gw;
      }
      continue;
    }
    if (L.length) { L.push(' '); lw += sp; }
    for (const g of p) L.push(g);
    lw += pw;
  }
  if (L.length) linhas.push(L);
  return { linhas, w, sp };
}

async function baixar(g) {
  const cps = [...g].map((ch) => ch.codePointAt(0).toString(16));
  const sem = cps.filter((c) => c !== 'fe0f').join('-');
  const com = cps.join('-');
  const nomes = [...new Set(cps.includes('200d') ? [com, sem] : [sem, com])];
  fs.mkdirSync(CACHE, { recursive: true });
  for (const n of nomes) {
    const f = `${CACHE}/${n}.png`;
    if (fs.existsSync(f)) return f;
    try {
      const r = await fetch(CDN + n + '.png', { signal: AbortSignal.timeout(8000) });
      if (r.ok) { fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); return f; }
    } catch (e) {}
  }
  return null;
}

export async function criarBratEmoji(texto, cor, fonte, CORES) {
  if (!fonte) throw new Error('Nenhuma fonte encontrada');
  const M = metricas(fonte);
  const gs = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(texto)].map((s) => s.segment);
  const W = 452;
  let tam = 160;
  let r = quebrar(gs, tam, M, W);
  while (tam > 24 && r.linhas.length * tam * 1.2 > 452) { tam -= 4; r = quebrar(gs, tam, M, W); }
  const c = (CORES && CORES[cor]) || { bg: 'white', fg: 'black' };
  const id = Date.now() + '_' + Math.floor(Math.random() * 1000);
  const tmps = [];
  const draws = [];
  const emojis = [];
  r.linhas.forEach((L, li) => {
    const y = Math.round(20 + li * tam * 1.2);
    let x = 30, buf = '', bx = 30;
    const flush = () => {
      if (!buf) return;
      const t = buf.trim();
      if (t) {
        const lead = (buf.length - buf.trimStart().length) * r.sp;
        const f = `./tmp_${id}_${tmps.length}.txt`;
        fs.writeFileSync(f, t);
        tmps.push(f);
        draws.push(`drawtext=fontfile=${fonte}:textfile=${f}:expansion=none:fontcolor=${c.fg}:fontsize=${tam}:x=${Math.round(bx + lead)}:y=${y}`);
      }
      buf = '';
    };
    for (const g of L) {
      if (ehEmoji(g)) {
        flush();
        emojis.push({ g, x: Math.round(x), y: y + Math.round(tam * 0.1) });
        x += tam;
        bx = x;
      } else {
        if (!buf) bx = x;
        buf += g;
        x += r.w(g);
      }
    }
    flush();
  });
  const arqImg = `./tmp_${id}.jpg`;
  try {
    const unicos = [...new Set(emojis.map((e) => e.g))];
    const mapa = {};
    await Promise.all(unicos.map(async (g) => { mapa[g] = await baixar(g); }));
    const usar = emojis.filter((e) => mapa[e.g]);
    const inputs = [];
    let fc = `[0:v]${[...draws, 'gblur=sigma=1.5'].join(',')}[b0]`;
    let cur = 'b0';
    usar.forEach((e, i) => {
      const k = i + 1;
      inputs.push('-i', mapa[e.g]);
      fc += `;[${k}:v]scale=${tam}:${tam}[e${k}];[${cur}][e${k}]overlay=${e.x}:${e.y}[o${k}]`;
      cur = `o${k}`;
    });
    const args = ['-y', '-f', 'lavfi', '-i', `color=c=${c.bg}:s=512x512`, ...inputs, '-filter_complex', fc, '-map', `[${cur}]`, '-frames:v', '1', arqImg];
    await new Promise((res, rej) => execFile('ffmpeg', args, (err) => (err ? rej(err) : res())));
    return fs.readFileSync(arqImg);
  } finally {
    for (const f of [...tmps, arqImg]) { try { fs.unlinkSync(f); } catch (e) {} }
  }
}
