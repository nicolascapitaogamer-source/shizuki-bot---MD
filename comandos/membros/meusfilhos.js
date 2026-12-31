import { rodar } from '../../sistemas/relacao.js';

export default {
  nomes: ["meusfilhos","filhos"],
  async executar(__x) {
    await rodar(__x, 'meusfilhos');
  }
};
