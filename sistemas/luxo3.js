import fs from 'fs';
import { ITENS } from './banco_luxo.js';
const estados = new Map();
const MIN = 60000, H = 3600000;
const key = j => String(j || '').split('@')[0].split(':')[0];
const R = n => 'R$ ' + Math.floor(n || 0).toLocaleString('pt-BR');
const N = n => n + '\uFE0F\u20E3';
const FI = './shizuki_insta.json';
const lerDB = () => { try { return Object.assign({ contas: {}, posts: [] }, JSON.parse(fs.readFileSync(FI, 'utf8'))); } catch (e) { return { contas: {}, posts: [] }; } };
const salvarDB = db => fs.writeFileSync(FI, JSON.stringify(db));
const item = id => ITENS.find(x => x.id === id);
const tem = (u, id) => (u.itens || []).some(x => (x.id || x) === id);
const ago = ts => { const m = Math.max(1, Math.round((Date.now() - ts) / MIN)); return m >= 1440 ? Math.floor(m / 1440) + 'd' : m >= 60 ? Math.floor(m / 60) + 'h' : m + 'min'; };
const pag = (l, p, t = 3) => { const tot = Math.max(1, Math.ceil(l.length / t)); p = (((p || 0) % tot) + tot) % tot; return { p, tot, it: l.slice(p * t, p * t + t) }; };
const sorte = l => l[Math.floor(Math.random() * l.length)];

// ═══ ILHAS ═══
const ILHAS = ['ilhapequena', 'ilhamangue', 'ilhamedia', 'ilhavulcao', 'ilhaneve', 'ilhaparadisiaca', 'ilharesort', 'arquipelago', 'ilhaflutuante'];
const CONS = [
  { id: 'porto', e: '⚓', n: 'Porto', c: 0.05, r: 0.0004 },
  { id: 'bangalo', e: '🛖', n: 'Bangalôs', c: 0.10, r: 0.0010 },
  { id: 'heli', e: '🚁', n: 'Heliponto', c: 0.08, r: 0.0006 },
  { id: 'spa', e: '💆', n: 'Spa & Resort', c: 0.12, r: 0.0012 }
];
const FESTAS = ['🎶 A festa bombou!', '🍹 Open bar na praia!', '🔥 Luau com fogueira até o amanhecer!', '🛥️ Chegaram iates de convidados!'];
const minhas = u => ILHAS.filter(id => tem(u, id));
const estI = (u, id) => { u.ilhas = u.ilhas || {}; return u.ilhas[id] = u.ilhas[id] || { cons: [], coleta: Date.now(), banco: 0, temp: 0, festa: 0 }; };
const rendaH = (u, id) => item(id).preco * (0.0002 + estI(u, id).cons.reduce((s, c) => s + CONS.find(x => x.id === c).r, 0));
const pendI = (u, id) => (estI(u, id).banco || 0) + rendaH(u, id) * Math.min(24, (Date.now() - estI(u, id).coleta) / H);
const acumI = (u, id) => { const e = estI(u, id); e.banco = pendI(u, id); e.coleta = Date.now(); return e; };

function telaIlha(nome, d, G) {
  const u = G.shizukiUser(G.sender), l = minhas(u), T = '🏝️ ┈ 𝐌𝐈𝐍𝐇𝐀 𝐈𝐋𝐇𝐀 ┈ 🏝️';
  if (!l.length) return [T, '┆', '┆ 😢 Você ainda não tem ilha.', '┆ 🛒 *!comprarloja* ➜ 2️⃣ Ilhas'];
  d.i = (((d.i || 0) % l.length) + l.length) % l.length;
  const id = l[d.i], it = item(id), e = estI(u, id);
  if (nome === 'construir') return ['🏗️ ┈ 𝐎𝐁𝐑𝐀𝐒 ┈ 🏗️', '┆', '┆ ' + it.emoji + ' ' + it.nome, '┆ 💵 ' + R(u.reais), '┆', ...CONS.map((c, k) => '┆ ' + N(k + 1) + ' ' + c.e + ' ' + c.n + ' · ' + (e.cons.includes(c.id) ? '✅ pronto' : R(it.preco * c.c))), '┆', '┆ ' + N(0) + ' Voltar'];
  const obras = e.cons.map(c => CONS.find(x => x.id === c).e).join(' ') || 'nenhuma';
  return [T, '┆', '┆ ' + it.emoji + ' *' + it.nome + '* (' + (d.i + 1) + '/' + l.length + ')', '┆ 🏗️ Obras: ' + obras, '┆ 📈 Renda: ' + R(rendaH(u, id)) + '/h', '┆ 💰 A coletar: ' + R(pendI(u, id)), '┆', '┆ ' + N(1) + ' 🏗️ Construir', '┆ ' + N(2) + ' 🏖️ Alugar temporada', '┆ ' + N(3) + ' 🎉 Dar festa', '┆ ' + N(4) + ' 💰 Coletar renda', '┆ ' + N(5) + ' ⏭️ Próxima ilha'];
}
function agirIlha(nome, n, d, G) {
  const u = G.shizukiUser(G.sender), l = minhas(u);
  if (!l.length) return null;
  const id = l[(((d.i || 0) % l.length) + l.length) % l.length], it = item(id), e = estI(u, id);
  const salva = a => { G.salvarShizuki(G.sender, u); return a; };
  if (nome === 'construir') {
    if (n === 0) return ['ilha', d];
    const c = CONS[n - 1];
    if (!c) return null;
    if (e.cons.includes(c.id)) return ['construir', d, '✅ Já está pronto!'];
    const custo = Math.floor(it.preco * c.c);
    if (u.reais < custo) return ['construir', d, '💸 Faltam ' + R(custo - u.reais)];
    acumI(u, id); u.reais -= custo; e.cons.push(c.id);
    return ['construir', d, salva('🏗️ ' + c.e + ' ' + c.n + ' construído!')];
  }
  if (n === 1) return ['construir', d];
  if (n === 5) return ['ilha', { i: (d.i || 0) + 1 }];
  if (n === 2) {
    if (!e.cons.length) return ['ilha', d, '🏗️ Construa algo antes de alugar.'];
    const w = e.temp + 6 * H - Date.now();
    if (w > 0) return ['ilha', d, '⏳ Hóspedes na ilha. Volte em ' + Math.ceil(w / MIN) + ' min.'];
    const g = Math.floor(it.preco * 0.004 * (1 + 0.5 * e.cons.length));
    u.reais += g; e.temp = Date.now();
    return ['ilha', d, salva('🏖️ Temporada alugada! +' + R(g))];
  }
  if (n === 3) {
    const w = e.festa + 30 * MIN - Date.now(), custo = Math.floor(it.preco * 0.003);
    if (w > 0) return ['ilha', d, '⏳ A ilha está se recuperando. Volte em ' + Math.ceil(w / MIN) + ' min.'];
    if (u.reais < custo) return ['ilha', d, '💸 A festa custa ' + R(custo)];
    const volta = Math.floor(custo * (0.6 + Math.random() * 0.8));
    u.reais += volta - custo; e.festa = Date.now();
    const db = lerDB(), c = db.contas[key(G.sender)];
    let fama = '';
    if (c) { c.fama = (c.fama || 0) + 1; salvarDB(db); fama = ' 📸 +1 de fama!'; }
    return ['ilha', d, salva(sorte(FESTAS) + ' Custo ' + R(custo) + ', ingressos ' + R(volta) + '.' + fama)];
  }
  if (n === 4) {
    acumI(u, id);
    const v = Math.floor(e.banco);
    if (v < 1) return ['ilha', d, '📭 Nada pra coletar ainda.'];
    u.reais += v; e.banco = 0;
    return ['ilha', d, salva('💰 Coletado: +' + R(v))];
  }
  return null;
}

// ═══ INSTA ═══
const seguidores = (db, k) => Object.values(db.contas).filter(c => c.sig.includes(k)).length;
const curtidas = (db, k) => db.posts.filter(p => p.k === k).reduce((s, p) => s + p.likes.length, 0);
const feedDe = (db, k, c) => db.posts.filter(p => p.k === k || c.sig.includes(p.k)).slice().reverse();
const limpa = t => String(t).replace(/https?:\/\/\S+/gi, '[link]').trim().slice(0, 200);
const publicar = (db, c, k, t, tipo, alvo) => {
  c.ult = Date.now();
  db.posts.push({ id: Date.now(), k, t, ts: Date.now(), likes: [], tipo, alvo });
  if (db.posts.length > 300) db.posts.splice(0, db.posts.length - 300);
};
const TI = '📸 ┈ 𝐒𝐇𝐈𝐙𝐔𝐆𝐑𝐀𝐌 ┈ 📸';

function telaInsta(nome, d, G) {
  const db = lerDB(), k = key(G.sender), c = db.contas[k];
  if (nome === 'criar' || !c) return [TI, '┆', '┆ 👋 Crie sua conta!', '┆ ✍️ Responda esta mensagem com o', '┆ usuário que quer (3 a 16 letras,', '┆ números, ponto ou _).', '┆ Ex: _nick.dev_'];
  const quem = x => db.contas[x]?.user || x;
  if (nome === 'home') return [TI, '┆', '┆ 👤 *@' + c.user + '*', '┆ 👥 ' + seguidores(db, k) + ' seguidores · ' + c.sig.length + ' seguindo', '┆ 🖼️ ' + db.posts.filter(p => p.k === k).length + ' posts', '┆', '┆ ' + N(1) + ' 📰 Feed', '┆ ' + N(2) + ' ✍️ Postar', '┆ ' + N(3) + ' 🔥 Fofoca', '┆ ' + N(4) + ' 🔎 Descobrir', '┆ ' + N(5) + ' 👤 Meu perfil'];
  if (nome === 'feed') {
    const P = pag(feedDe(db, k, c), d.p);
    const corpo = P.it.length ? P.it.flatMap((p, i) => ['┆ ' + N(i + 1) + ' *' + (p.tipo === 'fofoca' ? '🔥 @' + quem(p.k) + ' sobre @' + quem(p.alvo) : '@' + quem(p.k)) + '* · ' + ago(p.ts), '┆    ' + p.t, '┆    ❤️ ' + p.likes.length]) : ['┆ 📭 Nada por aqui.', '┆ Siga gente em 🔎 Descobrir!'];
    return ['📰 ┈ 𝐅𝐄𝐄𝐃 ' + (P.p + 1) + '/' + P.tot + ' ┈ 📰', '┆', ...corpo, '┆', '┆ ❤️ Curtir: ' + N(1) + N(2) + N(3), '┆ ' + N(4) + ' ▶️  ' + N(5) + ' ◀️  ' + N(0) + ' 🔙'];
  }
  if (nome === 'postar') return ['✍️ ┈ 𝐏𝐎𝐒𝐓𝐀𝐑 ┈ ✍️', '┆', '┆ ' + N(1) + ' 📝 Escrever', '┆ ' + N(2) + ' 🌴 Flex de viagem', '┆ ' + N(3) + ' 💎 Flex de patrimônio', '┆ ' + N(0) + ' 🔙 Voltar'];
  if (nome === 'postartxt') return ['📝 ┈ 𝐍𝐎𝐕𝐎 𝐏𝐎𝐒𝐓 ┈ 📝', '┆', '┆ ✍️ Responda esta mensagem com', '┆ o texto (até 200 caracteres).'];
  if (nome === 'fofoca') return ['🔥 ┈ 𝐅𝐎𝐅𝐎𝐂𝐀 ┈ 🔥', '┆', '┆ 🗣️ Responda esta mensagem', '┆ *marcando a pessoa* e contando', '┆ a fofoca.', '┆ Ex: @fulano furou a fila', '┆', '┆ 💸 Custa R$ 100'];
  if (nome === 'usuario') return ['🏷️ ┈ 𝐍𝐎𝐕𝐎 @ ┈ 🏷️', '┆', '┆ ✍️ Responda esta mensagem com', '┆ o novo usuário (3 a 16 letras,', '┆ números, ponto ou _).', '┆ ⏳ Só 1 troca a cada 24 h.'];
  if (nome === 'bio') return ['✏️ ┈ 𝐁𝐈𝐎 ┈ ✏️', '┆', '┆ ✍️ Responda esta mensagem com', '┆ a sua nova bio (até 60 letras).'];
  if (nome === 'achar') {
    const lista = Object.entries(db.contas).filter(([x]) => x !== k).sort((a, b) => seguidores(db, b[0]) - seguidores(db, a[0]));
    const P = pag(lista, d.p);
    const corpo = P.it.length ? P.it.map(([x, a], i) => '┆ ' + N(i + 1) + ' @' + a.user + ' · 👥 ' + seguidores(db, x) + (c.sig.includes(x) ? ' ✅ seguindo' : '')) : ['┆ 📭 Ninguém por aqui ainda.'];
    return ['🔎 ┈ 𝐃𝐄𝐒𝐂𝐎𝐁𝐑𝐈𝐑 ' + (P.p + 1) + '/' + P.tot + ' ┈ 🔎', '┆', ...corpo, '┆', '┆ _Número = seguir ou deixar de seguir_', '┆ ' + N(4) + ' ▶️  ' + N(5) + ' ◀️  ' + N(0) + ' 🔙'];
  }
  const w = (c.patro || 0) + 3 * H - Date.now();
  return ['👤 ┈ 𝐏𝐄𝐑𝐅𝐈𝐋 ┈ 👤', '┆', '┆ *@' + c.user + '*', '┆ 💬 ' + (c.bio || '_sem bio_'), '┆ 👥 ' + seguidores(db, k) + ' · ❤️ ' + curtidas(db, k) + ' · 🔥 fama ' + (c.fama || 0), '┆ 💼 Patrocínio: ' + (w > 0 ? 'em ' + Math.ceil(w / MIN) + ' min' : '✅ pronto'), '┆', '┆ ' + N(1) + ' 💼 Receber patrocínio', '┆ ' + N(2) + ' ✏️ Mudar bio', '┆ ' + N(3) + ' 🔙 Voltar', '┆ ' + N(4) + ' 🏷️ Mudar @usuário'];
}
async function agirInsta(nome, n, d, G) {
  const db = lerDB(), k = key(G.sender), c = db.contas[k];
  const salva = a => { salvarDB(db); return a; };
  if (nome === 'criar') {
    if (c) return ['home', {}];
    const user = String(n).toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{3,16}$/.test(user)) return ['criar', {}, '⚠️ Usuário inválido.'];
    if (Object.values(db.contas).some(x => x.user === user)) return ['criar', {}, '😕 Esse usuário já existe.'];
    db.contas[k] = { jid: G.sender, user, bio: '', sig: [], fama: 0, patro: 0, ult: 0, criada: Date.now() };
    return ['home', {}, salva('🎉 Conta @' + user + ' criada!')];
  }
  if (!c) return ['criar', {}];
  const u = G.shizukiUser(G.sender), quem = x => db.contas[x]?.user || x;
  if (nome === 'home') return { 1: ['feed', { p: 0 }], 2: ['postar', {}], 3: ['fofoca', {}], 4: ['achar', { p: 0 }], 5: ['perfil', {}] }[n] || null;
  if (nome === 'feed') {
    if (n === 0) return ['home', {}];
    if (n >= 4) return ['feed', { p: (d.p || 0) + (n === 4 ? 1 : -1) }];
    const P = pag(feedDe(db, k, c), d.p), post = P.it[n - 1];
    if (!post) return null;
    if (post.likes.includes(k)) return ['feed', { p: P.p }, '❤️ Você já curtiu!'];
    post.likes.push(k);
    return ['feed', { p: P.p }, salva('❤️ Curtiu o post de @' + quem(post.k))];
  }
  if (nome === 'postar') {
    if (n === 0) return ['home', {}];
    if (n === 1) return ['postartxt', {}];
    if (Date.now() - (c.ult || 0) < 60000) return ['postar', {}, '⏳ Espere 1 min entre posts.'];
    let txt;
    if (n === 2) {
      const l = (u.lembrancas || []).slice(-1)[0];
      if (!l) return ['postar', {}, '🧳 Você ainda não viajou. Use *!viagens*.'];
      txt = '✈️ Curtindo as férias! Última parada: ' + l;
    } else if (n === 3) {
      const x = ITENS.filter(i => tem(u, i.id)).sort((a, b) => b.preco - a.preco)[0];
      if (!x) return ['postar', {}, '💼 Nada pra mostrar. Visite *!comprarloja*.'];
      txt = '💎 Mais um dia com meu ' + x.emoji + ' ' + x.nome + ' (' + R(x.preco) + ')';
    } else return null;
    publicar(db, c, k, txt, 'flex');
    return ['home', {}, salva('📸 Post publicado!')];
  }
  if (nome === 'postartxt') {
    if (Date.now() - (c.ult || 0) < 60000) return ['postar', {}, '⏳ Espere 1 min entre posts.'];
    const t = limpa(n);
    if (t.length < 2) return ['postartxt', {}, '⚠️ Texto muito curto.'];
    publicar(db, c, k, t, 'texto');
    return ['home', {}, salva('📸 Post publicado!')];
  }
  if (nome === 'fofoca') {
    const alvo = G.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!alvo || key(alvo) === k) return ['fofoca', {}, '⚠️ Marque *outra* pessoa na mensagem.'];
    const t = limpa(String(n).replace(/@\d+/g, ''));
    if (t.length < 3) return ['fofoca', {}, '⚠️ Conte a fofoca!'];
    const w = (c.ultF || 0) + 10 * MIN - Date.now();
    if (w > 0) return ['home', {}, '⏳ Fofoca de novo só em ' + Math.ceil(w / MIN) + ' min.'];
    if (u.reais < 100) return ['home', {}, '💸 A fofoca custa R$ 100.'];
    u.reais -= 100; G.salvarShizuki(G.sender, u);
    c.ultF = Date.now();
    publicar(db, c, k, t, 'fofoca', key(alvo));
    await G.sock.sendMessage(G.from, { text: '🔥 *FOFOCA NO SHIZUGRAM* 🔥\n\n@' + c.user + ' postou sobre @' + key(alvo) + ':\n\n“' + t + '”', mentions: [alvo] }, { quoted: G.msg });
    return ['home', {}, salva('🔥 Fofoca publicada!')];
  }
  if (nome === 'achar') {
    if (n === 0) return ['home', {}];
    if (n >= 4) return ['achar', { p: (d.p || 0) + (n === 4 ? 1 : -1) }];
    const lista = Object.entries(db.contas).filter(([x]) => x !== k).sort((a, b) => seguidores(db, b[0]) - seguidores(db, a[0]));
    const P = pag(lista, d.p), alvo = P.it[n - 1];
    if (!alvo) return null;
    const seg = c.sig.includes(alvo[0]);
    c.sig = seg ? c.sig.filter(x => x !== alvo[0]) : [...c.sig, alvo[0]];
    return ['achar', { p: P.p }, salva((seg ? '➖ Deixou de seguir @' : '➕ Agora você segue @') + alvo[1].user)];
  }
  if (nome === 'perfil') {
    if (n === 4) return ['usuario', {}];
    if (n === 3) return ['home', {}];
    if (n === 2) return ['bio', {}];
    if (n === 1) {
      const w = (c.patro || 0) + 3 * H - Date.now();
      if (w > 0) return ['perfil', {}, '⏳ Próximo patrocínio em ' + Math.ceil(w / MIN) + ' min.'];
      const pay = Math.min(seguidores(db, k), 10000) * 20 + curtidas(db, k) * 5 + (c.fama || 0) * 100;
      if (pay < 1) return ['perfil', {}, '📉 Sem seguidores ainda. Poste e siga gente!'];
      u.reais += pay; G.salvarShizuki(G.sender, u); c.patro = Date.now();
      return ['perfil', {}, salva('💼 Patrocínio recebido: +' + R(pay))];
    }
    return null;
  }
  if (nome === 'usuario') {
    const w = (c.ultU || 0) + 24 * H - Date.now();
    if (w > 0) return ['perfil', {}, '⏳ Você só pode trocar o @ de novo em ' + Math.ceil(w / MIN) + ' min.'];
    const user = String(n).toLowerCase().replace(/^@/, '').trim();
    if (!/^[a-z0-9._]{3,16}$/.test(user)) return ['usuario', {}, '⚠️ Usuário inválido.'];
    if (Object.values(db.contas).some(x => x.user === user)) return ['usuario', {}, '😕 Esse usuário já existe.'];
    c.user = user; c.ultU = Date.now();
    return ['perfil', {}, salva('🏷️ Agora você é @' + user)];
  }
  if (nome === 'bio') { c.bio = limpa(n).slice(0, 60); return ['perfil', {}, salva('✏️ Bio atualizada!')]; }
  return null;
}

// ═══ MUSEU ═══
const M = (f, nome, cidade, preco, fato) => ({ f, nome, cidade, preco, fato });
const MUSEUS = [
  M('🇫🇷', 'Louvre', 'Paris', 3000, 'Abriga a Mona Lisa, de Leonardo da Vinci.'),
  M('🇬🇧', 'Museu Britânico', 'Londres', 2500, 'Guarda a Pedra de Roseta, que ajudou a decifrar os hieróglifos.'),
  M('🇪🇸', 'Museu do Prado', 'Madri', 2200, 'É a casa de As Meninas, de Velázquez.'),
  M('🇪🇸', 'Guggenheim Bilbao', 'Bilbao', 2200, 'O prédio de titânio foi projetado por Frank Gehry.'),
  M('🇮🇹', 'Galeria Uffizi', 'Florença', 2200, 'Expõe O Nascimento de Vênus, de Botticelli.'),
  M('🇻🇦', 'Museus do Vaticano', 'Vaticano', 2800, 'O roteiro termina na Capela Sistina, pintada por Michelangelo.'),
  M('🇳🇱', 'Rijksmuseum', 'Amsterdã', 2200, 'Abriga A Ronda Noturna, de Rembrandt.'),
  M('🇳🇱', 'Museu Van Gogh', 'Amsterdã', 2000, 'Tem a maior coleção do mundo de obras de Van Gogh.'),
  M('🇷🇺', 'Hermitage', 'São Petersburgo', 2500, 'Nasceu no século XVIII, com a coleção de Catarina, a Grande.'),
  M('🇺🇸', 'Metropolitan (Met)', 'Nova York', 3000, 'É um dos maiores museus de arte do mundo.'),
  M('🇺🇸', 'MoMA', 'Nova York', 2800, 'Guarda A Noite Estrelada, de Van Gogh.'),
  M('🇪🇬', 'Museu Egípcio', 'Cairo', 1800, 'Reúne relíquias do Egito Antigo.'),
  M('🇲🇽', 'Museu de Antropologia', 'Cidade do México', 1500, 'Exibe a Pedra do Sol, ligada ao calendário asteca.'),
  M('🇨🇳', 'Museu do Palácio', 'Pequim', 2000, 'Fica na antiga Cidade Proibida, palácio dos imperadores.'),
  M('🇯🇵', 'Museu Nacional de Tóquio', 'Tóquio', 2000, 'É o museu mais antigo do Japão.'),
  M('🇬🇷', 'Museu da Acrópole', 'Atenas', 1800, 'Mostra peças do Partenon.'),
  M('🇧🇷', 'MASP', 'São Paulo', 800, 'Tem o famoso vão livre na Avenida Paulista.'),
  M('🇧🇷', 'Museu do Amanhã', 'Rio de Janeiro', 700, 'Na Praça Mauá, com arquitetura de Santiago Calatrava.')
];
const EXPO = ['anel', 'perfume', 'bolsa', 'relogio', 'trofeu', 'colar', 'quadro', 'coroa', 'diamante', 'ovo', 'meteorito'];
const TITULOS = [[0, '🧳 Turista'], [3, '🧐 Curioso'], [6, '🎨 Apreciador'], [10, '🖌️ Crítico de Arte'], [18, '🏆 Curador Mundial']];
const estM = u => u.museu = u.museu || { expostos: [], coleta: Date.now(), banco: 0, visitados: {}, visitas: 0 };
const titulo = m => [...TITULOS].reverse().find(t => Object.keys(m.visitados).length >= t[0])[1];
const pecas = u => estM(u).expostos.filter(id => tem(u, id));
const rendaM = u => pecas(u).reduce((s, id) => s + item(id).preco * 0.0004, 0) + (u.lembrancas || []).length * 100;
const pendM = u => estM(u).banco + rendaM(u) * Math.min(12, (Date.now() - estM(u).coleta) / H);
const acumM = u => { const m = estM(u); m.banco = pendM(u); m.coleta = Date.now(); return m; };
const TM = '🏛️ ┈┈ 𝐌𝐔𝐒𝐄𝐔𝐒 ┈┈ 🏛️';

function telaMuseu(nome, d, G) {
  const u = G.shizukiUser(G.sender), m = estM(u);
  if (nome === 'mundo') {
    const P = pag(MUSEUS, d.p);
    return ['🌍 ┈ 𝐌𝐔𝐒𝐄𝐔𝐒 𝐃𝐎 𝐌𝐔𝐍𝐃𝐎 ' + (P.p + 1) + '/' + P.tot + ' ┈ 🌍', '┆', ...P.it.map((x, i) => '┆ ' + N(i + 1) + ' ' + x.f + ' ' + x.nome + ' · ' + x.cidade + ' · ' + (m.visitados[x.nome] ? '✅' : R(x.preco))), '┆', '┆ ' + N(4) + ' ▶️  ' + N(5) + ' ◀️  ' + N(0) + ' 🔙'];
  }
  if (nome === 'meu') {
    const ps = pecas(u);
    return ['🖼️ ┈ 𝐌𝐄𝐔 𝐌𝐔𝐒𝐄𝐔 ┈ 🖼️', '┆', ...(ps.length ? ps.map(id => '┆ ' + item(id).emoji + ' ' + item(id).nome) : ['┆ 📭 Nenhuma peça exposta']), '┆ 🎁 Souvenirs: ' + (u.lembrancas || []).length, '┆ 📈 Bilheteria: ' + R(rendaM(u)) + '/h', '┆ 💰 A coletar: ' + R(pendM(u)), '┆', '┆ ' + N(1) + ' ➕ Expor peça (' + ps.length + '/6)', '┆ ' + N(2) + ' 🗑️ Guardar tudo', '┆ ' + N(3) + ' 💰 Coletar bilheteria', '┆ ' + N(0) + ' 🔙 Voltar'];
  }
  if (nome === 'expor') {
    const P = pag(EXPO.filter(id => tem(u, id) && !m.expostos.includes(id)), d.p);
    return ['➕ ┈ 𝐄𝐗𝐏𝐎𝐑 ┈ ➕', '┆', ...(P.it.length ? P.it.map((id, i) => '┆ ' + N(i + 1) + ' ' + item(id).emoji + ' ' + item(id).nome) : ['┆ 📭 Sem peças de luxo livres.', '┆ 🛒 Veja *!comprarloja* ➜ 3️⃣']), '┆', '┆ ' + N(4) + ' ▶️  ' + N(5) + ' ◀️  ' + N(0) + ' 🔙'];
  }
  return [TM, '┆', '┆ ' + titulo(m), '┆ 🌍 Visitados: ' + Object.keys(m.visitados).length + '/' + MUSEUS.length, '┆ 🖼️ Meu museu: ' + pecas(u).length + ' peças', '┆', '┆ ' + N(1) + ' 🌍 Visitar museus do mundo', '┆ ' + N(2) + ' 🖼️ Meu museu', '┆ ' + N(3) + ' 💰 Coletar bilheteria', '┆', '┆ _Visite um amigo: !museu @pessoa_'];
}
function agirMuseu(nome, n, d, G) {
  const u = G.shizukiUser(G.sender), m = estM(u);
  const salva = a => { G.salvarShizuki(G.sender, u); return a; };
  const coletar = () => { acumM(u); const v = Math.floor(m.banco); if (v < 1) return '📭 Sem bilheteria agora.'; u.reais += v; m.banco = 0; return salva('💰 Bilheteria: +' + R(v)); };
  if (nome === 'home') {
    if (n === 1) return ['mundo', { p: 0 }];
    if (n === 2) return ['meu', {}];
    if (n === 3) return ['home', {}, coletar()];
    return null;
  }
  if (nome === 'mundo') {
    if (n === 0) return ['home', {}];
    if (n >= 4) return ['mundo', { p: (d.p || 0) + (n === 4 ? 1 : -1) }];
    const P = pag(MUSEUS, d.p), x = P.it[n - 1];
    if (!x) return null;
    if (m.visitados[x.nome]) return ['mundo', { p: P.p }, '🎓 Você já conhece! ' + x.fato];
    if (u.reais < x.preco) return ['mundo', { p: P.p }, '💸 Ingresso: ' + R(x.preco)];
    u.reais -= x.preco; m.visitados[x.nome] = Date.now();
    u.lembrancas = [...new Set([...(u.lembrancas || []), '🏛️ ' + x.nome])];
    return ['mundo', { p: P.p }, salva('🏛️ ' + x.nome + ' (' + x.cidade + ')\n┆ 💡 ' + x.fato + '\n┆ 🎁 Souvenir guardado!')];
  }
  if (nome === 'meu') {
    if (n === 0) return ['home', {}];
    if (n === 1) return ['expor', { p: 0 }];
    if (n === 2) { acumM(u); m.expostos = []; return ['meu', {}, salva('🗑️ Peças guardadas.')]; }
    if (n === 3) return ['meu', {}, coletar()];
    return null;
  }
  if (nome === 'expor') {
    if (n === 0) return ['meu', {}];
    if (n >= 4) return ['expor', { p: (d.p || 0) + (n === 4 ? 1 : -1) }];
    const P = pag(EXPO.filter(id => tem(u, id) && !m.expostos.includes(id)), d.p), id = P.it[n - 1];
    if (!id) return null;
    if (pecas(u).length >= 6) return ['expor', { p: P.p }, '🚫 Museu lotado (6 peças).'];
    acumM(u); m.expostos.push(id);
    return ['expor', { p: 0 }, salva('🖼️ ' + item(id).nome + ' exposto!')];
  }
  return null;
}

// ═══ MOTOR ═══
const MOD = { ilha: { tela: telaIlha, agir: agirIlha }, insta: { tela: telaInsta, agir: agirInsta }, museu: { tela: telaMuseu, agir: agirMuseu } };
const LIVRE = new Set(['criar', 'postartxt', 'fofoca', 'bio', 'usuario']);

async function enviar(G, mod, nome, d = {}, aviso) {
  const l = MOD[mod].tela(nome, d, G);
  if (aviso) l.splice(1, 0, aviso);
  const env = await G.sock.sendMessage(G.from, { text: l.join('\n'), mentions: [G.sender] }, { quoted: G.msg });
  estados.set(env.key.id, { mod, nome, d, dono: key(G.sender), exp: Date.now() + 5 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now()) estados.delete(k);
}

export async function tratarLuxo3(sock, msg, from, sender, text, stanzaId, deps) {
  const st = stanzaId && estados.get(stanzaId);
  if (!st || st.dono !== key(sender) || st.exp < Date.now()) return false;
  const t = String(text || '').trim(), livre = LIVRE.has(st.nome);
  if (livre ? (!t || t.startsWith('!')) : !/^[0-5]$/.test(t)) return false;
  const G = { sock, msg, from, sender, ...deps };
  const res = await MOD[st.mod].agir(st.nome, livre ? t : Number(t), st.d, G);
  if (!res) return false;
  estados.delete(stanzaId);
  await enviar(G, st.mod, ...res);
  return true;
}

export const ilhaCmd = G => enviar(G, 'ilha', 'ilha', { i: 0 });

export async function instaCmd(G) {
  const db = lerDB(), k = key(G.sender), c = db.contas[k];
  const alvo = G.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if (String(G.args?.[0]).toLowerCase() === 'seguir' && alvo) {
    const o = db.contas[key(alvo)];
    const dizer = text => G.sock.sendMessage(G.from, { text }, { quoted: G.msg });
    if (!c) return dizer('📸 Crie sua conta primeiro: *!insta*');
    if (!o || key(alvo) === k) return dizer('😕 Essa pessoa não tem conta no Shizugram.');
    const seg = c.sig.includes(key(alvo));
    c.sig = seg ? c.sig.filter(x => x !== key(alvo)) : [...c.sig, key(alvo)];
    salvarDB(db);
    return dizer((seg ? '➖ Deixou de seguir @' : '➕ Agora você segue @') + o.user);
  }
  return enviar(G, 'insta', c ? 'home' : 'criar', {});
}

export async function museuCmd(G) {
  const alvo = G.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  if (!alvo) return enviar(G, 'museu', 'home', {});
  const dizer = (text, mentions) => G.sock.sendMessage(G.from, { text, mentions }, { quoted: G.msg });
  if (key(alvo) === key(G.sender)) return enviar(G, 'museu', 'meu', {});
  const o = G.shizukiUser(alvo), u = G.shizukiUser(G.sender), ps = pecas(o), sv = o.lembrancas || [];
  if (!ps.length && !sv.length) return dizer('🏛️ O museu de @' + key(alvo) + ' está vazio.', [alvo]);
  u.visMuseu = u.visMuseu || {};
  const w = (u.visMuseu[key(alvo)] || 0) + H - Date.now();
  if (w > 0) return dizer('⏳ Você já visitou. Volte em ' + Math.ceil(w / MIN) + ' min.');
  if (u.reais < 500) return dizer('💸 O ingresso custa R$ 500.');
  u.reais -= 500; o.reais += 500; estM(o).visitas++; u.visMuseu[key(alvo)] = Date.now();
  G.salvarShizuki(G.sender, u); G.salvarShizuki(alvo, o);
  const l = ['🏛️ ┈ 𝐌𝐔𝐒𝐄𝐔 𝐃𝐄 @' + key(alvo) + ' ┈ 🏛️', '┆', ...ps.map(id => '┆ ' + item(id).emoji + ' ' + item(id).nome), '┆ 🎁 ' + sv.length + ' souvenirs de viagem', '┆', '┆ 🎟️ Ingresso pago: R$ 500'];
  return dizer(l.join('\n'), [alvo]);
}
