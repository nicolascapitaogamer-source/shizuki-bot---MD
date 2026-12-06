import { presoMin, abrirFuga } from '../../sistemas/crime_policia.js';

export default {
  nomes: ["fianca", "fugir", "pagarfianca"],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const cmd = String(__x.command || '').toLowerCase();
    const resp = (t, m) => sock.sendMessage(from, { text: t, mentions: m || [] }, { quoted: msg });
    const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
    const u = shizukiUser(sender);

    if (cmd === 'fugir') return abrirFuga(sock, from, msg, sender, u, salvarShizuki);

    if (cmd === 'fianca') {
      const pm = presoMin(u);
      if (!pm) return resp('✅ Você não está preso.');
      if ((u.reais || 0) < u.preso.fianca) return resp(`💸 A fiança é *${R(u.preso.fianca)}* e você tem *${R(u.reais)}*.\n💡 Peça pra alguém usar *!pagarfianca @você* ou tente *!fugir*.`);
      u.reais -= u.preso.fianca; u.preso = null;
      salvarShizuki(sender, u);
      return resp('✅ *Fiança paga!* Você está livre.');
    }

    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo) return resp('⚠️ Marque a pessoa!\n\nEx: !pagarfianca @pessoa');
    if (alvo === sender) return resp('😅 Use *!fianca* pra pagar a sua.');
    const ua = shizukiUser(alvo);
    if (!presoMin(ua)) return resp('✅ Essa pessoa não está presa.');
    if ((u.reais || 0) < ua.preso.fianca) return resp(`💸 A fiança dela é *${R(ua.preso.fianca)}* e você tem *${R(u.reais)}*.`);
    u.reais -= ua.preso.fianca; ua.preso = null;
    salvarShizuki(sender, u); salvarShizuki(alvo, ua);
    return resp(`🤝 @${sender.split('@')[0]} pagou a fiança de @${alvo.split('@')[0]}!\n✅ Livre!`, [sender, alvo]);
  }
};
