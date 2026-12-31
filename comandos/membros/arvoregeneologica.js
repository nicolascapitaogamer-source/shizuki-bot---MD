import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["arvoregeneologica","arvore","familia"],
  async executar(__x) {
    await rodar(__x, 'arvoregeneologica');
  }
};
