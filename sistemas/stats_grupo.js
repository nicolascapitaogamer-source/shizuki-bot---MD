import fs from 'fs';
const ARQ = './stats_grupo.json';
let cache = null, sujo = false;

function carregar() {
  if (cache) return cache;
  try { cache = JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch { cache = {}; }
  return cache;
}
setInterval(() => {
  if (!sujo) return;
  try { fs.writeFileSync(ARQ, JSON.stringify(cache)); sujo = false; } catch {}
}, 30000).unref();

export function diaBR(off = 0) {
  return new Date(Date.now() - 3 * 3600000 - off * 86400000).toISOString().slice(0, 10);
}
export function registrarMsgGrupo(from, sender) {
  const db = carregar();
  if (!db[from]) db[from] = {};
  if (!db[from][sender]) db[from][sender] = { total: 0, dias: {} };
  const u = db[from][sender];
  const hoje = diaBR();
  if (!u.dias[hoje]) {
    u.dias[hoje] = 0;
    for (const d of Object.keys(u.dias)) if (d < diaBR(35)) delete u.dias[d];
  }
  u.dias[hoje]++;
  u.total++;
  sujo = true;
}
export function lerGrupo(from) { return carregar()[from] || {}; }
