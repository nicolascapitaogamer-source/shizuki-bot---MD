import { abrirCarreira } from '../../sistemas/carreira.js';
export default {
  nomes: ["aposentar","aposentadoria"],
  async executar(__x) {
    const { sock, from, msg, sender, args, shizukiUser, salvarShizuki, SHIZUKI_DATA } = Object.assign({}, __x.utils, __x);
    await abrirCarreira('aposentar', sock, from, msg, sender, { args, shizukiUser, salvarShizuki, SHIZUKI_DATA });
  }
};
