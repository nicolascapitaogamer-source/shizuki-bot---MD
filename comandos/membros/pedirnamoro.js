import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["pedirnamoro"],
  async executar(__x) {
    await rodar(__x, 'pedirnamoro');
  }
};
