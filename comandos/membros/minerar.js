import { fazendaCmd } from '../../sistemas/fazenda.js';

export default {
  nomes: ["minerar"],
  async executar(__x) {
    await fazendaCmd(Object.assign({}, __x.utils, __x), 'minerar');
  }
};
