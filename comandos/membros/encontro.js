import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["encontro"],
  async executar(__x) {
    await rodar(__x, 'encontro');
  }
};
