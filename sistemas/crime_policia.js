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
