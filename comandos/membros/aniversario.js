import { vida2Cmd } from '../../sistemas/vida2.js';
export default {
  nomes: ["aniversario","meuaniversario"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: 'Esse comando só funciona em grupo.' }, { quoted: X.msg }); return; }
    await vida2Cmd('niver', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki, args: X.args || [] });
  }
};
