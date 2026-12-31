import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["bebe"],
  async executar(__x) {
    await rodar(__x, 'bebe');
  }
};
