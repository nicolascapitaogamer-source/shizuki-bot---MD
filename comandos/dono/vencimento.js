import { vencimentoCmd } from '../../sistemas/vencimento.js';
export default {
  nomes: ["vencimento"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Use este comando dentro do grupo!' }, { quoted: X.msg }); return; }
    await vencimentoCmd(X);
  }
};
