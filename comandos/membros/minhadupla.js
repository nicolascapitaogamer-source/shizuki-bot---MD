import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["minhadupla","dupla"],
  async executar(__x) {
    await rodar(__x, 'minhadupla');
  }
};
