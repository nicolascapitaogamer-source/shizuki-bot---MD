import { fazendaCmd } from '../../sistemas/fazenda.js';

export default {
  nomes: ["pescar"],
  async executar(__x) {
    await fazendaCmd(Object.assign({}, __x.utils, __x), 'pescar');
  }
};
