import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["terminar"],
  async executar(__x) {
    await rodar(__x, 'terminar');
  }
};
