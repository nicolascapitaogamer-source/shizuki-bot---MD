import fs from 'fs';

const ARQ = './antiban.json';
let ativo = false;
try { ativo = !!JSON.parse(fs.readFileSync(ARQ, 'utf8')).ativo; } catch (e) {}
let pausa = 0, pausaDM = 0, motivo = '';
let eventos = [], envios = [];
const porChat = new Map(), filas = new Map(), vistos = new Set(), repetidas = new Map();
const espera = (ms) => new Promise(r => setTimeout(r, ms));

function salvar() { try { fs.writeFileSync(ARQ, JSON.stringify({ ativo })); } catch (e) {} }
function risco() {
  eventos = eventos.filter(e => Date.now() - e.t < 600000);
  return Math.min(100, eventos.reduce((s, e) => s + e.p, 0));
}
function registrar(pontos) {
  eventos.push({ t: Date.now(), p: pontos });
  if (risco() >= 60) { pausa = Date.now() + 300000; motivo = 'muitos erros ou quedas'; }
}
export function ativar() { ativo = true; salvar(); }
export function desativar() { ativo = false; pausa = 0; pausaDM = 0; eventos = []; salvar(); }
export function getStatus() {
  envios = envios.filter(t => Date.now() - t < 60000);
  const pausado = Date.now() < Math.max(pausa, pausaDM);
  return { ativo, pausado, motivo: pausado ? motivo : '', enviadasUltimoMinuto: envios.length, risco: risco() };
}

export function instalar(sock) {
  const original = sock.sendMessage.bind(sock);
  sock.ev.on('connection.update', (u) => {
    if (u.connection !== 'close') return;
    const cod = u.lastDisconnect?.error?.output?.statusCode;
    if (cod === 515) return;
    registrar(cod === 401 ? 60 : cod === 403 ? 40 : 20);
  });
  sock.ev.on('messages.update', (lista) => {
    for (const m of lista) {
      if ((m.update?.messageStubParameters || []).map(String).includes('463')) {
        pausaDM = Date.now() + 300000; motivo = 'timelock 463';
      }
    }
  });

  async function enviar(jid, conteudo, opcoes) {
    const texto = conteudo.text || conteudo.caption || '';
    const espontanea = !opcoes?.quoted;
    if (espontanea && Date.now() < pausa) return { key: {} };
    if (Date.now() < pausaDM && !jid.endsWith('@g.us') && !vistos.has(jid)) return { key: {} };
    if (espontanea && texto && !conteudo.mentions?.length) {
      const chats = repetidas.get(texto) || new Map();
      for (const [c, t] of chats) if (Date.now() - t > 3600000) chats.delete(c);
      if (!chats.has(jid) && chats.size >= 2) return { key: {} };
      chats.set(jid, Date.now());
      repetidas.set(texto, chats);
      if (repetidas.size > 500) repetidas.delete(repetidas.keys().next().value);
    }
    let lista = (porChat.get(jid) || []).filter(t => Date.now() - t < 60000);
    if (lista.length >= 8) await espera(60000 - (Date.now() - lista[0]));
    let ms = 1500 + Math.random() * 3500;
    if (!vistos.has(jid)) ms += 3000;
    if (texto) {
      try { await sock.sendPresenceUpdate('composing', jid); } catch (e) {}
      ms = Math.max(ms, Math.min(texto.length * 20, 5000));
    }
    await espera(ms);
    lista = (porChat.get(jid) || []).filter(t => Date.now() - t < 60000);
    lista.push(Date.now());
    porChat.set(jid, lista);
    envios.push(Date.now());
    vistos.add(jid);
    try { return await original(jid, conteudo, opcoes); }
    catch (e) {
      if (String(e?.message).includes('463')) { pausaDM = Date.now() + 300000; motivo = 'timelock 463'; }
      registrar(5);
      throw e;
    }
  }

  sock.sendMessage = (jid, conteudo, opcoes) => {
    if (!ativo || conteudo.delete || conteudo.react || conteudo.edit) return original(jid, conteudo, opcoes);
    const vez = (filas.get(jid) || Promise.resolve()).catch(() => {}).then(() => enviar(jid, conteudo, opcoes));
    filas.set(jid, vez);
    return vez;
  };
}
