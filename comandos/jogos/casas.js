import { casasCmd } from '../../sistemas/vida.js';
export default {
  nomes: ["casas","lojacasa"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    await casasCmd('casas', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki }, (X.args || []).join(' '));
  }
};
