import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["prenatal"],
  async executar(__x) {
    await rodar(__x, 'prenatal');
  }
};
