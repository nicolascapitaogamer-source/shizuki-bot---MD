export default {
  nomes: ["closegp"],
  async executar(__x) {
    const { getAdminFlag, carregarJSON, FILE_SCHEDULES, salvarJSON, isGroup, sock, from, msg, sender, args } = Object.assign({}, __x.utils, __x);

    if (!isGroup) {
      await sock.sendMessage(from, { text: '❌ Este comando só pode ser usado em grupos!' }, { quoted: msg });
      return;
    }

    try {
      const groupMetadata = await globalThis.__getGroupMetadata(from);
      const senderAdmin = getAdminFlag(groupMetadata.participants, sender);

      if (!senderAdmin) {
        await sock.sendMessage(from, { text: '🚫 Apenas administradores do grupo podem usar este comando!' }, { quoted: msg });
        return;
      }

      const horaDesejada = args[0];
      if (!horaDesejada || !/^\d{2}:\d{2}$/.test(horaDesejada)) {
        await sock.sendMessage(from, {
          text: '╭━━━〔 ⚠️ 𝐂𝐎𝐌𝐎 𝐔𝐒𝐀𝐑 ⚠️ 〕━━━╮\n┃\n┃ 📝 Use: *!closegp <hh:mm>*\n┃ 💡 Ex: *!closegp 22:00*\n┃\n╰━━━━━━━━━━━━━━━━━━━╯\n\n🌸 Shizuki Bot - MD 🌸'
        }, { quoted: msg });
        return;
      }

      let agendamentos = carregarJSON(FILE_SCHEDULES);
      agendamentos[`${from}_close`] = {
        type: 'close',
        groupId: from,
        horario: horaDesejada,
        tipo: 'close',
        adm: sender
      };
      salvarJSON(FILE_SCHEDULES, agendamentos);

      await sock.sendMessage(from, {
        text: `╭━━━〔 🔒 𝐅𝐄𝐂𝐇𝐀𝐌𝐄𝐍𝐓𝐎 𝐀𝐆𝐄𝐍𝐃𝐀𝐃𝐎 🔒 〕━━━╮\n┃\n┃ ⏰ Horário: *${horaDesejada}*\n┃\n┃ 💡 O grupo vai fechar *todo dia*\n┃    nesse horário, automaticamente.\n┃\n┃ 🗑️ Para cancelar: *!rmopengp*\n┃\n╰━━━━━━━━━━━━━━━━━━━╯\n\n🌸 Shizuki Bot - MD 🌸`
      }, { quoted: msg });

    } catch (err) {
      console.error('Erro no comando !closegp:', err);
      await sock.sendMessage(from, { text: '❌ Ocorreu um erro ao agendar fechamento do grupo.' }, { quoted: msg });
    }
  }
};
