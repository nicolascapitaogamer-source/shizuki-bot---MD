import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { spawn, execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import * as B from '@whiskeysockets/baileys';

const BB = { ...(B.default || {}), ...B };
const { downloadContentFromMessage, proto, prepareWAMessageMedia } = BB;
const execFileP = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAX_SEGUNDOS = 60;
const MAX_VISUAL = 20;
const DIR_PERSONALIZE = path.join(__dirname, 'personalize_aqui');
const CHAVE_PATCH = Symbol.for('shizuki.audioSticker.encoder');

function desembrulhar(m) {
  if (!m) return {};
  return m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m;
}
async function baixar(conteudo, tipo) {
  const stream = await downloadContentFromMessage(conteudo, tipo);
  const partes = [];
  for await (const c of stream) partes.push(c);
  return Buffer.concat(partes);
}
const pastaTemp = p => fs.mkdtempSync(path.join(os.tmpdir(), p));
const limparPasta = d => { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} };

function baseDoUsuario() {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const p = path.join(DIR_PERSONALIZE, 'fig_audio_base.' + ext);
    try { if (fs.existsSync(p)) return { buffer: fs.readFileSync(p), ext }; } catch {}
  }
  return null;
}
function gerarBasePPM() {
  const T = 512;
  const head = Buffer.from('P6\n' + T + ' ' + T + '\n255\n');
  const px = Buffer.alloc(T * T * 3);
  let i = 0;
  for (let y = 0; y < T; y++) {
    const t = 1 - y / (T - 1);
    const g = Math.round(20 + 40 * t), b = Math.round(60 + 140 * t);
    for (let x = 0; x < T; x++) { px[i++] = 0; px[i++] = g; px[i++] = b; }
  }
  return { buffer: Buffer.concat([head, px]), ext: 'ppm' };
}
function rodarFFmpeg(args, timeoutMs = 90000) {
  return new Promise((ok, no) => {
    const p = spawn('ffmpeg', args);
    let err = '';
    p.stderr.on('data', d => { err += d; if (err.length > 8000) err = err.slice(-4000); });
    const t = setTimeout(() => { p.kill('SIGKILL'); no(new Error('ffmpeg demorou demais')); }, timeoutMs);
    p.on('error', e => { clearTimeout(t); no(e); });
    p.on('close', c => { clearTimeout(t); c === 0 ? ok() : no(new Error('ffmpeg falhou (' + c + '): ' + err.trim().split('\n').slice(-3).join(' | '))); });
  });
}
async function detectarCrop(videoPath, limite) {
  try {
    const { stderr } = await execFileP('ffmpeg', ['-i', videoPath, '-t', String(limite), '-vf', 'cropdetect=24:2:0', '-f', 'null', '-'], { timeout: 20000, maxBuffer: 10 * 1024 * 1024 });
    const m = stderr.match(/crop=\S+/g);
    return m ? m[m.length - 1] : null;
  } catch (e) {
    const m = (e?.stderr || '').match(/crop=\S+/g);
    return m ? m[m.length - 1] : null;
  }
}
async function extrairFrame(videoPath, segundos) {
  const dir = pastaTemp('figsom-frame-');
  try {
    const out = path.join(dir, 'frame.jpg');
    const off = Math.min(0.4, Math.max(0, (segundos || 1) / 4));
    try { await rodarFFmpeg(['-y', '-ss', String(off), '-i', videoPath, '-vframes', '1', '-q:v', '3', out]); }
    catch { await rodarFFmpeg(['-y', '-i', videoPath, '-vframes', '1', '-q:v', '3', out]); }
    return { buffer: fs.readFileSync(out), ext: 'jpg' };
  } catch (e) { return null; } finally { limparPasta(dir); }
}
async function extrairAudio(videoPath) {
  const dir = pastaTemp('figsom-audio-');
  try {
    const out = path.join(dir, 'audio.ogg');
    try { await rodarFFmpeg(['-y', '-i', videoPath, '-vn', '-c:a', 'libopus', '-b:a', '96k', '-ar', '48000', '-ac', '1', out]); }
    catch (e) { throw new Error('esse vídeo não parece ter áudio (ou o áudio não pôde ser lido).'); }
    return fs.readFileSync(out);
  } finally { limparPasta(dir); }
}
async function criarWebpAnimado(videoPath, crop) {
  const dir = pastaTemp('figsom-anim-');
  try {
    const w = path.join(dir, 'anim.webp'), best = path.join(dir, 'best.webp');
    const base = (crop ? crop + ',' : '') + 'fps=__FPS__,scale=512:512:force_original_aspect_ratio=increase,crop=512:512,setsar=1';
    const tentar = async (fps, q) => {
      await rodarFFmpeg(['-y', '-i', videoPath, '-t', String(MAX_VISUAL), '-vf', base.replace('__FPS__', String(fps)), '-c:v', 'libwebp', '-compression_level', '2', '-loop', '0', '-q:v', String(q), '-an', w]);
      if (fs.statSync(w).size < 1000000) { fs.copyFileSync(w, best); return true; }
      return false;
    };
    let ok = false;
    for (const fps of [15, 12, 10, 8, 5]) {
      let coube; try { coube = await tentar(fps, 50); } catch { coube = false; }
      if (coube) { ok = true; break; }
      let min; try { min = await tentar(fps, 5); } catch { min = false; }
      if (!min) continue;
      ok = true;
      let lo = 5, hi = 50;
      while (hi - lo > 3) {
        const meio = (lo + hi) >> 1;
        let passou; try { passou = await tentar(fps, meio); } catch { passou = false; }
        if (passou) lo = meio; else hi = meio;
      }
      break;
    }
    return ok ? fs.readFileSync(best) : null;
  } catch (e) { console.log('[figsom] animar falhou:', e.message); return null; } finally { limparPasta(dir); }
}
async function criarWebp(img) {
  const dir = pastaTemp('figsom-webp-');
  try {
    const ip = path.join(dir, 'img.' + img.ext), op = path.join(dir, 'fig.webp');
    fs.writeFileSync(ip, img.buffer);
    let buf = null;
    for (const q of [70, 45, 25]) {
      await rodarFFmpeg(['-y', '-i', ip, '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512', '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(q), '-frames:v', '1', '-an', op]);
      buf = fs.readFileSync(op);
      if (buf.length <= 300 * 1024) break;
    }
    return buf;
  } finally { limparPasta(dir); }
}
async function criarVideoDeVideo(videoPath, audio, segundos) {
  const dir = pastaTemp('figsom-remux-');
  try {
    const ap = path.join(dir, 'audio.ogg'), op = path.join(dir, 'saida.mp4');
    fs.writeFileSync(ap, audio);
    const lim = Math.min(MAX_SEGUNDOS, Math.ceil(segundos || MAX_SEGUNDOS) + 1);
    await rodarFFmpeg(['-y', '-i', videoPath, '-i', ap, '-t', String(lim), '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=yuv420p', '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-ac', '1', '-shortest', '-movflags', '+faststart', op]);
    return fs.readFileSync(op);
  } finally { limparPasta(dir); }
}
async function criarVideo(img, audio, segundos) {
  const dir = pastaTemp('figsom-video-');
  try {
    const ip = path.join(dir, 'img.' + img.ext), ap = path.join(dir, 'audio.ogg'), op = path.join(dir, 'saida.mp4');
    fs.writeFileSync(ip, img.buffer);
    fs.writeFileSync(ap, audio);
    const lim = Math.min(MAX_SEGUNDOS, Math.ceil(segundos || MAX_SEGUNDOS) + 1);
    await rodarFFmpeg(['-y', '-loop', '1', '-framerate', '10', '-i', ip, '-i', ap, '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-ac', '1', '-t', String(lim), '-shortest', '-movflags', '+faststart', op]);
    return fs.readFileSync(op);
  } finally { limparPasta(dir); }
}
function garantirPatchProto() {
  const Msg = proto?.Message;
  if (!Msg || typeof Msg.encode !== 'function' || typeof Msg.FutureProofMessage?.encode !== 'function' || typeof Msg.StickerMessage?.encode !== 'function' || typeof Msg.AudioMessage?.encode !== 'function') {
    throw new Error('a versão da Baileys não possui os tipos necessários.');
  }
  if (Msg[CHAVE_PATCH]) return;
  const tipos = [
    [Msg, 'audioStickerMessage', 1074, Msg.FutureProofMessage],
    [Msg.StickerMessage, 'audioMessage', 210, Msg.AudioMessage]
  ];
  for (const [tipo, campo, tag, schema] of tipos) {
    const orig = tipo.encode;
    tipo.encode = function (m, w) {
      const r = orig.call(this, m, w);
      if (m[campo]) return schema.encode(m[campo], r.uint32(tag).fork()).ldelim();
      return r;
    };
  }
  Object.defineProperty(Msg, CHAVE_PATCH, { value: true });
}
async function enviarFigComAudio(sock, chat, webp, audioMsg, animado) {
  garantirPatchProto();
  const midia = await prepareWAMessageMedia({ sticker: webp }, { upload: sock.waUploadToServer });
  if (!midia?.stickerMessage) throw new Error('não consegui preparar a figurinha.');
  midia.stickerMessage.width = 512;
  midia.stickerMessage.height = 512;
  midia.stickerMessage.isAnimated = !!animado;
  midia.stickerMessage.audioMessage = audioMsg;
  await sock.relayMessage(chat, { proto: midia, audioStickerMessage: { message: midia }, messageContextInfo: { messageSecret: crypto.randomBytes(32) } }, {});
}

function criarComando(modo) {
  return async function executar(ctx) {
    const { sock, msg } = ctx;
    const chat = ctx.idChat || ctx.from;
    const p = ctx.PREFIXO || '!';
    const m = desembrulhar(msg.message);
    const c = (m.extendedTextMessage || m.imageMessage || m.videoMessage || {}).contextInfo;
    const citada = desembrulhar(c?.quotedMessage);
    const audioCit = citada?.audioMessage;
    const videoCit = citada?.videoMessage;
    const fonte = audioCit || videoCit;
    const dizer = t => sock.sendMessage(chat, { text: t }, { quoted: msg });

    if (!fonte) return dizer('❌ Responda a um *áudio* ou a um *vídeo* para criar a figurinha com som.\n\n> *' + p + 'figsom* responde o áudio/vídeo (anima se for vídeo)\n> Ou mande uma *imagem* com a legenda *' + p + 'figsom* respondendo o áudio/vídeo.');
    if ((fonte.seconds || 0) > MAX_SEGUNDOS) return dizer('❌ Áudio/vídeo muito longo! O máximo é *' + MAX_SEGUNDOS + 's*.');
    await dizer('⏳ Criando sua figurinha com áudio...');

    let srcDir = null;
    try {
      let videoPath = null;
      if (videoCit) {
        srcDir = pastaTemp('figsom-src-');
        videoPath = path.join(srcDir, 'origem.mp4');
        fs.writeFileSync(videoPath, await baixar(videoCit, 'video'));
      }
      const podeAnimar = !!videoPath && !m.imageMessage;
      let imagem;
      if (m.imageMessage) imagem = { buffer: await baixar(m.imageMessage, 'image'), ext: 'jpg' };
      else if (videoPath) imagem = (await extrairFrame(videoPath, videoCit.seconds)) || baseDoUsuario() || gerarBasePPM();
      else imagem = baseDoUsuario() || gerarBasePPM();

      const audio = audioCit ? await baixar(audioCit, 'audio') : await extrairAudio(videoPath);

      if (modo === 'nativo' || modo === 'webp') {
        let webp = null, animado = false;
        if (podeAnimar) {
          const lim = Math.min(MAX_VISUAL, fonte.seconds || MAX_VISUAL);
          const crop = await detectarCrop(videoPath, lim);
          const anim = await criarWebpAnimado(videoPath, crop);
          if (anim) { webp = anim; animado = true; }
        }
        if (!webp) webp = await criarWebp(imagem);

        if (modo === 'nativo') {
          try {
            let audioMsg = audioCit;
            if (!audioMsg) {
              const prep = await prepareWAMessageMedia({ audio, mimetype: 'audio/ogg; codecs=opus' }, { upload: sock.waUploadToServer });
              audioMsg = prep?.audioMessage;
              if (audioMsg) { audioMsg.seconds = Math.max(1, Math.round(fonte.seconds || 1)); audioMsg.ptt = true; }
              if (!audioMsg) throw new Error('não consegui preparar o áudio extraído do vídeo.');
            }
            await enviarFigComAudio(sock, chat, webp, audioMsg, animado);
          } catch (e) {
            console.log('[figsom] nativo falhou, plano B:', e.message);
            await dizer('⚠️ Não consegui o modo nativo (' + e.message + '). Enviando figurinha e áudio separados.');
            await sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
            await sock.sendMessage(chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
          }
        } else {
          await sock.sendMessage(chat, { sticker: webp }, { quoted: msg });
          await sock.sendMessage(chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
        }
      } else {
        const video = podeAnimar ? await criarVideoDeVideo(videoPath, audio, fonte.seconds) : await criarVideo(imagem, audio, fonte.seconds);
        await sock.sendMessage(chat, { video, mimetype: 'video/mp4', gifPlayback: modo === 'gif' }, { quoted: msg });
      }
      console.log('[figsom] enviado (' + modo + ')');
    } catch (e) {
      console.log('[figsom] erro:', e);
      await dizer(e.code === 'ENOENT' ? '❌ O *ffmpeg* não está instalado no servidor.' : '❌ Não consegui criar a figurinha com áudio: ' + e.message);
    } finally {
      if (srcDir) limparPasta(srcDir);
    }
  };
}

export const executar = criarComando('nativo');
export const executarWebp = criarComando('webp');
export const executarGif = criarComando('gif');
export const executarVideo = criarComando('video');
