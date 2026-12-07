import fs from 'fs';
import { procuradoAtual } from './crime_policia.js';

const ARQ = './shizuki_gangues.json';
export const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const FACCOES = [
  { id: 'bololos', emoji: '🍯', nome: 'Bololos do Morro', fundador: 'Seu Bololo',
    lema: 'Doce na boca, bala na mão.',
    historia: 'Seu Bololo era o padeiro mais querido do morro, até a padaria virar fachada. Hoje comanda o tráfico de "doces proibidos" da cidade.' },
  { id: 'maligna', emoji: '😈', nome: 'Facção Maligna', fundador: 'Madame Maligna',
    lema: 'O mal não dorme.',
    historia: 'Ninguém nunca viu o rosto de Madame Maligna. Dizem que cada golpe da cidade passa pelas mãos dela antes de acontecer.' },
  { id: 'dkc', emoji: '💀', nome: 'DKC', fundador: 'Don Kaos',
    lema: 'Dark Kings Crew: a lei somos nós.',
    historia: 'Don Kaos foi policial até vender o arsenal da delegacia. Fundou os Dark Kings com ex-colegas de farda.' },
  { id: 'quieto', emoji: '🤫', nome: 'Come Quieto', fundador: 'Silêncio',
    lema: 'Quem fala, some.',
    historia: 'Silêncio nunca disse uma palavra em público. A facção age sem barulho e, quando você percebe, já levou tudo.' },
  { id: 'sakura', emoji: '🌸', nome: 'Sombras de Sakura', fundador: 'Yurei',
    lema: 'Bela por fora, letal por dentro.',
    historia: 'Yurei, a fantasma de Sakura, fundou a facção "da casa" nos becos floridos da Shizuki City. Elegante, discreta e cruel.' }
];

export const CARGOS = [
  { nome: 'Recruta',       emoji: '🔰', pts: 0,    rec: 5000,   proc: 10 },
  { nome: 'Soldado',       emoji: '🔫', pts: 100,  rec: 20000,  proc: 25 },
  { nome: 'Gerente',       emoji: '💼', pts: 300,  rec: 60000,  proc: 40 },
  { nome: 'Braço Direito', emoji: '🗡️', pts: 700,  rec: 150000, proc: 60 },
  { nome: 'Líder',         emoji: '👑', pts: 1500, rec: 400000, proc: 80 }
];

export function ler() { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { return {}; } }
export function gravar(d) { fs.writeFileSync(ARQ, JSON.stringify(d, null, 2)); }
export function est(db, id) {
  if (!db[id]) db[id] = { cofre: 2000, vit: 0, der: 0, lider: null, protegidoAte: 0 };
  return db[id];
}
export function achar(txt) {
  const t = norm(txt);
  if (t.length < 3) return null;
  return FACCOES.find(f => f.id === t || norm(f.nome).includes(t) || norm(f.fundador).includes(t)) || null;
}
export const membrosDe = (users, id) => Object.entries(users).filter(([, x]) => x && x.gangue && x.gangue.id === id);
export const poder = (users, id) => 60 + membrosDe(users, id).reduce((s, [, x]) => s + (x.gangue.cargo + 1) * 10, 0);
export function recompensa(u) {
  const g = u.gangue; if (!g) return 0;
  return CARGOS[g.cargo].rec + procuradoAtual(u) * 1000 + (g.fama || 0) * 50;
}
export function subirProc(u, n) { u.procurado = Math.min(100, procuradoAtual(u) + n); u.procuradoEm = Date.now(); }

export function checarPromocao(u, jid, db) {
  const g = u.gangue; let novo = 0;
  CARGOS.forEach((c, i) => { if (g.pts >= c.pts) novo = i; });
  const e = est(db, g.id);
  if (novo === 4 && e.lider && e.lider !== jid) novo = 3;
  if (novo <= g.cargo) return null;
  g.cargo = novo;
  if (novo === 4) e.lider = jid;
  const c = CARGOS[novo];
  if (procuradoAtual(u) < c.proc) { u.procurado = c.proc; u.procuradoEm = Date.now(); }
  return c;
}

export function caixa(titulo, linhas) {
  return `╭━━━〔 ${titulo} 〕━━━╮\n┃\n${linhas.map(l => '┃ ' + l).join('\n')}\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
}
