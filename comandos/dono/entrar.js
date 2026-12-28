export default {
  nomes: ['entrar'],
  async executar(__x) {
    const { sock, from, msg, args, isDono } = Object.assign({}, __x.utils, __x);
    const dizer = (text) => sock.sendMessage(from, { text }, { quoted: msg });
    if (!isDono) return dizer('🚫 Só o dono.');
    const cod = (args || []).join(' ').match(/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9]{20,})/i)?.[1];
    if (!cod) return dizer('⚠️ Use: *!entrar <link do grupo>*');
    try {
      const info = await sock.groupGetInviteInfo(cod);
      await sock.groupAcceptInvite(cod);
      return dizer(info.joinApprovalMode
        ? '📨 Solicitação enviada pra *' + info.subject + '*. Falta um admin aprovar.'
        : '✅ Entrei no grupo *' + info.subject + '*!');
    } catch (e) {
      console.log('[ENTRAR]', e.message);
      return dizer('❌ Não consegui entrar. Link inválido, grupo cheio, já estou nele ou fui removido de lá.');
    }
  }
};
