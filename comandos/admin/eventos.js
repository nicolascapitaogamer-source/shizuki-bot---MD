import { eventosCmd } from '../../sistemas/eventos.js';
export default {
  nomes: ["eventos"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Só em grupos!' }, { quoted: X.msg }); return; }
    let adm = !!X.isDono;
    try { if (!adm) { const gm = await globalThis.__getGroupMetadata(X.from); adm = !!X.getAdminFlag(gm.participants, X.sender); } } catch (e) {}
    await eventosCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, adm, carregarJSON: X.carregarJSON });
  }
};
