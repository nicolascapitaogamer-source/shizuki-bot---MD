import { ruralTela } from '../../sistemas/rural.js';

export default {
  nomes: ['apiario', 'apiário'],
  async executar(__x) {
    await ruralTela(Object.assign({}, __x.utils, __x), 'apiario');
  }
};
