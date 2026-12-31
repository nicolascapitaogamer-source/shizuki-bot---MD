import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["pensao","pensão"],
  async executar(__x) {
    await rodar(__x, 'pensao');
  }
};
