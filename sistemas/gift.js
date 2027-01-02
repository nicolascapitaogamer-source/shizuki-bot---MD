import fs from 'fs';
export const PASTA = './gifs_cmd';
export const arquivo = c => PASTA + '/' + String(c || '').toLowerCase() + '.mp4';
export const arquivoFoto = c => PASTA + '/' + String(c || '').toLowerCase() + '.jpg';

const origem = new Map();
const usados = new WeakSet();
const RESPOSTA = /^(\d{1,2}|s|n|sim|nao|não)$/i;
const temGif = c => /^[^./\\]+$/.test(String(c || '')) && (fs.existsSync(arquivo(c)) || fs.existsSync(arquivoFoto(c)));
export function esquecer(id) { origem.delete(id); }

function lembrar(env, cmd) {
  const id = env?.key?.id;
  if (!id) return;
  origem.set(id, cmd);
  if (origem.size > 1000) origem.delete(origem.keys().next().value);
}

async function mandar(envio, cmd, jid, c, o) {
  const gif = fs.existsSync(arquivo(cmd))
    ? { video: fs.readFileSync(arquivo(cmd)), gifPlayback: true }
    : { image: fs.readFileSync(arquivoFoto(cmd)) };
  let env;
  if (c.text.length > 1000) {
    await envio(jid, gif, o);
    env = await envio(jid, c, o);
  } else {
    env = await envio(jid, { ...gif, caption: c.text, mentions: c.mentions, contextInfo: c.contextInfo }, o);
  }
  lembrar(env, cmd);
  return env;
}

// respostas por número ou SIM/NÃO herdam o GIF do comando de origem
function instalar(sock) {
  if (sock.__gift) return;
  sock.__gift = true;
  const original = sock.sendMessage.bind(sock);
  sock.sendMessage = async (jid, c, o) => {
    const q = o?.quoted?.message;
    const r = (q?.ephemeralMessage?.message || q)?.extendedTextMessage;
    const cmd = origem.get(r?.contextInfo?.stanzaId);
    if (!cmd || !c || typeof c.text !== 'string' || c.edit || usados.has(o.quoted) ||
        !RESPOSTA.test(String(r.text || '').trim()) || !temGif(cmd)) return original(jid, c, o);
    usados.add(o.quoted);
    return mandar(original, cmd, jid, c, o);
  };
}

// coloca o GIF na primeira resposta de texto do comando
export function comGift(sock, cmd) {
  instalar(sock);
  if (!temGif(cmd)) return sock;
  let usado = false;
  const enviar = async (jid, c, o) => {
    // troca a midia original do comando pela do !gift
    if (!usado && c && !c.edit && (c.video || c.image) && typeof c.caption === 'string') {
      usado = true;
      return mandar((...x) => sock.sendMessage(...x), cmd, jid, { text: c.caption, mentions: c.mentions, contextInfo: c.contextInfo }, o);
    }
    if (usado || !c || typeof c.text !== 'string' || c.edit) {
      const env = await sock.sendMessage(jid, c, o);
      lembrar(env, cmd);
      return env;
    }
    usado = true;
    return mandar((...a) => sock.sendMessage(...a), cmd, jid, c, o);
  };
  return new Proxy(sock, { get: (t, p) => p === 'sendMessage' ? enviar : (typeof t[p] === 'function' ? t[p].bind(t) : t[p]) });
}
