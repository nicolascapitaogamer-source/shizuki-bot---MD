export default {
  nomes: ["play"],
  async executar(__x) {
    const { apiBronxys, args, sock, from, msg } = Object.assign({}, __x.utils, __x);
    const dizer = text => sock.sendMessage(from, { text }, { quoted: msg });
    const q = args.join(' ').trim();
    if (!q) return dizer('🎧 Exemplo: *!play nome da música*');
    if (!apiBronxys.getApiKey()) return dizer('🔑 API não configurada.');
    try {
      const busca = await apiBronxys.pesquisarYtb(q);
      const item = busca?.data?.[0];
      if (!item) return dizer('❌ Música não encontrada.');
      if (String(item.tempo || '').length >= 7) return dizer('⏰ Esse conteúdo é muito longo.');

      const capa = [
        '╭─── 🎧 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐏𝐋𝐀𝐘 🎧 ───╮',
        '',
        '  🎵 *' + (item.titulo || q) + '*',
        '',
        '  ⏱️ ' + (item.tempo || 'Não informado'),
        '  📅 ' + (item.postado || 'Não informado'),
        '',
        '  ◉━━━━━━─────── ' + (item.tempo || ''),
        '  ⇆   ◁   ❚❚   ▷   ↻',
        '',
        '╰──── ⏳ _Enviando áudio..._ ────╯'
      ].join('\n');
      try {
        if (!item.thumb) throw new Error('sem capa');
        await sock.sendMessage(from, { image: { url: item.thumb }, caption: capa }, { quoted: msg });
      } catch (e) { await dizer(capa); }

      const audio = await apiBronxys.playAudio(q);
      if (!audio.ok) return dizer('❌ Não consegui baixar o áudio.');
      await sock.sendMessage(from, { audio: audio.buffer, mimetype: 'audio/mpeg', fileName: 'musica.mp3' }, { quoted: msg });
    } catch (e) {
      console.error('Erro play:', e.message);
      await dizer('❌ Erro ao buscar a música.');
    }
  }
};
