import { afeto } from '../../sistemas/relacao.js';

export default {
  nomes: ["presente"],
  async executar(__x) {
    await afeto(__x, 'presente');
  }
};
