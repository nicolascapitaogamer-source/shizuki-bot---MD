import fs from 'fs';
const ARQ = './infinito.json';
const chave = j => String(j || '').split('@')[0].split(':')[0];
const ler = () => { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { return {}; } };
const CAMPOS = { city: ['reais', 'energia'], poke: ['pokecoins', 'pokebolas'] };
const encher = (tipo, u) => {
  if (tipo === 'city') { u.reais = 999999999; u.energia = 999999999; }
  else { u.pokecoins = 999999999; u.pokebolas = { pokebola: 999, great: 999, ultra: 999, master: 999 }; }
};
export function aplicarInfinito(tipo, jid, u) {
  if (ler()[tipo]?.[chave(jid)]) encher(tipo, u);
}
export function alternarInfinito(tipo, jid, u) {
  const db = ler(), k = chave(jid);
  db[tipo] = db[tipo] || {};
  const antes = db[tipo][k];
  if (antes) { Object.assign(u, antes); delete db[tipo][k]; }
  else { db[tipo][k] = Object.fromEntries(CAMPOS[tipo].map(c => [c, u[c]])); encher(tipo, u); }
  fs.writeFileSync(ARQ, JSON.stringify(db));
  return !antes;
}
