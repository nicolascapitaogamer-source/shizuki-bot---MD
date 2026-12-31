import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["adotar"],
  async executar(__x) {
    await rodar(__x, 'adotar');
  }
};
