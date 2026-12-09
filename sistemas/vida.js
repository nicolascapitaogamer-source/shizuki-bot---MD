const MIN = 60000;
const NUM = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
const barra = (v, m) => '▰'.repeat(v) + '▱'.repeat(m - v);
const PAG = 3;

const CASAS = [
  { id: 'barraco', nome: 'Barraco', emoji: '🏚️', preco: 500, aluguel: 50, bonus: 5, desc: 'Teto de zinco e muito sonho.' },
  { id: 'kitnet', nome: 'Kitnet', emoji: '🚪', preco: 1200, aluguel: 120, bonus: 8, desc: 'Um cômodo só, mas com chuveiro quente.' },
  { id: 'simples', nome: 'Casa Simples', emoji: '🏠', preco: 2000, aluguel: 200, bonus: 10, desc: 'Pequena, mas é sua.' },
  { id: 'sobrado', nome: 'Sobrado', emoji: '🏘️', preco: 3500, aluguel: 350, bonus: 13, desc: 'Dois andares e escada que range.' },
  { id: 'media', nome: 'Casa Média', emoji: '🏡', preco: 5000, aluguel: 500, bonus: 15, desc: 'Quintal, garagem e vizinhos curiosos.' },
  { id: 'cobertura', nome: 'Cobertura', emoji: '🌇', preco: 9000, aluguel: 900, bonus: 20, desc: 'Vista da cidade inteira.' },
  { id: 'mansao', nome: 'Mansão', emoji: '🏛️', preco: 15000, aluguel: 1500, bonus: 25, desc: 'Portão eletrônico e cara de rico.' },
  { id: 'castelo', nome: 'Castelo', emoji: '🏯', preco: 30000, aluguel: 3000, bonus: 32, desc: 'Muralha, ponte e fosso.' },
  { id: 'palacio', nome: 'Palácio', emoji: '🏰', preco: 50000, aluguel: 5000, bonus: 40, desc: 'Só os maiores da cidade moram aqui.' }
];
export const DECOR = [
  { id: 'jardim', e: '🌳', n: 'Jardim', preco: 800, fx: 'sonhos +5%', sonho: 0.05 },
  { id: 'jogos', e: '🎮', n: 'Sala de jogos', preco: 1500, fx: 'visual da casa' },
  { id: 'piscina', e: '🏊', n: 'Piscina', preco: 4000, fx: 'visual da casa' },
  { id: 'alarme', e: '🔒', n: 'Alarme', preco: 1000, fx: 'assalto no sono -6%', seg: 0.06 },
  { id: 'teatro', e: '📺', n: 'Home theater', preco: 2500, fx: 'sonhos +10%', sonho: 0.10 },
  { id: 'churrasqueira', e: '🍖', n: 'Churrasqueira', preco: 1200, fx: 'visual da casa' },
  { id: 'camaking', e: '🛏️', n: 'Cama king', preco: 1800, fx: 'energia do sono +10', en: 10 },
  { id: 'academia', e: '🏋️', n: 'Academia', preco: 3000, fx: 'energia do sono +5', en: 5 },
  { id: 'garagem', e: '🚗', n: 'Garagem', preco: 2000, fx: 'assalto no sono -2%', seg: 0.02 },
  { id: 'lareira', e: '🔥', n: 'Lareira', preco: 1500, fx: 'energia do sono +5', en: 5 },
  { id: 'sinuca', e: '🎱', n: 'Mesa de sinuca', preco: 2200, fx: 'visual da casa' },
  { id: 'observatorio', e: '🌌', n: 'Observatório', preco: 5000, fx: 'sonhos +10%', sonho: 0.10 }
];

const FR = {
  vitrine: { a: t => '╭━━━〔 ' + t + ' 〕━━━╮', s: '┃ ', b: '╰━━━━━━━━━━━━━━━━━━━━━━━━╯' },
  ficha: { a: t => '┏━━━〔 ' + t + ' 〕━━━┓', s: '┃ ', b: '┗━━━━━━━━━━━━━━━━━━━━━━━┛' },
  minha: { a: t => '╔═══〔 ' + t + ' 〕═══╗', s: '║ ', b: '╚═══════════════════════╝' },
  decor: { a: t => '◈━━━〔 ' + t + ' 〕━━━◈', s: '❖ ', b: '◈━━━━━━━━━━━━━━━━━━━━━━━◈' }
};
const box = (tp, t, l) => { const f = FR[tp]; const e = f.s.trimEnd(); return [f.a(t), e, ...l.map(x => f.s + x), e, f.b].join('\n'); };
const achar = s => { const k = norm(s); if (!k) return null; return CASAS.find(c => c.id === k || norm(c.nome) === k) || null; };
const resto = ms => { const m = Math.max(1, Math.ceil(ms / MIN)); return m >= 1440 ? Math.floor(m / 1440) + 'd ' + Math.floor((m % 1440) / 60) + 'h' : m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'min' : m + ' min'; };

// casa em uso: a sua, ou a do cônjuge
export function resolverCasa(u, getU) {
  let k = u.casa;
  if (k && !k.permanente && k.expira && Date.now() >= k.expira) { delete u.casa; k = null; }
  if (k) { const c = CASAS.find(x => x.id === k.tipo); if (c) return { c, k, perm: !!k.permanente, owner: u, ownerJid: null, conj: false }; }
  if (u.casado && getU) {
    let p = null; try { p = getU(u.casado); } catch (e) {}
    const pk = p && p.casa;
    if (pk && (pk.permanente || (pk.expira && Date.now() < pk.expira))) {
      const c = CASAS.find(x => x.id === pk.tipo);
      if (c) return { c, k: pk, perm: !!pk.permanente, owner: p, ownerJid: u.casado, conj: true };
    }
  }
  return null;
}
export function efeitosCasa(k) {
  const r = { en: 0, sonho: 0, seg: 0 };
  for (const id of ((k && k.decor) || [])) { const d = DECOR.find(x => x.id === id); if (d) { r.en += d.en || 0; r.sonho += d.sonho || 0; r.seg += d.seg || 0; } }
  return r;
}
export function bonusCasa(u, getU) { const cs = resolverCasa(u, getU); return cs ? cs.c.bonus : 0; }
globalThis.__bonusCasa = bonusCasa;

const custoReforma = (c, nivel) => Math.round(c.preco * 0.15 * (nivel + 1));
const valorVenda = c => Math.floor(c.preco * 0.6);

function render(tela, u, d, av, G) {
  const A = av ? [av, ''] : [];
  const cs = resolverCasa(u, G);
  const rodape = ['', 'Marque esta mensagem e', 'responda só o número:', '⏳ _Você tem 3 minutos._'];

  if (tela === 'vitrine') {
    const tot = Math.ceil(CASAS.length / PAG);
    const p = Math.max(0, Math.min(tot - 1, d.p || 0));
    const l = [...A, '💰 Saldo: *' + R(u.reais) + '*',
      cs ? '🏷️ Você mora: ' + cs.c.emoji + ' *' + cs.c.nome + '*' + (cs.conj ? ' _(do cônjuge)_' : cs.perm ? '' : ' _(alugada)_') : '🏷️ Você *não tem casa* ainda',
      '📄 Página ' + (p + 1) + '/' + tot, ''];
    CASAS.slice(p * PAG, p * PAG + PAG).forEach((c, i) => {
      const own = cs && !cs.conj && cs.c.id === c.id;
      const tag = own ? '🏷️ _Sua casa atual_' : (u.reais >= c.preco ? '✅ _Você pode comprar_' : '💸 _Faltam ' + R(c.preco - u.reais) + '_');
      l.push(NUM[i] + ' ' + c.emoji + ' *' + c.nome + '*', '    💵 ' + R(c.preco) + ' • 🔑 ' + R(c.aluguel) + '/7d • ✨ +' + c.bonus + '%', '    ' + tag, '');
    });
    if (p < tot - 1) l.push(NUM[3] + ' ➡️ *Próxima*');
    if (p > 0) l.push(NUM[4] + ' ⬅️ *Anterior*');
    return { tp: 'vitrine', t: '🏠 𝐕𝐈𝐓𝐑𝐈𝐍𝐄 𝐃𝐄 𝐂𝐀𝐒𝐀𝐒', l: [...l, ...rodape], d: { p } };
  }
  if (tela === 'ficha') {
    const c = CASAS.find(x => x.id === d.id);
    const l = [...A, c.emoji + ' *' + c.nome + '*', '_' + c.desc + '_', '',
      '💵 Compra: *' + R(c.preco) + '*', '🔑 Aluguel: *' + R(c.aluguel) + '* por 7 dias',
      '✨ Bônus: *+' + c.bonus + '%* nos trabalhos', '💰 Seu saldo: *' + R(u.reais) + '*', '',
      NUM[0] + ' 💵 *Comprar* (' + R(c.preco) + ')', NUM[1] + ' 🔑 *Alugar* (' + R(c.aluguel) + ')', NUM[2] + ' ⬅️ *Voltar*', ...rodape];
    return { tp: 'ficha', t: '📋 𝐅𝐈𝐂𝐇𝐀 𝐃𝐀 𝐂𝐀𝐒𝐀', l, d };
  }
  if (tela === 'minha') {
    if (!cs) return render('vitrine', u, { p: 0 }, av || '❌ Você ainda não tem casa!', G);
    const k = cs.k, c = cs.c, nv = k.conforto || 0, dc = k.decor || [];
    const l = [...A, c.emoji + ' *' + c.nome + '*',
      cs.perm ? (cs.conj ? '💞 Casa do seu cônjuge, vocês moram juntos' : '✅ Propriedade sua' + (u.casado ? ' • 💞 dividida com seu cônjuge' : '')) : '⏳ Alugada • vence em *' + resto(k.expira - Date.now()) + '*',
      '✨ Bônus: *+' + c.bonus + '%* nos trabalhos'];
    if (cs.perm) {
      l.push('🛋️ Conforto: ' + barra(nv, 3) + ' *' + nv + '/3*');
      l.push('🎨 Decoração (' + dc.length + '/' + DECOR.length + '): ' + (dc.length ? dc.map(id => { const x = DECOR.find(y => y.id === id); return x ? x.e : ''; }).join(' ') : '_nenhuma_'));
    }
    l.push('');
    if (cs.perm) {
      l.push(NUM[0] + ' 🔨 *Reformar* ' + (nv >= 3 ? '_(nível máximo)_' : '(' + R(custoReforma(c, nv)) + ')'));
      l.push(NUM[1] + ' 🎨 *Decorar*');
      l.push(cs.conj ? NUM[2] + ' 💸 *Vender* 🔒 _só o dono_' : NUM[2] + ' 💸 *Vender* (você recebe ' + R(valorVenda(c)) + ')');
    } else {
      l.push(NUM[0] + ' 🔨 *Reformar* 🔒 _só casa própria_', NUM[1] + ' 🎨 *Decorar* 🔒 _só casa própria_', NUM[2] + ' 🚪 *Desalugar* _(sem reembolso)_');
    }
    return { tp: 'minha', t: '🔑 𝐌𝐈𝐍𝐇𝐀 𝐂𝐀𝐒𝐀', l: [...l, ...rodape], d: {} };
  }
  if (tela === 'decor') {
    const dc = (cs && cs.k.decor) || [];
    const tot = Math.ceil(DECOR.length / PAG), p = Math.max(0, Math.min(tot - 1, d.p || 0));
    const l = [...A, '💰 Saldo: *' + R(u.reais) + '*', '📄 Página ' + (p + 1) + '/' + tot, ''];
    DECOR.slice(p * PAG, p * PAG + PAG).forEach((x, i) => {
      l.push(NUM[i] + ' ' + x.e + ' *' + x.n + '* ' + (dc.includes(x.id) ? '✅ _instalado_' : '(' + R(x.preco) + ')'), '    ✨ _' + x.fx + '_', '');
    });
    if (p < tot - 1) l.push(NUM[3] + ' ➡️ *Próxima*');
    if (p > 0) l.push(NUM[4] + ' ⬅️ *Anterior*');
    l.push('0️⃣ ⬅️ *Voltar*');
    return { tp: 'decor', t: '🎨 𝐃𝐄𝐂𝐎𝐑𝐀𝐂̧𝐀̃𝐎', l: [...l, ...rodape], d: { p } };
  }
  if (tela === 'confirma') {
    const c = cs && cs.c;
    const l = [...A, d.acao === 'vender' ? '💸 Vender ' + c.emoji + ' *' + c.nome + '* por *' + R(valorVenda(c)) + '*?\n║ _Reforma e decoração se perdem._' : '🚪 Largar o aluguel do ' + c.emoji + ' *' + c.nome + '*?\n║ _Você não recebe nada de volta._', '',
      NUM[0] + ' ✅ *Confirmar*', NUM[1] + ' ❌ *Cancelar*', ...rodape];
    return { tp: 'minha', t: '⚠️ 𝐂𝐎𝐍𝐅𝐈𝐑𝐌𝐀𝐑', l, d };
  }
  return null;
}

function comprar(u, c, cs) {
  const own = cs && !cs.conj ? cs : null;
  if (own && own.perm && own.c.preco >= c.preco) return { ok: false, m: own.c.id === c.id ? '❌ Você já tem essa casa!' : '❌ Você já tem uma casa melhor. Venda a atual primeiro.' };
  if ((u.reais || 0) < c.preco) return { ok: false, m: '💸 Faltam *' + R(c.preco - u.reais) + '* pra comprar!' };
  let extra = '';
  const velho = own && own.perm ? own.k : null;
  if (velho) { const volta = valorVenda(own.c); u.reais += volta; extra = '\n🔁 Casa antiga vendida por *' + R(volta) + '*.'; }
  u.reais -= c.preco;
  u.casa = { tipo: c.id, compradaEm: Date.now(), permanente: true };
  if (velho) { u.casa.conforto = velho.conforto || 0; u.casa.decor = velho.decor || []; }
  return { ok: true, m: '🎉 *Comprada!* ' + c.emoji + ' ' + c.nome + ' é sua!' + extra };
}
function alugar(u, c, cs) {
  const own = cs && !cs.conj ? cs : null;
  if (own && own.perm) return { ok: false, m: '❌ Você já é dono de uma casa. Venda antes de alugar.' };
  if (own) return { ok: false, m: '❌ Você já tem aluguel ativo (vence em ' + resto(own.k.expira - Date.now()) + ').' };
  if ((u.reais || 0) < c.aluguel) return { ok: false, m: '💸 Faltam *' + R(c.aluguel - u.reais) + '* pro aluguel!' };
  u.reais -= c.aluguel;
  u.casa = { tipo: c.id, alugadaEm: Date.now(), expira: Date.now() + 7 * 86400000 };
  return { ok: true, m: '🔑 *Alugada!* ' + c.emoji + ' ' + c.nome + ' por 7 dias.' };
}

function passo(u, st, n, cs) {
  const d = st.d || {};
  if (st.tela === 'vitrine') {
    const tot = Math.ceil(CASAS.length / PAG), p = d.p || 0;
    if (n >= 1 && n <= 3) { const c = CASAS[p * PAG + n - 1]; if (c) return ['ficha', { id: c.id, p }]; }
    if (n === 4 && p < tot - 1) return ['vitrine', { p: p + 1 }];
    if (n === 5 && p > 0) return ['vitrine', { p: p - 1 }];
    return ['vitrine', { p }, '⚠️ Opção inválida.'];
  }
  if (st.tela === 'ficha') {
    const c = CASAS.find(x => x.id === d.id);
    if (n === 3) return ['vitrine', { p: d.p || 0 }];
    if (n === 1 || n === 2) { const r = n === 1 ? comprar(u, c, cs) : alugar(u, c, cs); return r.ok ? ['minha', {}, r.m] : ['ficha', d, r.m]; }
    return ['ficha', d, '⚠️ Opção inválida.'];
  }
  if (st.tela === 'minha') {
    if (!cs) return ['vitrine', { p: 0 }, '❌ Você não tem casa.'];
    if (n === 3) return cs.conj ? ['minha', {}, '🔒 Só o dono da casa pode vender.'] : ['confirma', { acao: cs.perm ? 'vender' : 'desalugar' }];
    if (!cs.perm && (n === 1 || n === 2)) return ['minha', {}, '🔒 Só casa própria pode ser reformada ou decorada.'];
    if (n === 2) return ['decor', { p: 0 }];
    if (n === 1) {
      const nv = cs.k.conforto || 0;
      if (nv >= 3) return ['minha', {}, '✅ A casa já está no nível máximo!'];
      const custo = custoReforma(cs.c, nv);
      if ((u.reais || 0) < custo) return ['minha', {}, '💸 Faltam *' + R(custo - u.reais) + '* pra reformar!'];
      u.reais -= custo; cs.k.conforto = nv + 1;
      return ['minha', {}, '🔨 *Reforma concluída!* Conforto nível *' + (nv + 1) + '*.'];
    }
    return ['minha', {}, '⚠️ Opção inválida.'];
  }
  if (st.tela === 'decor') {
    if (!cs || !cs.perm) return ['minha', {}, '🔒 Só casa própria pode ser decorada.'];
    const tot = Math.ceil(DECOR.length / PAG), p = d.p || 0;
    if (n === 0) return ['minha', {}];
    if (n === 4) return p < tot - 1 ? ['decor', { p: p + 1 }] : ['decor', { p }, '⚠️ Opção inválida.'];
    if (n === 5) return p > 0 ? ['decor', { p: p - 1 }] : ['decor', { p }, '⚠️ Opção inválida.'];
    const x = DECOR[p * PAG + n - 1];
    if (!x) return ['decor', { p }, '⚠️ Opção inválida.'];
    cs.k.decor = cs.k.decor || [];
    if (cs.k.decor.includes(x.id)) return ['decor', { p }, '✅ Você já tem ' + x.e + ' ' + x.n + '.'];
    if ((u.reais || 0) < x.preco) return ['decor', { p }, '💸 Faltam *' + R(x.preco - u.reais) + '*!'];
    u.reais -= x.preco; cs.k.decor.push(x.id);
    return ['decor', { p }, '🎨 *' + x.n + '* instalado(a)! ' + x.e];
  }
  if (st.tela === 'confirma') {
    if (n === 2) return ['minha', {}, '👍 Cancelado.'];
    if (n !== 1) return ['confirma', d, '⚠️ Opção inválida.'];
    if (!cs || cs.conj) return ['vitrine', { p: 0 }];
    if (d.acao === 'vender') { const v = valorVenda(cs.c); u.reais += v; delete u.casa; return ['vitrine', { p: 0 }, '💸 Casa vendida por *' + R(v) + '*.']; }
    delete u.casa; return ['vitrine', { p: 0 }, '🚪 Você deixou o aluguel.'];
  }
  return ['vitrine', { p: 0 }];
}

async function mostrar(C, u, tela, d, av) {
  const r = render(tela, u, d, av, C.shizukiUser); if (!r) return;
  const env = await C.sock.sendMessage(C.from, { text: box(r.tp, r.t, r.l), mentions: [C.sender] }, { quoted: C.msg });
  estados.set(env.key.id, { dono: key(C.sender), tela, d: r.d, exp: Date.now() + 3 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

export async function casasCmd(tipo, C, arg) {
  const u = C.shizukiUser(C.sender);
  const cs = resolverCasa(u, C.shizukiUser);
  if (tipo === 'minhacasa') { await mostrar(C, u, cs ? 'minha' : 'vitrine', cs ? {} : { p: 0 }, cs ? null : '❌ Você ainda não tem casa!'); C.salvarShizuki(C.sender, u); return; }
  if ((tipo === 'comprarcasa' || tipo === 'alugarcasa') && arg) {
    const c = achar(arg);
    if (!c) { await mostrar(C, u, 'vitrine', { p: 0 }, '⚠️ Casa inválida! Escolha pela lista.'); return; }
    const r = tipo === 'comprarcasa' ? comprar(u, c, cs) : alugar(u, c, cs);
    if (r.ok) C.salvarShizuki(C.sender, u);
    await mostrar(C, u, r.ok ? 'minha' : 'ficha', r.ok ? {} : { id: c.id, p: 0 }, r.m);
    return;
  }
  await mostrar(C, u, 'vitrine', { p: 0 });
  C.salvarShizuki(C.sender, u);
}

export async function tratarVida(sock, msg, from, sender, text, stanzaId, deps) {
  if (!stanzaId) return false;
  const st = estados.get(stanzaId);
  if (!st || st.dono !== key(sender)) return false;
  if (st.exp < Date.now()) { estados.delete(stanzaId); return false; }
  const t = String(text || '').trim();
  if (!/^[0-5]$/.test(t)) return false;
  estados.delete(stanzaId);
  const C = { sock, from, msg, sender, shizukiUser: deps.shizukiUser, salvarShizuki: deps.salvarShizuki };
  const u = deps.shizukiUser(sender);
  const cs = resolverCasa(u, deps.shizukiUser);
  const [tela, d, av] = passo(u, st, Number(t), cs);
  deps.salvarShizuki(sender, u);
  if (cs && cs.conj && cs.ownerJid) deps.salvarShizuki(cs.ownerJid, cs.owner);
  await mostrar(C, u, tela, d, av);
  return true;
}
