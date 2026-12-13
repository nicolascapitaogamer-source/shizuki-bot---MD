import { bloqCmd } from '../../sistemas/bloqueio.js';
export default {
  nomes: ["desbloquear"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    await bloqCmd(X, 'desbloquear');
  }
};
