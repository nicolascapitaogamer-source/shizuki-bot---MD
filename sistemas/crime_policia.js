import fs from 'fs';
const PENAS = { roubo: 15, assalto: 25, sequestro: 40 };
const NOME = { roubo: 'Roubo', assalto: 'Assalto', sequestro: 'Sequestro' };
const SOBE = { roubo: 12, assalto: 18, sequestro: 25 };
const POLICIAIS = ['Sgt. Tanaka', 'Cb. Oliveira', 'Ten. Matsuda', 'Sd. Ferreira', 'Insp. Kobayashi', 'Cb. Santos'];
const PROF = { baixo: '🟢 Baixo', medio: '🟡 Médio', alto: '🔴 Alto' };
const estado = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');

export function procuradoAtual(u) {
  const p = u.procurado || 0;
  const dt = (Date.now() - (u.procuradoEm || Date.now())) / 120000;
  return Math.max(0, Math.round(p - dt));
}
function subirProcurado(u, n) { u.procurado = Math.min(100, procuradoAtual(u) + n); u.procuradoEm = Date.now(); }
export function presoMin(u) {
  if (!u || !u.preso || !u.preso.ate) return 0;
  const r = u.preso.ate - Date.now();
  return r > 0 ? Math.ceil(r / 60000) : 0;
}
globalThis.__presoMin = presoMin;

function sortearPolicial() {
  const r = Math.random();
  const prof = r < 0.4 ? 'baixo' : r < 0.75 ? 'medio' : 'alto';
  return { prof, nome: POLICIAIS[Math.floor(Math.random() * POLICIAIS.length)] };
}
function prender(u, tipo, fator) {
  const min = Math.max(5, Math.round(PENAS[tipo] * fator));
  u.preso = { ate: Date.now() + min * 60000, fianca: min * 60, tipo };
  return min;
}

export async function crimeFinal({ sock, from, msg, sender, u, salvarShizuki, tipo, sucesso, ganho = 0 }) {
  subirProcurado(u, SOBE[tipo]);
  const chance = sucesso ? Math.min(90, 25 + procuradoAtual(u) * 0.4) : 100;
  if (Math.random() * 100 >= chance) { salvarShizuki(sender, u); return false; }
  const pol = sortearPolicial();
  const pena = Math.max(5, Math.round(PENAS[tipo] * 0.6));
  const suborno = Math.max(100, Math.floor((u.reais || 0) * 0.3));
  salvarShizuki(sender, u);
  const txt = `╭━━━〔 🚨 𝐏𝐎𝐋𝐈́𝐂𝐈𝐀! 🚨 〕━━━╮
┃
┃ 👮 *${pol.nome}* te pegou!
┃ 📋 Crime: *${NOME[tipo]}*
┃ 🎖️ Profissionalismo: *${PROF[pol.prof]}*
┃ 🔎 Procurado: *${procuradoAtual(u)}%*
┃
┃ Marque esta mensagem e
┃ responda só o número:
┃
┃ 1️⃣ 💵 *Subornar* (${R(suborno)})
┃ 2️⃣ 🙋 *Se render* (pena ${pena} min)
┃
┃ ⏳ _Você tem 5 minutos._
╰━━━━━━━━━━━━━━━━━━━━━━━━╯`;
  const env = await sock.sendMessage(from, { text: txt, mentions: [sender] }, { quoted: msg });
  estado.set(key(sender), { kind: 'policia', msgId: env.key.id, tipo, pol, ganho, exp: Date.now() + 300000 });
  return true;
}

export async function abrirFuga(sock, from, msg, sender, u, salvarShizuki) {
  const pm = presoMin(u);
  if (!pm) { await sock.sendMessage(from, { text: '✅ Você não está preso.' }, { quoted: msg }); return; }
  const txt = `╭━━━〔 🏃 𝐅𝐔𝐆𝐀 〕━━━╮
┃
┃ ⛓️ Faltam *${pm} min* de pena.
┃ Só um caminho dá certo!
┃
┃ Marque esta mensagem e
┃ responda o número:
┃
┃ 1️⃣ 🕳️ Esgoto
┃ 2️⃣ 🪟 Janela do banheiro
┃ 3️⃣ 🚪 Porta dos fundos
┃
┃ ⚠️ Errou: *+15 min* de pena
╰━━━━━━━━━━━━━━━━━━━━╯`;
  const env = await sock.sendMessage(from, { text: txt }, { quoted: msg });
  estado.set(key(sender), { kind: 'fuga', msgId: env.key.id, certa: 1 + Math.floor(Math.random() * 3), exp: Date.now() + 300000 });
}

export async function tratarOcorrencia(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  const e = estado.get(key(sender));
  if (!e || !stanzaId || stanzaId !== e.msgId) return false;
  const t = String(text || '').trim();
  const ok = e.kind === 'policia' ? /^[12]$/.test(t) : /^[123]$/.test(t);
  if (!ok) return false;
  estado.delete(key(sender));
  const resp = x => sock.sendMessage(from, { text: x, mentions: [sender] }, { quoted: msg });
  if (Date.now() > e.exp) { await resp('⌛ Essa ocorrência expirou.'); return true; }
  const u = shizukiUser(sender);

  if (e.kind === 'rua') { await resolverRua(e, t, u, sender, resp, salvarShizuki); return true; }
  if (e.kind === 'fuga') {
    if (!presoMin(u)) { await resp('✅ Você já está livre.'); return true; }
    if (Number(t) === e.certa) {
      u.preso = null; subirProcurado(u, 10); salvarShizuki(sender, u);
      await resp('🏃💨 *Fuga perfeita!* Você escapou da cadeia.\n🔎 Seu procurado subiu.');
    } else {
      u.preso.ate += 15 * 60000; u.preso.fianca += 900; salvarShizuki(sender, u);
      await resp(`🚨 *Pegaram você na fuga!*\n⛓️ +15 min de pena (faltam *${presoMin(u)} min*).`);
    }
    return true;
  }

  if (t === '1') {
    const custo = Math.max(100, Math.floor((u.reais || 0) * 0.3));
    const chance = e.pol.prof === 'baixo' ? 0.85 : e.pol.prof === 'medio' ? 0.35 : 0;
    if ((u.reais || 0) >= custo && Math.random() < chance) {
      u.reais -= custo; salvarShizuki(sender, u);
      await resp(`💵 *Suborno aceito!*\n👮 ${e.pol.nome} fingiu que não viu nada.\n💸 Você pagou *${R(custo)}*.`);
      return true;
    }
    u.reais = Math.max(0, (u.reais || 0) - e.ganho);
    const min = prender(u, e.tipo, 1);
    salvarShizuki(sender, u);
    await resp(`🚔 *Suborno recusado!*\n👮 ${e.pol.nome} te algemou.\n⛓️ Pena: *${min} min* | 💰 Fiança: *${R(u.preso.fianca)}*\n💼 Dinheiro do crime confiscado.\n\n💡 !fianca | !fugir`);
    return true;
  }
  u.reais = Math.max(0, (u.reais || 0) - e.ganho);
  const min = prender(u, e.tipo, 0.6);
  salvarShizuki(sender, u);
  await resp(`🙋 *Você se rendeu.*\n⛓️ Pena reduzida: *${min} min* | 💰 Fiança: *${R(u.preso.fianca)}*\n💼 Dinheiro do crime confiscado.\n\n💡 !fianca | !fugir`);
  return true;
}

// ═══ EVENTOS DE RUA ═══
const RUA_CHANCE = 0.03;
const RUA_CD_USER = 20 * 60000;
const RUA_CD_GRUPO = 3 * 60000;
const cdUserRua = new Map();
const cdGrupoRua = new Map();
const pick = a => a[Math.floor(Math.random() * a.length)];
const veiculosDe = u => (u.itens || []).filter(x => x && typeof x === 'object' && x.vida !== undefined && x.vida > 0);
const melhorVeiculo = u => veiculosDe(u).sort((a, b) => b.vida - a.vida)[0];
const chanceSuborno = prof => prof === 'baixo' ? 0.85 : prof === 'medio' ? 0.35 : 0;
const tirar = (u, v) => { const t = Math.min(Math.max(0, u.reais || 0), Math.max(0, Math.floor(v))); u.reais = (u.reais || 0) - t; return t; };
const NUM = ['1️⃣', '2️⃣', '3️⃣'];

function caixa(titulo, linhas, ops) {
  return `╭━━━〔 ${titulo} 〕━━━╮\n┃\n` + linhas.map(l => `┃ ${l}`).join('\n') +
    `\n┃\n┃ Marque esta mensagem e\n┃ responda só o número:\n┃\n` +
    ops.map((o, i) => `┃ ${NUM[i]} ${o}`).join('\n') +
    `\n┃\n┃ ⏳ _Você tem 5 minutos._\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯`;
}

export async function sortearRua(sock, msg, from, sender, text, prefixo, { shizukiUser, salvarShizuki }) {
  try {
    const t = String(text || '').trim();
    if (!t || t.startsWith(prefixo)) return false;
    if (msg.message?.extendedTextMessage?.contextInfo?.stanzaId) return false;
    try { if (!JSON.parse(fs.readFileSync('./shizuki_eventos.json', 'utf8'))[from]?.ativo) return false; } catch (e) { return false; }
    const k = key(sender);
    const pend = estado.get(k);
    if (pend && Date.now() < pend.exp) return false;
    const agora = Date.now();
    if (agora - (cdUserRua.get(k) || 0) < RUA_CD_USER) return false;
    if (agora - (cdGrupoRua.get(from) || 0) < RUA_CD_GRUPO) return false;
    if (Math.random() > RUA_CHANCE) return false;
    const u = shizukiUser(sender);
    if (!u || presoMin(u)) return false;

    const pr = procuradoAtual(u);
    const vs = veiculosDe(u);
    const gasto = vs.some(v => v.vida < 60);
    const pesos = [];
    if (vs.length) { pesos.push(['baliza', 3]); pesos.push(['encosta', 1 + pr / 20 + (gasto ? 3 : 0)]); }
    if (pr >= 40) pesos.push(['abordagem', pr / 15]);
    pesos.push(['ladrao', 2]);
    let r = Math.random() * pesos.reduce((s, p) => s + p[1], 0), ev = 'ladrao';
    for (const [nome, peso] of pesos) { if (r < peso) { ev = nome; break; } r -= peso; }

    const pol = sortearPolicial();
    const v = melhorVeiculo(u);
    const tag = `@${sender.split('@')[0]}`;
    let txt, extra = {};
    if (ev === 'baliza') {
      txt = caixa('🚧 𝐁𝐀𝐋𝐈𝐙𝐀 🚧', [
        pick([`${tag}, uma blitz fechou a rua`, `${tag}, a lanterna do guarda bateu no seu para-brisa`, `${tag}, cone na pista e apito no ar`]),
        `🚗 ${v.emoji || '🚗'} *${v.nome}*`,
        `👮 ${pol.nome} (${PROF[pol.prof]})`,
        pick(['"Documento e sorriso, por favor."', '"Já bebeu hoje? Só água vale."', '"Isso aí é carro ou carroça?"'])
      ], ['📄 *Obedecer* (multa)', '💵 *Subornar*', '💨 *Furar a blitz*']);
    } else if (ev === 'encosta') {
      const motivo = gasto ? pick(['seu veículo tá soltando fumaça', 'a lanterna tá piscando igual boate', 'o escapamento acordou o bairro'])
        : pick(['você passou devagar demais, suspeito', 'mandado de "cara de quem fez algo"', 'denúncia anônima de um pombo']);
      txt = caixa('🚓 𝐄𝐍𝐂𝐎𝐒𝐓𝐀𝐌𝐄𝐍𝐓𝐎 🚓', [
        `${tag}, a sirene ligou atrás de você`,
        `👮 ${pol.nome} (${PROF[pol.prof]})`,
        `📋 Motivo: ${motivo}`,
        `🔎 Procurado: ${pr}%`
      ], ['🛑 *Encostar*', '💵 *Subornar*', '🏎️ *Acelerar* (perseguição)']);
      extra.motivo = motivo;
    } else if (ev === 'abordagem') {
      txt = caixa('👮 𝐀𝐁𝐎𝐑𝐃𝐀𝐆𝐄𝐌 👮', [
        `${tag}, um policial te reconheceu na rua`,
        `👮 ${pol.nome} (${PROF[pol.prof]})`,
        `🔎 Procurado: ${pr}%`,
        pick(['"Esse rosto tá no cartaz, né?"', '"Você é a cara do retrato falado."'])
      ], ['🪪 *Se identificar*', '💵 *Subornar*', '🏃 *Correr*']);
    } else {
      const ladrao = pick(['Zé Pilantra', 'Mão-de-Seda', 'Dona Gatuna', 'Ratinho do Beco', 'Sombra Fina']);
      txt = caixa('🕶️ 𝐋𝐀𝐃𝐑𝐀̃𝐎 𝐍𝐀 𝐑𝐔𝐀 🕶️', [
        `${tag}, *${ladrao}* surgiu do nada`,
        pick(['"Passa a carteira, sem gracinha."', '"Isso é um assalto, mas educado."', '"Perdi o emprego, ajuda aí."'])
      ], ['🥊 *Reagir*', '🙌 *Entregar*', '🏃 *Correr*']);
      extra.ladrao = ladrao;
    }
    const env = await sock.sendMessage(from, { text: txt, mentions: [sender] }, { quoted: msg });
    estado.set(k, { kind: 'rua', ev, msgId: env.key.id, pol, exp: Date.now() + 300000, ...extra });
    cdUserRua.set(k, Date.now());
    cdGrupoRua.set(from, Date.now());
    return true;
  } catch (err) { console.log('[rua]', err.message); return false; }
}

async function resolverRua(e, t, u, sender, resp, salvarShizuki) {
  const op = Number(t);
  const pol = e.pol;
  const v = melhorVeiculo(u);
  const pr = procuradoAtual(u);
  const multa = Math.max(150, Math.floor((u.reais || 0) * 0.08));
  const desgaste = n => { if (v) v.vida = Math.max(0, v.vida - n); };
  const pegar = async (fator, titulo) => {
    const min = prender(u, 'roubo', fator);
    salvarShizuki(sender, u);
    await resp(`${titulo}\n⛓️ Pena: *${min} min* | 💰 Fiança: *${R(u.preso.fianca)}*\n💡 !fianca | !fugir`);
  };
  const subornar = async () => {
    const custo = Math.max(100, Math.floor((u.reais || 0) * 0.2));
    if ((u.reais || 0) >= custo && Math.random() < chanceSuborno(pol.prof)) {
      u.reais -= custo; salvarShizuki(sender, u);
      return resp(`💵 *Suborno aceito!*\n👮 ${pol.nome} olhou pro lado e assobiou.\n💸 Você pagou *${R(custo)}*.`);
    }
    const pago = tirar(u, multa * 2); subirProcurado(u, 5); salvarShizuki(sender, u);
    return resp(`🚫 *Suborno recusado!*\n👮 ${pol.nome}: "Tentando me comprar? Multa em dobro."\n💸 Você pagou *${R(pago)}* | 🔎 Procurado +5.`);
  };
  const mutarOp = async () => {
    if (op === 2) return subornar();
  };

  if (e.ev === 'baliza') {
    if (op === 1) {
      const pago = tirar(u, multa); salvarShizuki(sender, u);
      return resp(`📄 *Você obedeceu.*\n👮 ${pol.nome} multou em *${R(pago)}* e te liberou.\n😮‍💨 Passou sem drama.`);
    }
    if (op === 2) return subornar();
    const ch = 0.25 + (v ? v.vida : 0) / 200;
    if (Math.random() < ch) {
      subirProcurado(u, 10); desgaste(10); salvarShizuki(sender, u);
      return resp('💨 *Furou a blitz!* O guarda ficou só olhando a poeira.\n🔎 Procurado +10 | 🔧 Veículo -10% de vida.');
    }
    desgaste(15);
    return pegar(0.6, `🚨 *A blitz te cercou!* ${pol.nome} te algemou no capô.\n🔧 Veículo -15% de vida.`);
  }

  if (e.ev === 'encosta') {
    if (op === 1) {
      if (pr >= 50) return pegar(0.6, `🛑 *Você encostou.*\n👮 ${pol.nome} checou seu nome no sistema e sorriu.`);
      const pago = tirar(u, multa); salvarShizuki(sender, u);
      return resp(`🛑 *Você encostou.*\n👮 ${pol.nome} te multou por *${R(pago)}* (${e.motivo}) e liberou.`);
    }
    if (op === 2) return subornar();
    const ch = 0.3 + (v ? v.vida : 0) / 250;
    if (Math.random() < ch) {
      subirProcurado(u, 12); desgaste(15); salvarShizuki(sender, u);
      return resp('🏎️💨 *Perseguição!* Você sumiu numa curva fechada.\n🔎 Procurado +12 | 🔧 Veículo -15% de vida.');
    }
    desgaste(20);
    const min = prender(u, 'assalto', 0.6); salvarShizuki(sender, u);
    return resp(`🚨 *O motor engasgou!* A viatura te alcançou.\n⛓️ Pena: *${min} min* | 💰 Fiança: *${R(u.preso.fianca)}*\n🔧 Veículo -20% de vida.\n💡 !fianca | !fugir`);
  }

  if (e.ev === 'abordagem') {
    if (op === 1) {
      if (Math.random() < pr / 120) return pegar(0.6, `🪪 *Você se identificou.*\n👮 ${pol.nome}: "Ah, é você mesmo."`);
      salvarShizuki(sender, u);
      return resp(`🪪 *Você se identificou.*\n👮 ${pol.nome} confundiu você com outra pessoa e pediu desculpas. Sorte.`);
    }
    if (op === 2) return subornar();
    if (Math.random() < 0.45) {
      subirProcurado(u, 8); salvarShizuki(sender, u);
      return resp('🏃💨 *Você correu!* Pulou muro, cerca e um cachorro.\n🔎 Procurado +8.');
    }
    return pegar(0.8, '🏃 *Tropeçou numa lixeira!* O policial te alcançou.');
  }

  const amt = Math.max(100, Math.floor((u.reais || 0) * 0.1));
  if (op === 1) {
    if (Math.random() < 0.45) {
      const ganho = Math.max(100, Math.floor((u.reais || 0) * 0.05));
      u.reais = (u.reais || 0) + ganho; salvarShizuki(sender, u);
      return resp(`🥊 *Você reagiu e deu certo!*\n${e.ladrao} fugiu sem a sandália e deixou *${R(ganho)}* pra trás.`);
    }
    const pago = tirar(u, amt * 2); salvarShizuki(sender, u);
    return resp(`🥊 *Você reagiu... e apanhou.*\n${e.ladrao} levou *${R(pago)}* e ainda riu.`);
  }
  if (op === 2) {
    const pago = tirar(u, Math.floor(amt * 0.5)); salvarShizuki(sender, u);
    return resp(`🙌 *Você entregou.*\n${e.ladrao} agradeceu com educação e levou *${R(pago)}*.`);
  }
  if (Math.random() < 0.5) {
    salvarShizuki(sender, u);
    return resp(`🏃💨 *Você correu!* ${e.ladrao} desistiu cansado, sem levar nada.`);
  }
  const pago = tirar(u, amt); salvarShizuki(sender, u);
  return resp(`🏃 *Não deu pra correr.* ${e.ladrao} te alcançou e levou *${R(pago)}*.`);
}
