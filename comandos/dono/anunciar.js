const key = j => String(j || '').split('@')[0].split(':')[0];
const esperar = ms => new Promise(r => setTimeout(r, ms));
export default {
  nomes: ["anunciar"],
  async executar(__x) {
    const X = Object.assign({}, __x.utils, __x);
    const { sock, from, msg, sender, args } = X;
    const dizer = text => sock.sendMessage(from, { text }, { quoted: msg });
    let lider = false;
    try { lider = (X.carregarConfig?.().lideres || []).some(l => l && key(l) === key(sender)); } catch (e) {}
    if (!X.isDono && !lider) return dizer('🚫 Só o dono e os líderes podem usar este comando.');

    const q = msg.message.extendedTextMessage?.contextInfo?.quotedMessage;
    const texto = (q?.conversation || q?.extendedTextMessage?.text || args.join(' ')).trim();
    if (!texto) return dizer('⚠️ Escreva o texto ou marque uma mensagem.\n\nEx: *!anunciar Bot alugado! Chame o dono.*');

    let grupos;
    try { grupos = Object.values(await sock.groupFetchAllParticipating()); }
    catch (e) { return dizer('❌ Não consegui listar os grupos. Tente de novo em instantes.'); }
    if (!grupos.length) return dizer('❌ O bot não está em nenhum grupo.');

    await dizer('📢 Enviando para *' + grupos.length + '* grupos, com intervalo de segurança.\n⏳ Aguarde o relatório.');

    const eu = [key(sock.user?.id), key(sock.user?.lid)].filter(Boolean);
    let ok = 0, marcou = 0, falhou = 0;
    for (const g of grupos) {
      try {
        const bot = (g.participants || []).find(p => eu.includes(key(p.id)) || eu.includes(key(p.lid)) || eu.includes(key(p.phoneNumber)));
        const adm = !!bot?.admin;
        const dados = { text: texto };
        if (adm) dados.mentions = g.participants.map(p => p.id);
        await sock.sendMessage(g.id, dados);
        ok++; if (adm) marcou++;
      } catch (e) {
        falhou++;
        console.error('[anunciar] falhou em', g.id, e.message);
      }
      await esperar(3000 + Math.floor(Math.random() * 2000));
    }
    await dizer('╭━━━〔 📢 𝐑𝐄𝐋𝐀𝐓𝐎́𝐑𝐈𝐎 〕━━━╮\n┃\n┃ ✅ Enviados: *' + ok + '*\n┃ 👥 Com marcação: *' + marcou + '*\n┃ ❌ Falhas: *' + falhou + '*\n┃\n╰━━━━━━━━━━━━━━━━━━╯');
  }
};
