import { cmdHp } from '../../sistemas/hospital.js';

export default {
  nomes: ["hp"],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const u = shizukiUser(sender);
    await cmdHp({ sock, from, msg, sender, u, salvarShizuki });
  }
};
