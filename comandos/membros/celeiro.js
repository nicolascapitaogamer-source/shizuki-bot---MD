import { ruralTela } from '../../sistemas/rural.js';

export default {
  nomes: ['celeiro'],
  async executar(__x) {
    await ruralTela(Object.assign({}, __x.utils, __x), 'celeiro');
  }
};
