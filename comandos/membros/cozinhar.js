import { ruralTela } from '../../sistemas/rural.js';

export default {
  nomes: ['cozinhar', 'cozinha'],
  async executar(__x) {
    await ruralTela(Object.assign({}, __x.utils, __x), 'cozinhar');
  }
};
