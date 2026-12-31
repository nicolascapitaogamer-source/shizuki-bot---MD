import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["parto"],
  async executar(__x) {
    await rodar(__x, 'parto');
  }
};
