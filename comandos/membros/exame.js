import { cmdExame } from '../../sistemas/hospital.js';

export default {
  nomes: ["exame"],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const u = shizukiUser(sender);
    await cmdExame({ sock, from, msg, sender, u, salvarShizuki });
  }
};
