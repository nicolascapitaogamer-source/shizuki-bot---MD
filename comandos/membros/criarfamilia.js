import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["criarfamilia"],
  async executar(__x) {
    await rodar(__x, 'criarfamilia');
  }
};
