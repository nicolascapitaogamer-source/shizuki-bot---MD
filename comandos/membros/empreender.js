import { empreenderCmd } from '../../sistemas/empreender.js';
export default {
  nomes: ["empreender"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }
    await empreenderCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki });
  }
};
