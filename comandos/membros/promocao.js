import { abrirCarreira } from '../../sistemas/carreira.js';
export default {
  nomes: ["promocao","promoção"],
  async executar(__x) {
    const { sock, from, msg, sender, args, shizukiUser, salvarShizuki, SHIZUKI_DATA } = Object.assign({}, __x.utils, __x);
    await abrirCarreira('promo', sock, from, msg, sender, { args, shizukiUser, salvarShizuki, SHIZUKI_DATA });
  }
};
