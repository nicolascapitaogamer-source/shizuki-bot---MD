import { ruralCmd } from '../../sistemas/rural.js';

export default {
  nomes: ["fazenda"],
  async executar(__x) {
    await ruralCmd(Object.assign({}, __x.utils, __x));
  }
};
