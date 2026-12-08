import { abrirCarreira } from '../../sistemas/carreira.js';
export default {
  nomes: ["ferias","férias"],
  async executar(__x) {
    const { sock, from, msg, sender, args, shizukiUser, salvarShizuki, SHIZUKI_DATA } = Object.assign({}, __x.utils, __x);
    await abrirCarreira('ferias', sock, from, msg, sender, { args, shizukiUser, salvarShizuki, SHIZUKI_DATA });
  }
};
