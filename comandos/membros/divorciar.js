import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["divorciar","divorcio"],
  async executar(__x) {
    await rodar(__x, 'divorciar');
  }
};
