import fs from 'fs';
export const PASTA = './gifs_cmd';
export const arquivo = c => PASTA + '/' + String(c || '').toLowerCase() + '.mp4';

// coloca o GIF na primeira resposta de texto do comando
export function comGift(sock, cmd) {
  const f = arquivo(cmd);
  if (!/^[^./\\]+$/.test(String(cmd || '')) || !fs.existsSync(f)) return sock;
  let usado = false;
  const enviar = async (jid, c, o) => {
    if (usado || !c || typeof c.text !== 'string' || c.edit) return sock.sendMessage(jid, c, o);
    usado = true;
    const gif = { video: fs.readFileSync(f), gifPlayback: true };
    if (c.text.length > 1000) {
      await sock.sendMessage(jid, gif, o);
      return sock.sendMessage(jid, c, o);
    }
    return sock.sendMessage(jid, { ...gif, caption: c.text, mentions: c.mentions, contextInfo: c.contextInfo }, o);
  };
  return new Proxy(sock, { get: (t, p) => p === 'sendMessage' ? enviar : (typeof t[p] === 'function' ? t[p].bind(t) : t[p]) });
}
