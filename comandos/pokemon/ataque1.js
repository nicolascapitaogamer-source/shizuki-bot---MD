export default {
  nomes: ["ataque1", "ataque2", "ataque3"],
  async executar(__x) {
    const { sock, from, msg } = Object.assign({}, __x.utils, __x);
    await sock.sendMessage(from, { text: '⚔️ Os ataques agora são por marcação!\n\n✍️ Marque a mensagem do turno e responda com o *número* ou o *nome* do ataque.' }, { quoted: msg });
  }
};
