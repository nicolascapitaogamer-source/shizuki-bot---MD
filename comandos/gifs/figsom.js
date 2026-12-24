// Gerado de index.js (case 'figsom', linha 8438)
export default {
  nomes: ["figsom","figvideo","figaudio","figurinhasom","audiosticker"],
  async executar(__x) {
    const { sock, from, msg } = Object.assign({}, __x.utils, __x);
    {
{
            const mf = await import('../../sistemas/figsom_audio.js');
            const d = Object.assign({}, __x.utils, __x);
            await mf.executar({ sock, from, msg, nomeDono: d.carregarConfig?.().nomeDono || d.config?.nomeDono || d.CONF?.nomeDono, nomeBot: d.carregarConfig?.().nomeBot || d.config?.nomeBot || d.CONF?.nomeBot });
          }
          return
    }
  }
};
