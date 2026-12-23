import { rgtakeCmd } from '../../sistemas/rgtake.js';
export default {
  nomes: ["rgtake"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    await rgtakeCmd(X);
  }
};
