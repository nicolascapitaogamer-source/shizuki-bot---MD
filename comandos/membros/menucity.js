import { abrirMenuShizuki } from '../../sistemas/menu_shizuki.js';

export default {
  nomes: ["menucity", "cidade"],
  async executar(__x) {
    const { shizukiUser, sock, from, msg, sender } = Object.assign({}, __x.utils, __x);
    let u = null;
    try { u = shizukiUser(sender); } catch {}
    await abrirMenuShizuki(sock, from, msg, sender, u);
  }
};
