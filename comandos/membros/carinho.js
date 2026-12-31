import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["carinho"],
  async executar(__x) {
    await rodar(__x, 'carinho');
  }
};
