import { bancoCmd } from '../../sistemas/banco_luxo.js';
export default {
  nomes: ["carteira", "investimentos"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    if (!X.isGroup) { await X.sock.sendMessage(X.from, { text: '❌ Só em grupos!' }, { quoted: X.msg }); return; }
    await bancoCmd(X, 'carteira');
  }
};
