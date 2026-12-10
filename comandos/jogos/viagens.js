import { viagensCmd } from '../../sistemas/viagens.js';
export default {
  nomes: ["viagens", "viajar"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Só em grupos!' }, { quoted: X.msg }); return; }
    await viagensCmd(X);
  }
};
