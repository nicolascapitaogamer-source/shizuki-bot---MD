import { viajarCmd } from '../../sistemas/viagens.js';
export default {
  nomes: ["viajar"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Só em grupos!' }, { quoted: X.msg }); return; }
    await viajarCmd(X);
  }
};
