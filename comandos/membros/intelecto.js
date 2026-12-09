import { intelectoCmd } from '../../sistemas/intelecto.js';
export default {
  nomes: ["intelecto"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }
    await intelectoCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser });
  }
};
