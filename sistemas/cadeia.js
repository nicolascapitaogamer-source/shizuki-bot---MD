import { presoMin } from './crime_policia.js';
import { vidaAtual, perderVida, blocoVida } from './hospital.js';

const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const estado = new Map();
const CD = 3 * 60000;
const enviar = (sock, from, msg, sender, txt) => sock.sendMessage(from, { text: txt, mentions: [sender] }, { quoted: msg });
const custoSuborno = u => Math.min(5000, Math.max(200, Math.floor((u.reais || 0) * 0.1)));
const custoAdv = u => Math.min(8000, Math.max(300, Math.floor((u.reais || 0) * 0.15)));

function mexer(u, min) {
  u.preso.ate += min * 60000;
  u.preso.fianca = Math.max(60, u.preso.fianca + min * 60);
  if (u.preso.ate <= Date.now()) { u.preso = null; return true; }
  return false;
}
function caixa(u, linhas) {
  const pm = presoMin(u);
  const topo = pm ? '┃ ⏳ Pena restante: *' + pm + ' min*\n┃ 💵 Fiança: *' + R(u.preso.fianca) + '*' : '┃ 🔓 *Você está livre!*';
  return '╭━━━〔 ⛓️ 𝐂𝐀𝐃𝐄𝐈𝐀 〕━━━╮\n┃\n' + topo + '\n┃\n' + blocoVida(u) + '\n┃\n' + linhas.join('\n') + '\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
}

export async function cmdCadeia({ sock, from, msg, sender, u }) {
  if (!presoMin(u)) return enviar(sock, from, msg, sender, '✅ Você não está preso.');
  const txt = caixa(u, [
    '┃ Marque esta mensagem e',
    '┃ responda o número:',
    '┃',
    '┃ 1️⃣ 🧺 *Trabalhar* na lavanderia',
    '┃     ➖ 3 min • seguro',
    '┃ 2️⃣ 💵 *Subornar o guarda* (' + R(custoSuborno(u)) + ')',
    '┃     50%: ➖ 12 min • falha: ➕ 8 min',
    '┃ 3️⃣ 👊 *Brigar no pátio*',
    '┃     45%: ➖ 10 min, -8 vida',
    '┃     falha: ➕ 10 min, -20 vida',
    '┃ 4️⃣ 🗣️ *Delatar um preso*',
    '┃     60%: ➖ 15 min • falha: ➕ 10 min, -10 vida',
    '┃ 5️⃣ ⚖️ *Chamar o advogado* (' + R(custoAdv(u)) + ')',
    '┃     70%: ➖ 20 min • falha: perde a grana',
    '┃',
    '┃ ⏳ _Você tem 5 minutos._'
  ]);
  const env = await enviar(sock, from, msg, sender, txt);
  estado.set(key(sender), { msgId: env.key.id, exp: Date.now() + 300000 });
}

export async function tratarCadeia(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  const e = estado.get(key(sender));
  if (!e || !stanzaId || stanzaId !== e.msgId) return false;
  const t = String(text || '').trim();
  if (!/^[1-5]$/.test(t)) return false;
  const resp = x => enviar(sock, from, msg, sender, x);
  if (Date.now() > e.exp) { estado.delete(key(sender)); await resp('⌛ Essa chance expirou.'); return true; }
  const u = shizukiUser(sender);
  if (!presoMin(u)) { estado.delete(key(sender)); await resp('✅ Você já está livre.'); return true; }
  const espera = (u.cadeiaCd || 0) + CD - Date.now();
  if (espera > 0) { await resp('👮 Os guardas estão de olho. Espere *' + Math.ceil(espera / 1000) + 's*.'); return true; }
  let linhas, livre = false;

  if (t === '1') {
    livre = mexer(u, -3);
    linhas = ['┃ 🧺 Você trabalhou na lavanderia.', '┃ ➖ *3 min* de pena'];
  } else if (t === '2') {
    const custo = custoSuborno(u);
    if ((u.reais || 0) < custo) { await resp('💸 O guarda quer *' + R(custo) + '* e você não tem.'); return true; }
    u.reais -= custo;
    if (Math.random() < 0.5) { livre = mexer(u, -12); linhas = ['┃ 💵 O guarda aceitou *' + R(custo) + '*!', '┃ ➖ *12 min* de pena']; }
    else { livre = mexer(u, 8); linhas = ['┃ 🚨 O guarda pegou o dinheiro e te dedurou!', '┃ ➕ *8 min* de pena • perdeu ' + R(custo)]; }
  } else if (t === '3') {
    if (vidaAtual(u) < 15) { await resp('🤕 Você está fraco demais pra brigar. Tente outra opção.'); return true; }
    if (Math.random() < 0.45) { perderVida(u, 8); livre = mexer(u, -10); linhas = ['┃ 👊 Você ganhou a briga e virou respeitado!', '┃ ➖ *10 min* de pena • ❤️ -8 de vida']; }
    else { perderVida(u, 20); livre = mexer(u, 10); linhas = ['┃ 🩸 Você apanhou feio dos outros presos!', '┃ ➕ *10 min* de pena • ❤️ -20 de vida']; }
  } else if (t === '4') {
    if (Math.random() < 0.6) { livre = mexer(u, -15); linhas = ['┃ 🗣️ Você entregou um esquema dos presos.', '┃ ➖ *15 min* de pena']; }
    else { perderVida(u, 10); livre = mexer(u, 10); linhas = ['┃ 🔪 Os presos descobriram o delator!', '┃ ➕ *10 min* de pena • ❤️ -10 de vida']; }
  } else {
    const custo = custoAdv(u);
    if ((u.reais || 0) < custo) { await resp('💸 O advogado cobra *' + R(custo) + '* e você não tem.'); return true; }
    u.reais -= custo;
    if (Math.random() < 0.7) { livre = mexer(u, -20); linhas = ['┃ ⚖️ O advogado conseguiu um recurso!', '┃ ➖ *20 min* de pena • pagou ' + R(custo)]; }
    else { linhas = ['┃ 📄 O recurso foi negado.', '┃ 💸 Você perdeu ' + R(custo)]; }
  }
  u.cadeiaCd = Date.now();
  salvarShizuki(sender, u);
  estado.delete(key(sender));
  if (livre) linhas.push('┃', '┃ 🔓 *Pena cumprida! Você está livre.*');
  else linhas.push('┃', '┃ 💡 Use *!cadeia* de novo em 3 min.');
  await resp(caixa(u, linhas));
  return true;
}
