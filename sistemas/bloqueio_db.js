import fs from 'fs';
const F = './shizuki_bloqueios.json';
export const lerBloq = () => { try { return Object.assign({ cmds: {}, secoes: {} }, JSON.parse(fs.readFileSync(F, 'utf8'))); } catch (e) { return { cmds: {}, secoes: {} }; } };
export const salvarBloq = db => fs.writeFileSync(F, JSON.stringify(db));
export function motivoBloqueio(cmd) {
  const db = lerBloq();
  if (db.cmds[cmd] !== undefined) return { motivo: db.cmds[cmd] || 'sem motivo' };
  for (const [n, s] of Object.entries(db.secoes)) if ((s.cmds || []).includes(cmd)) return { motivo: s.motivo || 'sem motivo', secao: n };
  return null;
}
