export default {
  nomes: ["aceitar"],
  async executar(__x) {
    const { getAdminFlag, isGroup, isDono, from, sender, sock, msg } = Object.assign({}, __x.utils, __x);
    const resp = t => sock.sendMessage(from, { text: t }, { quoted: msg });
    const emo = n => n === 10 ? '🔟' : String(n).split('').map(d => d + '\uFE0F\u20E3').join('');
    const linha = '✦ ━━━━━━━━━━━━ ✦';
    const caixa = (titulo, corpo) => linha + '\n  ' + titulo + '\n' + linha + '\n\n' + corpo + '\n\n' + linha;

    if (!isGroup) return resp('❌ Só em grupos!');
    const gm = await globalThis.__getGroupMetadata(from);
    if (!getAdminFlag(gm.participants, sender) && !isDono) return resp('🚫 Apenas admins!');

    let pedidos;
    try { pedidos = await sock.groupRequestParticipantsList(from); }
    catch (e) { console.log('aceitar:', e.message); return resp(caixa('⚠️ *𝐎𝐏𝐒*', 'Não consegui ver os pedidos.\nEu preciso ser *admin* do grupo.')); }

    const qtd = parseInt((__x.args || [])[0], 10);
    if (!qtd || qtd < 1) return resp(caixa('🚪 *𝐏𝐄𝐃𝐈𝐃𝐎𝐒 𝐃𝐄 𝐄𝐍𝐓𝐑𝐀𝐃𝐀*',
      '⏳ Pendentes: ' + emo(pedidos.length) + '\n\n📌 *Como usar*\n╰➤ !aceitar <quantidade>\n╰➤ Exemplo: !aceitar 5\n\n🛡️ Máximo de 🔟 por vez, pra evitar flood'));
    if (!pedidos.length) return resp(caixa('📭 *𝐓𝐔𝐃𝐎 𝐕𝐀𝐙𝐈𝐎*', 'Nenhum pedido pendente.'));

    const lote = pedidos.slice(0, Math.min(qtd, 10)).map(p => p.jid);
    let ok = 0;
    try {
      const r = await sock.groupRequestParticipantsUpdate(from, lote, 'approve');
      ok = r.filter(x => String(x.status) === '200').length;
    } catch (e) { console.log('aceitar:', e.message); return resp(caixa('⚠️ *𝐎𝐏𝐒*', 'Não consegui aceitar.\nConfira se eu sou *admin*.')); }

    let corpo = '👥 Aceitos: ' + emo(ok) + '\n⏳ Ainda pendentes: ' + emo(pedidos.length - ok);
    if (ok < lote.length) corpo += '\n❌ Falharam: ' + emo(lote.length - ok);
    if (qtd > 10) corpo += '\n\n🛡️ O máximo é 🔟 por vez, pra evitar flood';
    return resp(caixa('✅ *𝐁𝐄𝐌-𝐕𝐈𝐍𝐃𝐎𝐒*', corpo));
  }
};
