import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["mudarnome"],
  async executar(__x) {
    await rodar(__x, 'mudarnome');
  }
};
