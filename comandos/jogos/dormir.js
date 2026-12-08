import { dormirCmd } from '../../sistemas/dormir.js';
export default {
  nomes: ["dormir"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    await dormirCmd({ sock: X.sock, from: X.from, msg: X.msg, sender: X.sender, shizukiUser: X.shizukiUser, salvarShizuki: X.salvarShizuki });
  }
};
