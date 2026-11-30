export default {
  nomes: ["rmopengp"],
  async executar(__x) {
    const { getAdminFlag, carregarJSON, FILE_SCHEDULES, salvarJSON, isGroup, sock, from, msg, sender, isDono } = Object.assign({}, __x.utils, __x);

    if (!isGroup) { await sock.sendMessage(from, { text: '❌ Só em grupos!' }, { quoted: msg }); return; }
    const gm = await globalThis.__getGroupMetadata(from);
    const ehAdm = !!getAdminFlag(gm.participants, sender);
    if (!ehAdm && !isDono) {
      await sock.sendMessage(from, { text: '🚫 Apenas admins do grupo!' }, { quoted: msg });
      return;
    }

    let agendamentos = carregarJSON(FILE_SCHEDULES);
    let removidoOpen = false, removidoClose = false;

    if (agendamentos[`${from}_open`]) { delete agendamentos[`${from}_open`]; removidoOpen = true; }
    if (agendamentos[`${from}_close`]) { delete agendamentos[`${from}_close`]; removidoClose = true; }

    for (const k of Object.keys(agendamentos)) {
      if (agendamentos[k].groupId === from && agendamentos[k].tipo === 'open') { delete agendamentos[k]; removidoOpen = true; }
      if (agendamentos[k].groupId === from && agendamentos[k].tipo === 'close') { delete agendamentos[k]; removidoClose = true; }
    }

    if (removidoOpen || removidoClose) {
      salvarJSON(FILE_SCHEDULES, agendamentos);
      const linhas = [];
      if (removidoOpen) linhas.push('┃ 🔓 Abertura removida');
      if (removidoClose) linhas.push('┃ 🔒 Fechamento removido');
      await sock.sendMessage(from, {
        text: `╭━━━〔 🗑️ 𝐀𝐆𝐄𝐍𝐃𝐀𝐌𝐄𝐍𝐓𝐎 𝐑𝐄𝐌𝐎𝐕𝐈𝐃𝐎 🗑️ 〕━━━╮\n┃\n${linhas.join('\n')}\n┃\n┃ 💡 O grupo não abre/fecha mais sozinho.\n┃\n╰━━━━━━━━━━━━━━━━━━━╯\n\n🌸 Shizuki Bot - MD 🌸`
      }, { quoted: msg });
    } else {
      await sock.sendMessage(from, { text: 'ℹ️ Não há nenhum agendamento de abertura/fechamento neste grupo.' }, { quoted: msg });
    }
  }
};
