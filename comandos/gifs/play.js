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

      console.log('[play] campos da API:', Object.keys(item).join(','));
      const pegar = (...k) => { for (const x of k) if (item[x] !== undefined && item[x] !== null && item[x] !== '') return item[x]; return null; };
      const num = v => v === null ? null : (typeof v === 'number' || /^\d+$/.test(String(v))) ? Number(v).toLocaleString('pt-BR') : String(v);
      const canal = pegar('canal', 'channel', 'autor', 'author', 'cantor', 'artista');
      const views = num(pegar('views', 'visualizacoes', 'visualizações', 'view', 'viewCount'));
      const likes = num(pegar('likes', 'curtidas', 'like', 'likeCount'));
      const capa = [
        '╭━━━━━━━━━━━━━━━━━━━━━╮',
        '      🎧 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐏𝐋𝐀𝐘 🎧',
        '╰━━━━━━━━━━━━━━━━━━━━━╯',
        '',
        '🎵 *' + (item.titulo || q) + '*',
        ...(canal ? ['🎤 _' + canal + '_'] : []),
        '',
        '╭─〔 📊 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐂̧𝐎̃𝐄𝐒 〕─╮',
        '│ 📅 Publicado: *' + (item.postado || 'Não informado') + '*',
        '│ ⏱️ Duração: *' + (item.tempo || 'Não informada') + '*',
        ...(views ? ['│ 👁️ Views: *' + views + '*'] : []),
        ...(likes ? ['│ ❤️ Curtidas: *' + likes + '*'] : []),
        '╰───────────────────╯',
        '',
        '▶️ ━●─────────── 0:00 / ' + (item.tempo || '0:00'),
        '⇆   ⏮   ⏯   ⏭   🔁',
        '',
        '🎶 _Enviando seu áudio..._ ⏳'
      ].join('\n');
      try {
        if (!item.thumb) throw new Error('sem capa');
        await sock.sendMessage(from, { image: { url: item.thumb }, caption: capa }, { quoted: msg });
      } catch (e) { await dizer(capa); }

      let audio, tent = 0;
      const nomes = [q, (item.titulo || q)];
      while (tent < 3) {
        audio = await apiBronxys.playAudio(nomes[tent === 2 ? 1 : 0]);
        if (audio.ok) break;
        tent++;
        console.error('[play] tentativa ' + tent + ' falhou:', JSON.stringify({ erro: audio.erro, status: audio.status, msg: audio.msg }));
        if (tent < 3) await new Promise(r => setTimeout(r, audio.status === 504 ? 10000 : 3000));
      }
      if (!audio.ok) {
        const motivo = audio.status ? 'a API respondeu erro ' + audio.status : audio.msg ? 'a API não respondeu a tempo' : 'a API devolveu um áudio vazio';
        return dizer(audio.status === 504 ? '⏳ A API de músicas está lenta agora.\n💡 Tente de novo em 1 minuto. Se for a mesma música, a segunda vez costuma ir mais rápido.' : '❌ Não consegui baixar o áudio (' + motivo + ').\n💡 Tente de novo ou use o nome do cantor junto.');
      }
      await sock.sendMessage(from, { audio: audio.buffer, mimetype: 'audio/mpeg', fileName: 'musica.mp3' }, { quoted: msg });
    } catch (e) {
      console.error('Erro play:', e.message);
      await dizer('❌ Erro ao buscar a música.');
    }
  }
};
