import { cmdInternar } from '../../sistemas/hospital.js';

export default {
  nomes: ["internar"],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const u = shizukiUser(sender);
    await cmdInternar({ sock, from, msg, sender, u, salvarShizuki });
  }
};
