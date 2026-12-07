import { cmdCadeia } from '../../sistemas/cadeia.js';

export default {
  nomes: ["cadeia"],
  async executar(__x) {
    const { shizukiUser, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const u = shizukiUser(sender);
    await cmdCadeia({ sock, from, msg, sender, u });
  }
};
