import { afeto } from '../../sistemas/relacao.js';

export default {
  nomes: ["carinho"],
  async executar(__x) {
    await afeto(__x, 'carinho');
  }
};
