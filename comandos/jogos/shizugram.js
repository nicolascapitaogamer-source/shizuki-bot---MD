import { instaCmd } from '../../sistemas/luxo3.js';
export default {
  nomes: ["shizugram","gram"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Só em grupos!' }, { quoted: X.msg }); return; }
    await instaCmd(X);
  }
};
