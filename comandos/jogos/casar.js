import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["casar"],
  async executar(__x) {
    await rodar(__x, 'casar');
  }
};
