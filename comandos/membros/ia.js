import fs from 'fs';

const ARQ = './ia_chat.json';

function lerTudo() { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')) || {}; } catch (_) { return {}; } }
function lerEstado(from) {
  const c = lerTudo()[from];
  if (c === false) return { conversar: false, executar: false };
  return { conversar: !(c && c.conversar === false), executar: !(c && c.executar === false) };
}
function salvarEstado(from, est) {
  const all = lerTudo();
  all[from] = { conversar: !!est.conversar, executar: !!est.executar };
  fs.writeFileSync(ARQ, JSON.stringify(all));
}
const lim = v => String(v || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
async function ehAdm(ctx) {
  if (ctx.isDono) return true;
  try {
    const meta = await ctx.sock.groupMetadata(ctx.from);
    const ids = [ctx.sender, ctx.msg && ctx.msg.key && ctx.msg.key.participant, ctx.msg && ctx.msg.key && ctx.msg.key.participantAlt, ctx.msg && ctx.msg.key && ctx.msg.key.senderPn].filter(Boolean).map(lim);
    return meta.participants.some(p => p.admin && [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(lim).some(x => ids.includes(x)));
  } catch (_) { return false; }
}
const st = b => (b ? '✅ ligado' : '❌ desligado');

async function executar(ctx) {
  const { sock, from, msg, args } = ctx;
  const responder = t => sock.sendMessage(from, { text: t }, { quoted: msg });
  const a = (args || []).map(x => String(x).toLowerCase());
  let pfx = '!';
  try { pfx = (ctx.utils && ctx.utils.getPrefixo ? ctx.utils.getPrefixo(from) : (ctx.config && ctx.config.prefixo)) || '!'; } catch (_) {}
  const sub = a[0] || '';

  if (!sub) {
    const e = lerEstado(from);
    return responder(
      '╭━━━〔 🤖 *SHIZUKI IA* 〕━━━╮\n' +
      '┃\n' +
      '┃ 💬 *Conversar:* ' + st(e.conversar) + '\n' +
      '┃ ⚡ *Executar comando:* ' + st(e.executar) + '\n' +
      '┃\n' +
      '┃ Chame meu nome em qualquer\n' +
      '┃ mensagem, sem precisar do ' + pfx + '\n' +
      '┃\n' +
      '┣━━━〔 📖 *COMO USAR* 〕━━━\n' +
      '┃ 💬 _Oi Shizuki, tudo bem?_\n' +
      '┃ ⚡ _Shizuki abra o menu_\n' +
      '┃ 💬 ' + pfx + 'ia <texto> → conversa direto\n' +
      '┃\n' +
      '┣━━━〔 🔧 *LIGAR / DESLIGAR* 〕━━━\n' +
      '┃ ' + pfx + 'ia conversar\n' +
      '┃ ' + pfx + 'ia executar comando\n' +
      '┃ ' + pfx + 'ia on  /  ' + pfx + 'ia off  (os dois)\n' +
      '┃ _(só admins do grupo e dono)_\n' +
      '┃\n' +
      '┃ ⚠️ Comandos de dono só\n' +
      '┃ obedecem o dono.\n' +
      '╰━━━━━━━━━━━━━━━━━━╯'
    );
  }

  const onoff = a.slice(1).find(x => ['on', 'off', 'ligar', 'desligar'].includes(x));
  const querLigar = x => x === 'on' || x === 'ligar';
  const ehConv = ['conversar', 'conversa'].includes(sub);
  const ehExec = ['executar', 'exec', 'comando', 'comandos'].includes(sub);
  const ehTudo = sub === 'on' || sub === 'off';

  if (ehConv || ehExec || ehTudo) {
    if (!ctx.isGroup) return responder('Esse comando é só pra grupo.');
    if (!(await ehAdm(ctx))) return responder('🚫 Só admins do grupo podem mexer nisso.');
    const e = lerEstado(from);
    if (ehTudo) { e.conversar = sub === 'on'; e.executar = sub === 'on'; }
    else if (ehConv) e.conversar = onoff ? querLigar(onoff) : !e.conversar;
    else e.executar = onoff ? querLigar(onoff) : !e.executar;
    salvarEstado(from, e);
    return responder(
      '🤖 *SHIZUKI IA* atualizada!\n\n' +
      '💬 Conversar: ' + st(e.conversar) + '\n' +
      '⚡ Executar comando: ' + st(e.executar)
    );
  }

  const texto = (args || []).join(' ').trim();
  if (!texto) return responder('Fala alguma coisa, né? kkk');
  const chamar = ctx.utils && ctx.utils.chamarGroq;
  if (!chamar) return responder('IA indisponível no momento.');
  const r = await chamar(texto);
  return responder(r || 'eita, buguei aqui kkk fala de novo?');
}

export default { nomes: ["ia", "shizuki"], executar };
