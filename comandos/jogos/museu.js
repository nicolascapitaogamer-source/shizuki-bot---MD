import { museuCmd } from '../../sistemas/luxo3.js';
export default {
  nomes: ["museu","museus"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Só em grupos!' }, { quoted: X.msg }); return; }
    await museuCmd(X);
  }
};
