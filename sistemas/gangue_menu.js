import { presoMin, caixaPreso, procuradoAtual } from './crime_policia.js';
import { perderVida, vidaAtual } from './hospital.js';
import { FACCOES, CARGOS, ler, gravar, est, poder, ajustarExtra, recompensa, subirProc, checarPromocao, R, BASE } from './faccoes.js';

const MIN = 60000;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const num = j => String(j).split('@')[0];
const rnd = (a, b) => a + Math.random() * (b - a);
const falta = (ts, ms) => { const r = (ts || 0) + ms - Date.now(); return r > 0 ? Math.ceil(r / MIN) : 0; };
const fac = id => FACCOES.find(f => f.id === id);
const box = (t, l) => '╭━━━〔 ' + t + ' 〕━━━╮\n┃\n' + l.map(x => '┃ ' + x).join('\n') + '\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
const ops = a => a.flatMap((o, i) => [NUM[i] + ' ' + o[0] + ' *' + o[1] + '*', '    ' + o[2]]);
const INTRO = ['Marque esta mensagem e', 'responda só o número:', ''];
const RODAPE = ['', '⏳ _Você tem 5 minutos._'];
const falar = (sock, from, msg, t, m = []) => sock.sendMessage(from, { text: t, mentions: m }, { quoted: msg });

async function enviar(sock, from, msg, texto, mentions, dados) {
  const env = await sock.sendMessage(from, { text: texto, mentions }, { quoted: msg });
  estados.set(env.key.id, { ...dados, exp: Date.now() + 5 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

function pre(u) {
  if (!u.gangue) return '🏴 Você não tem facção. Use *!alinhar*.';
  if (vidaAtual(u) <= 0) return '💀 Você está desmaiado! Vá ao hospital: *!consulta* ou *!internar*';
  if (presoMin(u)) return caixaPreso(u);
  return null;
}

const MISSOES = [
  { n: 'Cobrar pedágio', e: '🧾', d: 'seguro • ganho baixo', ch: 0.88, g: [200, 500], pts: [8, 12], proc: 3, vida: 0, fama: 2 },
  { n: 'Escoltar carga', e: '🚚', d: 'médio • ganho médio', ch: 0.65, g: [500, 1200], pts: [14, 22], proc: 6, vida: 6, fama: 3 },
  { n: 'Tocaia num rival', e: '🔪', d: 'arriscado • ganho alto', ch: 0.45, g: [1200, 3000], pts: [25, 40], proc: 12, vida: 12, fama: 5 }
];
const PLANOS = [
  { n: 'Silencioso', e: '🤫', base: 15000, ch: 40, proc: 12, vida: 8 },
  { n: 'Explosivo', e: '💣', base: 30000, ch: 30, proc: 25, vida: 15 },
  { n: 'Refém na porta', e: '🎭', base: 22000, ch: 35, proc: 18, vida: 12 }
];

const NOMES = { bololos: ['Zé Bololo', 'Tonhão', 'Dona Cuca', 'Mestre Pão', 'Biscoito', 'Chantilly'], maligna: ['Sombra', 'Víbora', 'Cinza', 'Dama Negra', 'Corvo', 'Veneno'], dkc: ['Cabo Rato', 'Sgt. Kaos', 'Gancho', 'Dente de Ouro', 'Tenente Zero', 'Cassetete'], quieto: ['Mudo', 'Sussurro', 'Vulto', 'Calado', 'Eco', 'Breu'], sakura: ['Hana', 'Kuro', 'Tsubaki', 'Neko', 'Kage', 'Sora'] };
const TIERS = [
  { t: 'Capanga', e: '🔰', ch: 4, cut: 0.04, fala: 'cobriu a porta.' },
  { t: 'Atirador', e: '🔫', ch: 7, cut: 0.06, fala: 'segurou os guardas.' },
  { t: 'Cérebro', e: '🧠', ch: 9, cut: 0.08, fala: 'derrubou o alarme.' },
  { t: 'Braço Direito', e: '🗡️', ch: 12, cut: 0.1, fala: 'abriu o cofre na marra.' }
];
function sortearNpcs(id) {
  const tot = (BASE[id]?.npc || 0) + (ler()[id]?.extra || 0);
  const qtd = Math.max(1, Math.min(5, tot));
  const max = tot >= 40 ? 3 : tot >= 25 ? 2 : tot >= 12 ? 1 : 0;
  const pesos = [55, 25, 13, 7].slice(0, max + 1);
  const soma = pesos.reduce((a, b) => a + b, 0);
  const tier = () => { let r = Math.random() * soma; for (let k = 0; k < pesos.length; k++) { r -= pesos[k]; if (r < 0) return TIERS[k]; } return TIERS[0]; };
  const pool = [...(NOMES[id] || ['Capanga'])].sort(() => Math.random() - 0.5);
  return Array.from({ length: qtd }, (_, i) => { const T = tier(); return { nome: pool[i % pool.length], e: T.e, t: T.t, ch: T.ch, cut: T.cut, fala: T.fala }; });
}
const linhasNpc = ns => ['', '🤝 *Reforço NPC:*', ...ns.map(x => '   ' + x.e + ' ' + x.nome + ' (' + x.t + ')')];
const chanceBanco = (p, n, ns) => Math.min(90, p.ch + 8 * n + ns.reduce((a, x) => a + x.ch, 0));
const totalBanco = (p, n, ns) => Math.floor(p.base * (1 + 0.25 * (n - 1) + 0.15 * ns.length));

export async function abrirPainel(sock, from, msg, sender, u) {
  const er = pre(u); if (er) return falar(sock, from, msg, er);
  const g = u.gangue, f = fac(g.id), c = CARGOS[g.cargo], prox = CARGOS[g.cargo + 1];
  const l = [f.emoji + ' *' + f.nome + '*', c.emoji + ' Cargo: *' + c.nome + '*', '⭐ Pontos: *' + g.pts + '*' + (prox ? ' (próx.: ' + prox.pts + ')' : ''),
    '🌟 Fama: *' + (g.fama || 0) + '*', '🔎 Procurado: *' + procuradoAtual(u) + '%*', '🎯 Recompensa: *' + R(recompensa(u)) + '*', '',
    ...INTRO, ...ops([['🗡️', 'Missões', 'sobe cargo e fama'], ['🏦', 'Assalto a banco', 'em equipe com a facção'], ['⚔️', 'Invadir rival', 'rouba o cofre dela']]),
    '', '💬 *!aliado @pessoa* | *!rankgangues*', ...RODAPE.slice(1)];
  await enviar(sock, from, msg, box(f.emoji + ' 𝐏𝐀𝐈𝐍𝐄𝐋', l), [], { tipo: 'painel', dono: key(sender) });
}

export async function abrirMissoes(sock, from, msg, sender, u) {
  const er = pre(u); if (er) return falar(sock, from, msg, er);
  const m = falta(u.ultimaMissaoG, 5 * MIN);
  if (m) return falar(sock, from, msg, '⏰ Aguarde *' + m + ' min* pra outra missão.');
  const l = ['🗡️ Escolha o serviço de hoje:', '', ...INTRO, ...ops(MISSOES.map(x => [x.e, x.n, x.d])), ...RODAPE];
  await enviar(sock, from, msg, box('🗡️ 𝐌𝐈𝐒𝐒𝐎̃𝐄𝐒', l), [], { tipo: 'missoes', dono: key(sender) });
}

export async function abrirInvasao(sock, from, msg, sender, u, users) {
  const er = pre(u); if (er) return falar(sock, from, msg, er);
  const m = falta(u.ultimoInvadir, 10 * MIN);
  if (m) return falar(sock, from, msg, '⏰ Aguarde *' + m + ' min* pra outra invasão.');
  const db = ler(), g = u.gangue;
  const riv = FACCOES.filter(x => x.id !== g.id).sort((a, b) => poder(users, a.id) - poder(users, b.id));
  const alvos = [riv[0], riv[Math.floor(riv.length / 2)], riv[riv.length - 1]];
  const dif = ['🟢 mais fraca', '🟡 média', '🔴 mais forte'];
  const l = ['⚔️ Quem você vai invadir?', '', ...INTRO, ...ops(alvos.map((a, i) => [a.emoji, a.nome, dif[i] + ' • ⚔️ ' + poder(users, a.id) + ' • 💰 ' + R(est(db, a.id).cofre)])), ...RODAPE];
  await enviar(sock, from, msg, box('⚔️ 𝐈𝐍𝐕𝐀𝐒𝐀̃𝐎', l), [], { tipo: 'invasao', dono: key(sender), alvos: alvos.map(a => a.id) });
}

const lobbyTxt = (f, sender, npcs) => box('🏦 𝐁𝐀𝐍𝐂𝐎 • 𝐄𝐐𝐔𝐈𝐏𝐄', [f.emoji + ' *' + f.nome + '* monta um assalto!', '👤 Organizador: @' + num(sender), ...linhasNpc(npcs), '', ...INTRO,
  ...ops([['🚀', 'Começar o plano', 'vai com o reforço NPC'], ['🔄', 'Trocar reforço', 'custa R$ 1.000 • sorteia outros NPCs'], ['❌', 'Cancelar', 'desiste do assalto']]), ...RODAPE]);

export async function abrirBanco(sock, from, msg, sender, u) {
  const er = pre(u); if (er) return falar(sock, from, msg, er);
  if (u.gangue.cargo < 1) return falar(sock, from, msg, '🔰 Só *Soldado* ou acima organiza um assalto. Faça missões pra subir.');
  const m = falta(u.ultimoBanco, 10 * MIN);
  if (m) return falar(sock, from, msg, '⏰ O banco está em alerta. Aguarde *' + m + ' min*.');
  const f = fac(u.gangue.id), npcs = sortearNpcs(u.gangue.id);
  await enviar(sock, from, msg, lobbyTxt(f, sender, npcs), [sender], { tipo: 'banco_lobby', dono: key(sender), gid: u.gangue.id, equipe: [sender], npcs });
}

async function abrirPlano(sock, from, msg, e) {
  const n = e.equipe.length;
  const l = ['🕶️ Você + *' + e.npcs.length + '* NPCs', ...linhasNpc(e.npcs), '', ...INTRO,
    ...ops(PLANOS.map(p => [p.e, p.n, chanceBanco(p, n, e.npcs) + '% • butim ' + R(totalBanco(p, n, e.npcs))])), ...RODAPE];
  await enviar(sock, from, msg, box('🏦 𝐏𝐋𝐀𝐍𝐎 𝐃𝐎 𝐀𝐒𝐒𝐀𝐋𝐓𝐎', l), e.equipe, { tipo: 'banco_plano', dono: e.dono, gid: e.gid, equipe: e.equipe, npcs: e.npcs });
}

export async function abrirParceiro(sock, from, msg, sender, u, alvo, ua) {
  const er = pre(u); if (er) return falar(sock, from, msg, er);
  if (!alvo) return falar(sock, from, msg, '⚠️ Marque a pessoa!\n\nEx: !aliado @pessoa');
  if (key(alvo) === key(sender)) return falar(sock, from, msg, '😅 Marque outro membro da facção.');
  if (!ua.gangue || ua.gangue.id !== u.gangue.id) return falar(sock, from, msg, '🏴 Essa pessoa não é da sua facção.');
  const c = CARGOS[ua.gangue.cargo];
  const l = ['🤝 Parceiro: @' + num(alvo), c.emoji + ' ' + c.nome + ' • 🎯 ' + R(recompensa(ua)), '', ...INTRO,
    ...ops([['💸', 'Emprestar R$ 1.000', 'você ganha +5 pts'], ['🛡️', 'Dar cobertura', 'o procurado dele -10% • o seu +5%'], ['🥊', 'Treinar juntos', 'os dois +10 pts • 10 min']]), ...RODAPE];
  await enviar(sock, from, msg, box('🤝 𝐏𝐀𝐑𝐂𝐄𝐈𝐑𝐎', l), [alvo], { tipo: 'parceiro', dono: key(sender), alvo });
}

export async function tratarGangue(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki, carregarJSON, FILE_SHIZUKI }) {
  if (!stanzaId) return false;
  const e = estados.get(stanzaId);
  if (!e) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  const sk = key(sender);
  const fala = (x, m = []) => falar(sock, from, msg, x, m);
  if (Date.now() > e.exp) { estados.delete(stanzaId); await fala('⌛ Essa chance passou.'); return true; }
  if (e.tipo !== 'banco_lobby' && sk !== e.dono) return false;
  try {
    const u = shizukiUser(sender);
    if (!u.gangue) { estados.delete(stanzaId); await fala('🏴 Você não está mais em facção.'); return true; }
    const db = ler(), users = carregarJSON(FILE_SHIZUKI), g = u.gangue, f = fac(g.id), i = Number(t) - 1;

    if (e.tipo === 'painel') {
      estados.delete(stanzaId);
      if (t === '1') await abrirMissoes(sock, from, msg, sender, u);
      else if (t === '2') await abrirBanco(sock, from, msg, sender, u);
      else await abrirInvasao(sock, from, msg, sender, u, users);
      return true;
    }

    if (e.tipo === 'missoes') {
      estados.delete(stanzaId);
      const er = pre(u); if (er) { await fala(er); return true; }
      const mm = falta(u.ultimaMissaoG, 5 * MIN);
      if (mm) { await fala('⏰ Aguarde *' + mm + ' min*.'); return true; }
      const M = MISSOES[i], ef = est(db, g.id);
      u.ultimaMissaoG = Date.now();
      let l;
      if (Math.random() < M.ch) {
        const ganho = Math.floor(rnd(M.g[0], M.g[1]) * (g.cargo + 1)), pts = Math.floor(rnd(M.pts[0], M.pts[1]));
        u.reais = (u.reais || 0) + ganho; g.pts += pts; g.fama = (g.fama || 0) + M.fama;
        ef.cofre += Math.floor(ganho * 0.25); subirProc(u, M.proc); g.miss = (g.miss || 0) + 1;
        l = ['✅ *' + M.n + '* deu certo!', '', '💰 +' + R(ganho), '⭐ +' + pts + ' pts | 🌟 +' + M.fama + ' fama', '🔎 Procurado +' + M.proc + '%'];
        if (g.miss % 5 === 0) { ajustarExtra(ef, g.id, 1); l.push('👥 +1 membro recrutado pra facção'); }
        if (i === 2) {
          const rv = FACCOES.filter(x => x.id !== g.id), r = rv[Math.floor(Math.random() * rv.length)];
          ajustarExtra(est(db, r.id), r.id, -1); l.push('🩸 ' + r.emoji + ' ' + r.nome + ' perdeu 1 membro');
        }
      } else {
        if (M.vida) perderVida(u, M.vida);
        g.pts += 2; subirProc(u, M.proc + 3);
        l = ['❌ *' + M.n + '* deu ruim!', '', M.vida ? '❤️ *-' + M.vida + ' de vida*' : '🕶️ Você fugiu a tempo', '⭐ +2 pts (pela coragem)', '🔎 Procurado +' + (M.proc + 3) + '%'];
      }
      const promo = checarPromocao(u, sender, db);
      if (promo) l.push('', '🎖️ *PROMOVIDO a ' + promo.emoji + ' ' + promo.nome + '!*', '🎯 Nova recompensa: *' + R(recompensa(u)) + '*');
      salvarShizuki(sender, u); gravar(db);
      l.push('', '💼 Saldo: *' + R(u.reais) + '*', '➡️ *!gangue* pra continuar');
      await fala(box('🗡️ 𝐌𝐈𝐒𝐒𝐀̃𝐎', l));
      return true;
    }

    if (e.tipo === 'invasao') {
      estados.delete(stanzaId);
      const er = pre(u); if (er) { await fala(er); return true; }
      const mm = falta(u.ultimoInvadir, 10 * MIN);
      if (mm) { await fala('⏰ Aguarde *' + mm + ' min*.'); return true; }
      const alvo = fac(e.alvos[i]), ed = est(db, alvo.id), ea = est(db, f.id);
      if (ed.protegidoAte > Date.now()) { await fala('🛡️ A *' + alvo.nome + '* está de guarda alta. Tente em *' + Math.ceil((ed.protegidoAte - Date.now()) / MIN) + ' min*.'); return true; }
      u.ultimoInvadir = Date.now();
      const atk = poder(users, f.id) * rnd(0.7, 1.3) + (g.cargo + 1) * 15;
      const def = poder(users, alvo.id) * rnd(0.7, 1.3) + Math.min(ed.cofre / 2000, 50);
      let l;
      if (atk > def) {
        const butim = Math.min(Math.max(Math.floor(ed.cofre * 0.15), Math.min(ed.cofre, 300)), 20000);
        ed.cofre -= butim; ed.protegidoAte = Date.now() + 10 * MIN; ed.der++; ea.vit++; ea.cofre += Math.floor(butim * 0.2);
        ajustarExtra(ea, f.id, 1); ajustarExtra(ed, alvo.id, -1); g.inv = (g.inv || 0) + 1;
        u.reais = (u.reais || 0) + butim; g.pts += 30; g.fama = (g.fama || 0) + 10; subirProc(u, 15);
        l = ['🏆 *VITÓRIA!* ' + f.emoji + ' invadiu ' + alvo.emoji + ' ' + alvo.nome + '!', '', '💰 Butim: *' + R(butim) + '*', '⭐ +30 pts | 🌟 +10 fama', '🔎 Procurado +15%', '👥 +1 membro pra sua facção'];
      } else {
        const perda = Math.min(Math.floor((u.reais || 0) * 0.1), 5000);
        u.reais = Math.max(0, (u.reais || 0) - perda); ea.der++; ed.vit++;
        ajustarExtra(ea, f.id, -1); ajustarExtra(ed, alvo.id, 1); g.pts += 5; subirProc(u, 5);
        l = ['💥 *DERROTA!* ' + alvo.emoji + ' ' + alvo.nome + ' repeliu a invasão.', '', '💸 Você perdeu *' + R(perda) + '*', '⭐ +5 pts (pela coragem)'];
      }
      const promo = checarPromocao(u, sender, db);
      if (promo) l.push('', '🎖️ *PROMOVIDO a ' + promo.emoji + ' ' + promo.nome + '!*');
      salvarShizuki(sender, u); gravar(db);
      await fala(box('⚔️ 𝐈𝐍𝐕𝐀𝐒𝐀̃𝐎', l));
      return true;
    }

    if (e.tipo === 'banco_lobby') {
      if (sk !== e.dono) { await fala('⚠️ Só quem abriu decide isso.'); return true; }
      if (t === '2') {
        if ((u.reais || 0) < 1000) { await fala('💸 Trocar o reforço custa *R$ 1.000*.'); return true; }
        u.reais -= 1000; salvarShizuki(sender, u);
        estados.delete(stanzaId);
        const npcs = sortearNpcs(e.gid);
        await enviar(sock, from, msg, lobbyTxt(f, sender, npcs), [sender], { tipo: 'banco_lobby', dono: e.dono, gid: e.gid, equipe: e.equipe, npcs });
        return true;
      }
      estados.delete(stanzaId);
      if (t === '3') { await fala('❌ Assalto cancelado.'); return true; }
      await abrirPlano(sock, from, msg, e);
      return true;
    }

    if (e.tipo === 'banco_plano') {
      estados.delete(stanzaId);
      const P = PLANOS[i], n = e.equipe.length;
      const ok = Math.random() < chanceBanco(P, n, e.npcs) / 100;
      const total = totalBanco(P, n, e.npcs), cut = Math.floor(total * e.npcs.reduce((a, x) => a + x.cut, 0)), share = Math.floor((total - cut) / n);
      const ef = est(db, e.gid), l = [];
      l.push(ok ? '✅ *O plano ' + P.n + ' funcionou!*' : '🚨 *O plano ' + P.n + ' deu errado!*', '');
      if (ok) { ef.cofre += Math.floor(total * 0.1) + cut; l.push('💰 Butim total: *' + R(total) + '*', '🤝 Reforço NPC (vai pro cofre): *' + R(cut) + '*', '👥 Cada jogador leva: *' + R(share) + '*', ''); l.push(...e.npcs.map(x => x.e + ' ' + x.nome + ' ' + x.fala), ''); }
      for (const jid of e.equipe) {
        const uj = shizukiUser(jid);
        if (!uj.gangue) continue;
        uj.ultimoBanco = Date.now();
        let linha;
        if (ok) {
          uj.reais = (uj.reais || 0) + share; uj.gangue.pts += 40; uj.gangue.fama = (uj.gangue.fama || 0) + 8; subirProc(uj, P.proc);
          linha = '💰 @' + num(jid) + ' +' + R(share) + ' | 🔎 +' + P.proc + '%';
        } else {
          perderVida(uj, P.vida);
          const perda = Math.min(Math.floor((uj.reais || 0) * 0.05), 3000);
          uj.reais = Math.max(0, (uj.reais || 0) - perda); uj.gangue.pts += 5; subirProc(uj, Math.ceil(P.proc / 2));
          linha = '🤕 @' + num(jid) + ' -' + R(perda) + ' | ❤️ -' + P.vida;
        }
        const promo = checarPromocao(uj, jid, db);
        if (promo) linha += ' | 🎖️ ' + promo.nome;
        l.push(linha);
        salvarShizuki(jid, uj);
      }
      gravar(db);
      if (!ok) for (const x of e.npcs) { if (Math.random() < 0.3) { ajustarExtra(ef, e.gid, -1); l.push('🚔 ' + x.e + ' ' + x.nome + ' foi preso! -1 membro'); } else l.push(x.e + ' ' + x.nome + ' escapou.'); }
      gravar(db);
      await fala(box('🏦 𝐀𝐒𝐒𝐀𝐋𝐓𝐎 𝐀𝐎 𝐁𝐀𝐍𝐂𝐎', l), e.equipe);
      return true;
    }

    if (e.tipo === 'parceiro') {
      estados.delete(stanzaId);
      const er = pre(u); if (er) { await fala(er); return true; }
      const ua = shizukiUser(e.alvo);
      if (!ua.gangue || ua.gangue.id !== g.id) { await fala('🏴 Essa pessoa saiu da facção.'); return true; }
      let l;
      if (t === '1') {
        if ((u.reais || 0) < 1000) { await fala('💸 Você precisa de *R$ 1.000*.'); return true; }
        u.reais -= 1000; ua.reais = (ua.reais || 0) + 1000; g.pts += 5; g.fama = (g.fama || 0) + 1;
        l = ['💸 Você emprestou *R$ 1.000* a @' + num(e.alvo) + '.', '⭐ +5 pts | 🌟 +1 fama'];
      } else if (t === '2') {
        ua.procurado = Math.max(0, procuradoAtual(ua) - 10); ua.procuradoEm = Date.now(); subirProc(u, 5); g.pts += 6;
        l = ['🛡️ Você deu cobertura a @' + num(e.alvo) + '.', '🔎 Dele: -10% | O seu: +5%', '⭐ +6 pts'];
      } else {
        const m1 = falta(u.ultimoTreino, 10 * MIN), m2 = falta(ua.ultimoTreino, 10 * MIN);
        if (m1 || m2) { await fala('⏰ Treino em *' + Math.max(m1, m2) + ' min*.'); return true; }
        u.ultimoTreino = Date.now(); ua.ultimoTreino = Date.now(); g.pts += 10; ua.gangue.pts += 10;
        g.fama = (g.fama || 0) + 1; ua.gangue.fama = (ua.gangue.fama || 0) + 1;
        l = ['🥊 Você e @' + num(e.alvo) + ' treinaram juntos!', '⭐ +10 pts pros dois | 🌟 +1 fama'];
        const p2 = checarPromocao(ua, e.alvo, db); if (p2) l.push('🎖️ @' + num(e.alvo) + ' PROMOVIDO a ' + p2.nome + '!');
      }
      const promo = checarPromocao(u, sender, db);
      if (promo) l.push('', '🎖️ *PROMOVIDO a ' + promo.emoji + ' ' + promo.nome + '!*');
      salvarShizuki(sender, u); salvarShizuki(e.alvo, ua); gravar(db);
      await fala(box('🤝 𝐏𝐀𝐑𝐂𝐄𝐈𝐑𝐎', l), [sender, e.alvo]);
      return true;
    }
  } catch (err) {
    console.log('[gangue-resp]', err.stack);
    await fala('⚠️ Erro: ' + err.message);
  }
  return true;
}
