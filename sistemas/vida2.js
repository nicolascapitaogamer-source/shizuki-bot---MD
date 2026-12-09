import { resolverCasa, DECOR } from './vida.js';
const MIN = 60000, HORA = 3600000;
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const barra = v => { const c = Math.max(0, Math.min(10, Math.round((v || 0) / 10))); return '▰'.repeat(c) + '▱'.repeat(10 - c); };
const dur = ms => { const s = Math.max(1, Math.ceil(ms / 1000)); if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'min'; return Math.floor(s / 60) + 'min ' + String(s % 60).padStart(2, '0') + 's'; };
const gen = (u, d) => { const e = u.energia || 0; if (e <= 100) u.energia = Math.max(0, Math.min(100, e + d)); };
const fel = (u, d) => { u.felicidade = Math.max(0, Math.min(100, (u.felicidade ?? 50) + d)); };
const semEn = (u, n) => (u.energia || 0) <= 100 && (u.energia || 0) < n;
const presoMin = u => { try { return globalThis.__presoMin ? globalThis.__presoMin(u) : 0; } catch (e) { return 0; } };
const A = av => (av ? [av, ''] : []);
const PETE = { hamster: '🐹', coelho: '🐇', gato: '🐈', tartaruga: '🐢', cachorro: '🐕', furao: '🦡', papagaio: '🦜', cobra: '🐍', cavalo: '🐎', lobo: '🐺', tigre: '🐅', georgie: '🐒' };

const FR = {
  balada: { a: t => '╭🪩━〔 ' + t + ' 〕━🪩╮', s: '┃ ', b: '╰━━━━━━━━━━━━━━━━━━━━━━━━╯' },
  niver: { a: t => '┏🎈━〔 ' + t + ' 〕━🎈┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━━━━━━━━┛' },
  cofre: { a: t => '▛▀🔐〔 ' + t + ' 〕🔐▀▜', s: '▌ ', b: '▙▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▟' },
  faxina: { a: t => '┌🧹┈〔 ' + t + ' 〕┈🧹┐', s: '┊ ', b: '└┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┘' },
  festa: { a: t => '◈🎊━〔 ' + t + ' 〕━🎊◈', s: '❖ ', b: '◈━━━━━━━━━━━━━━━━━━━━━━━◈' },
  visita: { a: t => '╔🚪═〔 ' + t + ' 〕═🚪╗', s: '║ ', b: '╚═══════════════════════╝' }
};
const TIT = { balada: '🪩 𝐁𝐀𝐋𝐀𝐃𝐀', niver: '🎂 𝐀𝐍𝐈𝐕𝐄𝐑𝐒𝐀́𝐑𝐈𝐎', cofre: '🔐 𝐂𝐎𝐅𝐑𝐄', faxina: '🧹 𝐅𝐀𝐗𝐈𝐍𝐀', festa: '🎊 𝐅𝐄𝐒𝐓𝐀 𝐄𝐌 𝐂𝐀𝐒𝐀', visita: '🚪 𝐕𝐈𝐒𝐈𝐓𝐀' };
const box = (tp, t, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(t), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };
const RODAPE = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];
const semCasa = tp => ({ tp, t: TIT[tp], l: ['🏚️ Você precisa de uma casa pra isso!', '', '💡 Veja *!casas*'], fim: true });

const CD = { balada: ['ultimaBalada', 10 * MIN], festa: ['festaCd', 30 * MIN], niver: ['anivCd', 12 * 60 * MIN] };
const espera = (tipo, u) => { const c = CD[tipo]; return c ? Math.max(0, (u[c[0]] || 0) + c[1] - Date.now()) : 0; };
const marca = (tipo, u) => { const c = CD[tipo]; if (c) u[c[0]] = Date.now(); };
const sujeira = k => Math.min(100, Math.round((k.suj || 0) + Math.max(0, (Date.now() - (k.sujAt || k.compradaEm || k.alugadaEm || Date.now())) / HORA) * 4));
const capCofre = cs => Math.floor(cs.c.preco * 0.4 * (1 + 0.2 * (cs.k.conforto || 0)));
const pad = dm => dm.split('/').map(x => x.padStart(2, '0')).join('/');
const hojeDM = () => new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' });
const diasAte = dm => { const [d, m] = dm.split('/').map(Number); const [hd, hm] = hojeDM().split('/').map(Number); const y = new Date().getFullYear(); let x = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, hm - 1, hd)) / 864e5); if (x < 0) x += 365; return x; };

const EV = [
  [{ t: '🍻 O barman te chamou de lenda e a rodada saiu na faixa!', fel: 15, din: 60 }, { t: '🥴 Você misturou tudo e a noite virou um borrão.', fel: 10, en: -25 }, { t: '🤝 Um investidor puxou papo no balcão e te passou uma dica.', din: 300 }, { t: '🧾 Chegou uma conta surpresa no fim da noite.', din: -100 }, { t: '🎤 Você ganhou o karaokê do bar!', fel: 25 }],
  [{ t: '💃 Você arrasou na pista e virou o centro das atenções!', fel: 20, en: -10 }, { t: '🎧 A DJ tocou sua música e você dançou até o chão!', fel: 25 }, { t: '🕺 Um dançarino te ensinou uns passos novos.', fel: 15 }, { t: '🥊 Uma briga na pista e você saiu no prejuízo.', en: -20, din: -50 }, { t: '👮 A polícia deu batida e você subornou.', din: -150 }],
  [{ t: '🍾 Você ganhou uma garrafa de champanhe e revendeu!', din: 400 }, { t: '📱 Conheceu um contato poderoso no camarote.', din: 600 }, { t: '🎤 Te chamaram pro palco com o DJ!', fel: 30 }, { t: '🕵️ Um espertinho levou sua carteira no camarote.', din: -200 }, { t: '👮 Batida no VIP, o suborno saiu caro.', din: -300 }]
];

const MENU = {
  balada: (u, G, av) => ({ tp: 'balada', t: TIT.balada, l: [...A(av), '⚡ Energia: ' + barra(u.energia) + ' *' + Math.min(100, u.energia || 0) + '/100*', '💰 Saldo: *' + R(u.reais) + '*', '',
    '1️⃣ 🍹 *Open bar* (' + R(80) + ')', '    _bebida liberada, noite imprevisível_', '2️⃣ 💃 *Pista* (' + R(40) + ')', '    _dança, DJ e confusão_', '3️⃣ 👑 *VIP* (' + R(200) + ')', '    _risco e ganho maiores_', ...RODAPE] }),
  niver: (u, G, av) => {
    if (!u.aniversario) return { tp: 'niver', t: TIT.niver, fim: true, l: ['📅 Você ainda não cadastrou a data!', '', '💡 Use: *!aniversario DD/MM*', 'Ex: *!aniversario 25/12*'] };
    const dm = pad(u.aniversario), hoje = dm === hojeDM();
    return { tp: 'niver', t: TIT.niver, l: [...A(av), '📅 Seu aniversário: *' + dm + '*', hoje ? '🎉 *É HOJE!* Presentes em dobro!' : '⏳ Faltam *' + diasAte(dm) + ' dia(s)*', '💰 Saldo: *' + R(u.reais) + '*', '',
      '1️⃣ 🎈 *Simples* (' + R(500) + ')', '2️⃣ 🎂 *Grande* (' + R(2000) + ')', '3️⃣ 🎁 *Surpresa* (' + R(1000) + ')', '    _50% de chance de virar o festão_', ...RODAPE] };
  },
  cofre: (u, G, av) => {
    const cs = resolverCasa(u, G); if (!cs) return semCasa('cofre');
    const cap = capCofre(cs), g = u.cofre || 0;
    return { tp: 'cofre', t: TIT.cofre, l: [...A(av), '🔐 Guardado: *' + R(g) + '* / ' + R(cap), barra((g / cap) * 100), '👛 Carteira: *' + R(u.reais) + '*', '🛡️ _Dinheiro no cofre não pode ser roubado._', '',
      '1️⃣ 📥 *Depositar* ' + R(1000), '2️⃣ 📦 *Depositar tudo*', '3️⃣ 📤 *Sacar tudo*', ...RODAPE] };
  },
  faxina: (u, G, av) => {
    const cs = resolverCasa(u, G); if (!cs) return semCasa('faxina');
    const s = sujeira(cs.k), base = Math.max(30, Math.round(cs.c.preco * 0.02));
    return { tp: 'faxina', t: TIT.faxina, l: [...A(av), cs.c.emoji + ' *' + cs.c.nome + '*', '✨ Limpeza: ' + barra(100 - s) + ' *' + (100 - s) + '%*', s >= 70 ? '⚠️ *Casa imunda!* Bônus de trabalho pela metade.' : '✅ Bônus de trabalho normal.', '',
      '1️⃣ 🧽 *Limpar sozinho* _(grátis, -15 energia)_', '2️⃣ 🧑‍🔧 *Diarista* (' + R(base) + ')', '3️⃣ ✨ *Faxina geral* (' + R(base * 3) + ')', '    _limpa tudo e anima a casa_', ...RODAPE] };
  },
  festa: (u, G, av) => {
    const cs = resolverCasa(u, G); if (!cs) return semCasa('festa');
    const dc = (cs.k.decor || []).length;
    return { tp: 'festa', t: TIT.festa, l: [...A(av), cs.c.emoji + ' *' + cs.c.nome + '* • 🎨 ' + dc + ' decoração(ões)', '💰 Saldo: *' + R(u.reais) + '*', '_Quanto mais decoração, melhor a festa._', '',
      '1️⃣ 🍖 *Churrasco* (' + R(300) + ')', '2️⃣ 🎶 *Festa* (' + R(800) + ')', '3️⃣ 🍾 *Festão* (' + R(2000) + ')', ...RODAPE] };
  }
};

const ACAO = {
  balada: (u, n) => {
    const c = [80, 40, 200][n - 1], nome = ['🍹 Open bar', '💃 Pista', '👑 VIP'][n - 1];
    const T = l => ({ res: { tp: 'balada', t: TIT.balada, l } });
    if ((u.reais || 0) < c) return T(['💸 Faltam *' + R(c - (u.reais || 0)) + '* pra entrar!']);
    if (semEn(u, 15)) return T(['😴 Sem energia! Use *!dormir*.']);
    u.reais -= c; marca('balada', u);
    const ev = EV[n - 1][rnd(0, 4)];
    gen(u, -10 + (ev.en || 0)); fel(u, ev.fel || 0);
    const din = ev.din || 0; u.reais = din < 0 ? Math.max(0, u.reais + din) : u.reais + din;
    const r = Math.random(); let fim;
    if (r < 0.4) { fim = '🥴 Você acordou de ressaca (-15 energia).'; gen(u, -15); }
    else if (r < 0.8) { fim = '✨ Fez novas amizades! Felicidade *+10*.'; fel(u, 10); }
    else fim = '😴 A festa tava boa, mas você foi embora cedo.';
    return T([nome + ' • entrada ' + R(c), '', ev.t, din ? (din > 0 ? '💵 *+' + R(din) + '*' : '💸 *-' + R(-din) + '*') : '', fim, '', '⚡ Energia: *' + Math.min(100, u.energia || 0) + '/100*', '😊 Felicidade: *' + Math.round(u.felicidade ?? 50) + '/100*', '💰 Saldo: *' + R(u.reais) + '*', '⏳ Próxima balada em *10 min*'].filter((x, i, a) => !(x === '' && a[i - 1] === '')));
  },
  niver: (u, n) => {
    const c = [500, 2000, 1000][n - 1], nome = ['🎈 Festa simples', '🎂 Festa grande', '🎁 Festa surpresa'][n - 1];
    const T = l => ({ res: { tp: 'niver', t: TIT.niver, l } });
    if ((u.reais || 0) < c) return T(['💸 Faltam *' + R(c - (u.reais || 0)) + '*!']);
    u.reais -= c; marca('niver', u);
    const hoje = u.aniversario && pad(u.aniversario) === hojeDM(), m = hoje ? 2 : 1;
    let g, f, extra = '';
    if (n === 1) { g = rnd(200, 500); f = 15; }
    else if (n === 2) { g = rnd(1000, 2500); f = 30; }
    else if (Math.random() < 0.5) { g = rnd(2500, 4000); f = 40; extra = '🎉 *Virou o festão do ano!*'; }
    else { g = rnd(200, 400); f = 5; extra = '😬 A surpresa deu errado e vieram poucos convidados.'; }
    g *= m; u.reais += g; fel(u, f);
    return T([nome + (hoje ? ' • 🎉 *no seu dia!*' : ''), '', extra, '🎁 Presentes: *' + R(g) + '*' + (hoje ? ' _(em dobro)_' : ''), '😊 Felicidade: *+' + f + '*', '💰 Saldo: *' + R(u.reais) + '*'].filter((x, i, a) => !(x === '' && a[i - 1] === '')));
  },
  cofre: (u, n, G) => {
    const cs = resolverCasa(u, G); if (!cs) return { av: '🏚️ Sem casa, sem cofre!' };
    const cap = capCofre(cs); u.cofre = u.cofre || 0;
    if (n === 3) { if (u.cofre <= 0) return { av: '📭 O cofre está vazio.' }; const v = u.cofre; u.reais = (u.reais || 0) + v; u.cofre = 0; return { av: '📤 Você sacou *' + R(v) + '*.' }; }
    const livre = cap - u.cofre; if (livre <= 0) return { av: '🔐 Cofre cheio! Reforme a casa pra aumentar o limite.' };
    const v = Math.min(n === 1 ? 1000 : Infinity, u.reais || 0, livre);
    if (v <= 0) return { av: '💸 Você não tem dinheiro pra guardar.' };
    u.reais -= v; u.cofre += v; return { av: '📥 Guardou *' + R(v) + '* com segurança.' };
  },
  faxina: (u, n, G) => {
    const cs = resolverCasa(u, G); if (!cs) return { av: '🏚️ Você não tem casa.' };
    const s = sujeira(cs.k), base = Math.max(30, Math.round(cs.c.preco * 0.02)); let m;
    if (n === 1) { if (semEn(u, 15)) return { av: '😴 Sem energia! Use *!dormir*.' }; gen(u, -15); cs.k.suj = Math.max(0, s - 50); m = '🧽 Você esfregou tudo! Sujeira *-50*.'; }
    else { const c = n === 2 ? base : base * 3; if ((u.reais || 0) < c) return { av: '💸 Faltam *' + R(c - (u.reais || 0)) + '*!' }; u.reais -= c; cs.k.suj = 0; if (n === 3) fel(u, 10); m = n === 2 ? '🧑‍🔧 A diarista deixou tudo brilhando!' : '✨ Faxina geral! Casa zerada e felicidade *+10*.'; }
    cs.k.sujAt = Date.now();
    return { av: m, save: cs.conj ? { jid: cs.ownerJid, u: cs.owner } : null };
  },
  festa: (u, n, G) => {
    const cs = resolverCasa(u, G); if (!cs) return { res: semCasa('festa') };
    const c = [300, 800, 2000][n - 1], nome = ['🍖 Churrasco', '🎶 Festa', '🍾 Festão'][n - 1];
    const T = l => ({ res: { tp: 'festa', t: TIT.festa, l } });
    if ((u.reais || 0) < c) return T(['💸 Faltam *' + R(c - (u.reais || 0)) + '*!']);
    if (semEn(u, 10)) return T(['😴 Sem energia! Use *!dormir*.']);
    const d = cs.k.decor || [], dc = d.length;
    u.reais -= c; marca('festa', u); gen(u, -10);
    let mult = 1; if (n === 1 && d.includes('churrasqueira')) mult = 1.3; if (n === 3 && d.includes('piscina')) mult = 1.3;
    let g = Math.floor(c * (0.3 + 0.05 * dc) * mult); const f = [10, 15, 25][n - 1] + dc * 2; fel(u, f);
    const r = Math.random(); let ev = '';
    if (r < 0.2) { g = Math.max(0, g - 100); ev = '🚔 O vizinho reclamou do barulho e você pagou *' + R(100) + '*.'; }
    else if (r < 0.35) { g += 200; ev = '🌟 Apareceu um convidado ilustre e deixou *' + R(200) + '*!'; }
    u.reais += g;
    return T([nome + ' em ' + cs.c.emoji + ' *' + cs.c.nome + '*', '🎨 Decoração: *' + dc + '* item(ns)' + (mult > 1 ? ' • ✨ bônus +30%' : ''), '', ev, '🎁 Convidados deixaram *' + R(g) + '*', '😊 Felicidade: *+' + f + '*', '💰 Saldo: *' + R(u.reais) + '*', '⏳ Próxima festa em *30 min*'].filter((x, i, a) => !(x === '' && a[i - 1] === '')));
  }
};

function pre(tipo, u) {
  const pm = presoMin(u); if (pm) return '⛓️ Você está preso! Faltam *' + pm + ' min*.';
  const e = espera(tipo, u); if (e > 0) return box(tipo, TIT[tipo], ['⏳ Aguarde *' + dur(e) + '* pra repetir.']);
  return null;
}
async function mostrar(C, u, tipo, av) {
  const r = MENU[tipo](u, C.shizukiUser, av);
  const env = await C.sock.sendMessage(C.from, { text: box(r.tp, r.t, r.l), mentions: [C.sender] }, { quoted: C.msg });
  if (!r.fim) { estados.set(env.key.id, { dono: key(C.sender), tipo, exp: Date.now() + 3 * MIN }); for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k); }
}
async function salvarNiver(C, u) {
  const m = /^(\d{1,2})\/(\d{1,2})$/.exec(String(C.args[0]).trim());
  if (!m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12) { await C.sock.sendMessage(C.from, { text: box('niver', TIT.niver, ['⚠️ Data inválida!', '', '💡 Use: *!aniversario DD/MM*', 'Ex: *!aniversario 25/12*']) }, { quoted: C.msg }); return; }
  u.aniversario = pad(m[1] + '/' + m[2]);
  u.aniversarioGrupos = u.aniversarioGrupos || [];
  if (C.isGroup && !u.aniversarioGrupos.includes(C.from)) u.aniversarioGrupos.push(C.from);
  C.salvarShizuki(C.sender, u);
  await C.sock.sendMessage(C.from, { text: box('niver', '🎂 𝐒𝐀𝐋𝐕𝐎', ['📅 Aniversário: *' + u.aniversario + '*', '👥 Grupos registrados: *' + u.aniversarioGrupos.length + '*', '', '💜 O bot avisa nesses grupos no dia.', '🎈 Use *!aniversario* pra fazer sua festa.']), mentions: [C.sender] }, { quoted: C.msg });
}
async function visitar(C, u) {
  const ci = (C.msg.message && C.msg.message.extendedTextMessage && C.msg.message.extendedTextMessage.contextInfo) || {};
  const alvo = (ci.mentionedJid && ci.mentionedJid[0]) || ci.participant || null;
  if (!alvo) { await C.sock.sendMessage(C.from, { text: box('visita', TIT.visita, ['💡 Use: *!visitar @pessoa*', 'ou responda uma mensagem dela.']) }, { quoted: C.msg }); return; }
  const tu = key(alvo) === key(C.sender) ? u : C.shizukiUser(alvo);
  const cs = resolverCasa(tu, C.shizukiUser), num = '@' + key(alvo);
  if (!cs) { await C.sock.sendMessage(C.from, { text: box('visita', TIT.visita, ['🏚️ ' + num + ' não tem casa ainda.']), mentions: [alvo] }, { quoted: C.msg }); return; }
  const k = cs.k, dc = k.decor || [], nv = k.conforto || 0, s = sujeira(k);
  const l = ['🏠 Casa de ' + num, '', cs.c.emoji + ' *' + cs.c.nome + '*', cs.perm ? (cs.conj ? '💞 Casal mora junto' : '✅ Própria') : '🔑 Alugada',
    '🛋️ Conforto: ' + barra(nv * 33) + ' *' + nv + '/3*', '✨ Limpeza: ' + barra(100 - s) + ' *' + (100 - s) + '%*',
    '🎨 Decoração: ' + (dc.length ? dc.map(id => { const x = DECOR.find(y => y.id === id); return x ? x.e : ''; }).join(' ') : '_nenhuma_')];
  if (tu.pet) l.push('🐾 Pet: ' + (PETE[tu.pet.tipo] || '🐾') + ' *' + tu.pet.nome + '*');
  await C.sock.sendMessage(C.from, { text: box('visita', TIT.visita, l), mentions: [alvo] }, { quoted: C.msg });
}

export async function vida2Cmd(tipo, C) {
  const u = C.shizukiUser(C.sender);
  if (tipo === 'visitar') return visitar(C, u);
  if (tipo === 'niver' && C.args[0]) return salvarNiver(C, u);
  const p = pre(tipo, u);
  if (p) { await C.sock.sendMessage(C.from, { text: p, mentions: [C.sender] }, { quoted: C.msg }); return; }
  await mostrar(C, u, tipo);
}
export async function tratarVida2(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[1-3]$/.test(t)) return false;
  estados.delete(stanzaId);
  const C = { sock, from, msg, sender, shizukiUser: deps.shizukiUser };
  const u = deps.shizukiUser(sender);
  const p = pre(st.tipo, u);
  if (p) { await sock.sendMessage(from, { text: p, mentions: [sender] }, { quoted: msg }); return true; }
  const r = ACAO[st.tipo](u, Number(t), deps.shizukiUser);
  deps.salvarShizuki(sender, u);
  if (r.save && r.save.jid) deps.salvarShizuki(r.save.jid, r.save.u);
  if (r.res) await sock.sendMessage(from, { text: box(r.res.tp, r.res.t, r.res.l), mentions: [sender] }, { quoted: msg });
  else await mostrar(C, u, st.tipo, r.av);
  return true;
}
