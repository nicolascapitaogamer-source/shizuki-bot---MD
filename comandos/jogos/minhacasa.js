import { casasCmd } from '../../sistemas/vida.js';
export default {
  nomes: ["minhacasa"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    await casasCmd('minhacasa', { sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki }, (X.args || []).join(' '));
  }
};
