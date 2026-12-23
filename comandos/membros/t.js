import { tCmd } from '../../sistemas/rgtake.js';
export default {
  nomes: ["t"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    await tCmd(X);
  }
};
