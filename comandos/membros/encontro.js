import { afeto } from '../../sistemas/relacao.js';

export default {
  nomes: ["encontro"],
  async executar(__x) {
    await afeto(__x, 'encontro');
  }
};
