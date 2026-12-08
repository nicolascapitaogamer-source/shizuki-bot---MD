import { abrirNoticias } from '../../sistemas/noticias.js';
export default {
  nomes: ["vernoticias","noticias","shizukinews"],
  async executar(__x) {
    const { sock, from, msg, sender, shizukiUser } = Object.assign({}, __x.utils, __x);
    await abrirNoticias(sock, from, msg, sender, { shizukiUser });
  }
};
