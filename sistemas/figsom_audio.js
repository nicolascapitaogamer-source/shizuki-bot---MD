import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { spawn, execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import * as B from '@whiskeysockets/baileys';
import webpmux from 'node-webpmux';
import { exifDe } from '../marca.js';

const BB = { ...(B.default || {}), ...B };
const { downloadContentFromMessage, proto, prepareWAMessageMedia } = BB;
const execFileP = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAX_SEGUNDOS = 60;
const MAX_SEGUNDOS_STICKER_VISUAL = 20;
const DIR_PERSONALIZE = path.join(__dirname, '..', 'personalize_aqui');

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
const pastaTemp = prefixo => fs.mkdtempSync(path.join(os.tmpdir(), prefixo));
const limparPasta = dir => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} };

function baseDoUsuario() {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const p = path.join(DIR_PERSONALIZE, `fig_audio_base.${ext}`);
    try { if (fs.existsSync(p)) return { buffer: fs.readFileSync(p), ext }; } catch {}
  }
  return null;
}
function gerarBasePPM() {
  const T = 512;
  const head = Buffer.from(`P6\n${T} ${T}\n255\n`);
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
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', args);
    let err = '';
    p.stderr.on('data', d => { err += d; if (err.length > 8000) err = err.slice(-4000); });
    const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('ffmpeg demorou demais')); }, timeoutMs);
    p.on('error', e => { clearTimeout(timer); reject(e); });
    p.on('close', code => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg falhou (${code}): ${err.trim().split('\n').slice(-3).join(' | ')}`));
    });
  });
}

async function detectarCrop(videoPath, duracaoLimite) {
  try {
    const { stderr } = await execFileP('ffmpeg', ['-i', videoPath, '-t', String(duracaoLimite), '-vf', 'cropdetect=24:2:0', '-f', 'null', '-'], { timeout: 20000, maxBuffer: 10 * 1024 * 1024 });
    const m = stderr.match(/crop=\S+/g);
    return m ? m[m.length - 1] : null;
  } catch (e) {
    const m = (e?.stderr || '').match(/crop=\S+/g);
    return m ? m[m.length - 1] : null;
  }
}
async function extrairFrameDeArquivo(videoPath, segundos) {
  const dir = pastaTemp('figsom-frame-');
  try {
    const framePath = path.join(dir, 'frame.jpg');
    const offset = Math.min(0.4, Math.max(0, (segundos || 1) / 4));
    try { await rodarFFmpeg(['-y', '-ss', String(offset), '-i', videoPath, '-vframes', '1', '-q:v', '3', framePath]); }
    catch { await rodarFFmpeg(['-y', '-i', videoPath, '-vframes', '1', '-q:v', '3', framePath]); }
    return { buffer: fs.readFileSync(framePath), ext: 'jpg' };
  } catch (e) {
    console.log('Não consegui tirar frame do vídeo, usando imagem padrão:', e.message);
    return null;
  } finally { limparPasta(dir); }
}
async function extrairAudioDeArquivo(videoPath) {
  const dir = pastaTemp('figsom-audio-');
  try {
    const audioPath = path.join(dir, 'audio.ogg');
    try { await rodarFFmpeg(['-y', '-i', videoPath, '-vn', '-c:a', 'libopus', '-b:a', '96k', '-ar', '48000', '-ac', '1', audioPath]); }
    catch (e) { throw new Error('esse vídeo não parece ter áudio (ou o áudio dele não pôde ser lido).'); }
    return fs.readFileSync(audioPath);
  } finally { limparPasta(dir); }
}
async function criarWebpAnimado(videoPath, crop) {
  const dir = pastaTemp('figsom-anim-');
  try {
    const wPath = path.join(dir, 'anim.webp'), bestPath = path.join(dir, 'best.webp');
    const filtroBase = `${crop ? crop + ',' : ''}fps=__FPS__,scale=512:512:force_original_aspect_ratio=increase,crop=512:512,setsar=1`;
    const tentar = async (fps, qualidade) => {
      await rodarFFmpeg(['-y', '-i', videoPath, '-t', String(MAX_SEGUNDOS_STICKER_VISUAL), '-vf', filtroBase.replace('__FPS__', String(fps)), '-c:v', 'libwebp', '-compression_level', '2', '-loop', '0', '-q:v', String(qualidade), '-an', wPath]);
      if (fs.statSync(wPath).size < 1000000) { fs.copyFileSync(wPath, bestPath); return true; }
      return false;
    };
    let ok = false;
    for (const fps of [15, 12, 10, 8, 5]) {
      let coube; try { coube = await tentar(fps, 50); } catch { coube = false; }
      if (coube) { ok = true; break; }
      let cabeMinimo; try { cabeMinimo = await tentar(fps, 5); } catch { cabeMinimo = false; }
      if (!cabeMinimo) continue;
      ok = true;
      let lo = 5, hi = 50;
      while (hi - lo > 3) {
        const meio = (lo + hi) >> 1;
        let passou; try { passou = await tentar(fps, meio); } catch { passou = false; }
        if (passou) lo = meio; else hi = meio;
      }
      break;
    }
    return ok ? fs.readFileSync(bestPath) : null;
  } catch (e) {
    console.log('Falha ao animar a figurinha, caindo pro modo estático:', e.message);
    return null;
  } finally { limparPasta(dir); }
}
async function criarWebp(imagem) {
  const dir = pastaTemp('figsom-webp-');
  try {
    const imgPath = path.join(dir, `img.${imagem.ext}`), outPath = path.join(dir, 'fig.webp');
    fs.writeFileSync(imgPath, imagem.buffer);
    let buf = null;
    for (const q of [70, 45, 25]) {
      await rodarFFmpeg(['-y', '-i', imgPath, '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512', '-c:v', 'libwebp', '-lossless', '0', '-q:v', String(q), '-frames:v', '1', '-an', outPath]);
      buf = fs.readFileSync(outPath);
      if (buf.length <= 300 * 1024) break;
    }
    return buf;
  } finally { limparPasta(dir); }
}
async function criarVideoApartirDeVideo(videoPath, audioBuffer, segundos) {
  const dir = pastaTemp('figsom-remux-');
  try {
    const audPath = path.join(dir, 'audio.ogg'), outPath = path.join(dir, 'saida.mp4');
    fs.writeFileSync(audPath, audioBuffer);
    const limite = Math.min(MAX_SEGUNDOS, Math.ceil(segundos || MAX_SEGUNDOS) + 1);
    await rodarFFmpeg(['-y', '-i', videoPath, '-i', audPath, '-t', String(limite), '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=yuv420p', '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-ac', '1', '-shortest', '-movflags', '+faststart', outPath]);
    return fs.readFileSync(outPath);
  } finally { limparPasta(dir); }
}
async function criarVideo(imagem, audio, segundos) {
  const dir = pastaTemp('figsom-video-');
  try {
    const imgPath = path.join(dir, `img.${imagem.ext}`), audPath = path.join(dir, 'audio.ogg'), outPath = path.join(dir, 'saida.mp4');
    fs.writeFileSync(imgPath, imagem.buffer);
    fs.writeFileSync(audPath, audio);
    const limite = Math.min(MAX_SEGUNDOS, Math.ceil(segundos || MAX_SEGUNDOS) + 1);
    await rodarFFmpeg(['-y', '-loop', '1', '-framerate', '10', '-i', imgPath, '-i', audPath, '-vf', 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-ac', '1', '-t', String(limite), '-shortest', '-movflags', '+faststart', outPath]);
    return fs.readFileSync(outPath);
  } finally { limparPasta(dir); }
}

const CHAVE_PATCH = Symbol.for('tomioka.audioSticker.encoder');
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
    const encodeOriginal = tipo.encode;
    tipo.encode = function (mensagem, writer) {
      const resultado = encodeOriginal.call(this, mensagem, writer);
      if (mensagem[campo]) return schema.encode(mensagem[campo], resultado.uint32(tag).fork()).ldelim();
      return resultado;
    };
  }
  Object.defineProperty(Msg, CHAVE_PATCH, { value: true });
}
async function enviarFigComAudio(sock, idChat, webp, audioMsg, animado) {
  garantirPatchProto();
  const midia = await prepareWAMessageMedia({ sticker: webp }, { upload: sock.waUploadToServer });
  if (!midia?.stickerMessage) throw new Error('não consegui preparar a figurinha.');
  midia.stickerMessage.width = 512;
  midia.stickerMessage.height = 512;
  midia.stickerMessage.isAnimated = !!animado;
  midia.stickerMessage.audioMessage = audioMsg;
  await sock.relayMessage(idChat, { proto: midia, audioStickerMessage: { message: midia }, messageContextInfo: { messageSecret: crypto.randomBytes(32) } }, {});
}

async function notaDeVoz(sock, buffer, segundos) {
  const dir = pastaTemp('figsom-voz-');
  try {
    const ent = path.join(dir, 'entrada'), sai = path.join(dir, 'voz.ogg');
    fs.writeFileSync(ent, buffer);
    await rodarFFmpeg(['-y', '-i', ent, '-vn', '-map', '0:a:0', '-t', '25', '-af', 'aresample=48000:async=1:first_pts=0', '-c:a', 'libopus', '-b:a', '48k', '-ac', '1', '-ar', '48000', '-avoid_negative_ts', 'make_zero', '-f', 'ogg', sai]);
    const ogg = fs.readFileSync(sai);
    const seconds = Math.min(25, Math.max(1, Math.round(segundos || 5)));
    const m = await prepareWAMessageMedia({ audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true, seconds }, { upload: sock.waUploadToServer });
    const audio = m?.audioMessage;
    if (!audio) throw new Error('não consegui preparar o áudio.');
    audio.ptt = true;
    audio.seconds = seconds;
    if (!audio.waveform?.length) audio.waveform = Buffer.from(Array.from({ length: 64 }, (_, i) => 20 + (ogg[i * Math.floor(ogg.length / 64)] % 70)));
    return audio;
  } finally { limparPasta(dir); }
}

async function marcar(buffer, ctx, idChat) {
  try {
    let grupo = 'Privado';
    if (idChat.endsWith('@g.us')) grupo = (await globalThis.__getGroupMetadata(idChat))?.subject || 'Grupo';
    const img = new webpmux.Image();
    await img.load(buffer);
    img.exif = exifDe(
      '❄️ ᴄʀɪᴀᴅᴀ ᴘᴏʀ 🌸\n╰➤ ' + (ctx.nomeBot || 'Shizuki Bot - MD') + '\n\n👑 ᴅᴏɴᴏ\n╰➤ ' + (ctx.nomeDono || 'nick dev') + '\n✦•┈┈┈┈┈┈┈┈•✦',
      '💜 ғᴇɪᴛᴀ ᴘᴏʀ\n╰➤ ' + (ctx.msg.pushName || 'alguém') + '\n\n🌌 ɢʀᴜᴘᴏ\n╰➤ ' + grupo);
    return await img.save(null);
  } catch (e) {
    console.log('figsom: não consegui pôr a marca:', e.message);
    return buffer;
  }
}

function criarComando(modo) {
  return async function executar(ctx) {
    const { sock, msg } = ctx;
    const idChat = ctx.idChat || ctx.from;
    const p = ctx.PREFIXO || '!';
    const m = desembrulhar(msg.message);
    const c = (m.extendedTextMessage || m.imageMessage || m.videoMessage || {}).contextInfo;
    const citada = desembrulhar(c?.quotedMessage);
    const audioCitado = citada?.audioMessage;
    const videoCitado = citada?.videoMessage;
    const fonte = audioCitado || videoCitado;
    const dizer = text => sock.sendMessage(idChat, { text }, { quoted: msg });

    if (!fonte) return dizer('╭━━━〔 🎶 𝐅𝐈𝐆𝐔𝐑𝐈𝐍𝐇𝐀 𝐂𝐎𝐌 𝐒𝐎𝐌 〕━━━╮\n┃\n┃ 1️⃣ Marque um *vídeo* ou *áudio*\n┃ 2️⃣ Escreva *' + p + 'figsom*\n┃ 3️⃣ Toque na figurinha e ouça 🔊\n┃\n┃ 🎬 Vídeo vira figurinha animada\n┃ 🖼️ Ou mande uma *imagem* com a\n┃      legenda *' + p + 'figsom*\n┃      marcando o áudio\n┃\n┃ ⏱️ Som de até *25 segundos*\n┃\n╰━━━━━━━━━━━━━━━━━━╯');
    if ((fonte.seconds || 0) > MAX_SEGUNDOS) return dizer(`❌ Áudio/vídeo muito longo! O máximo é *${MAX_SEGUNDOS}s*.`);
    await dizer('╭━━━〔 🎧 𝐍𝐎 𝐄𝐒𝐓𝐔́𝐃𝐈𝐎 〕━━━╮\n┃\n┃ ⏳ Criando sua figurinha\n┃      com som...\n┃\n┃ 💜 Segura aí, ' + (msg.pushName || 'chefe') + '!\n┃\n╰━━━━━━━━━━━━━━━━━━╯');

    let videoTmpDir = null;
    try {
      let videoPathTmp = null;
      if (videoCitado) {
        const videoBuffer = await baixar(videoCitado, 'video');
        videoTmpDir = pastaTemp('figsom-src-');
        videoPathTmp = path.join(videoTmpDir, 'origem.mp4');
        fs.writeFileSync(videoPathTmp, videoBuffer);
      }
      const podeAnimar = !!videoPathTmp && !m.imageMessage;
      let imagem;
      if (m.imageMessage) imagem = { buffer: await baixar(m.imageMessage, 'image'), ext: 'jpg' };
      else if (videoPathTmp) imagem = (await extrairFrameDeArquivo(videoPathTmp, videoCitado.seconds)) || baseDoUsuario() || gerarBasePPM();
      else imagem = baseDoUsuario() || gerarBasePPM();

      const audioBuffer = audioCitado ? await baixar(audioCitado, 'audio') : await extrairAudioDeArquivo(videoPathTmp);

      if (modo === 'nativo' || modo === 'webp') {
        let webp = null, animado = false;
        if (podeAnimar) {
          const limiteVisual = Math.min(MAX_SEGUNDOS_STICKER_VISUAL, fonte.seconds || MAX_SEGUNDOS_STICKER_VISUAL);
          const crop = await detectarCrop(videoPathTmp, limiteVisual);
          const bufferAnimado = await criarWebpAnimado(videoPathTmp, crop);
          if (bufferAnimado) { webp = bufferAnimado; animado = true; }
        }
        if (!webp) webp = await criarWebp(imagem);

        webp = await marcar(webp, ctx, idChat);
        if (modo === 'nativo') {
          try {
            const audioMsg = await notaDeVoz(sock, audioBuffer, fonte.seconds);
            await enviarFigComAudio(sock, idChat, webp, audioMsg, animado);
          } catch (e) {
            console.log('fig_som nativo falhou, usando plano B:', e.message);
            await dizer(`⚠️ Não consegui o modo nativo (${e.message}). Enviando figurinha e áudio separados.`);
            await sock.sendMessage(idChat, { sticker: webp }, { quoted: msg });
            await sock.sendMessage(idChat, { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
          }
        } else {
          await sock.sendMessage(idChat, { sticker: webp }, { quoted: msg });
          await sock.sendMessage(idChat, { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
        }
      } else {
        const video = podeAnimar ? await criarVideoApartirDeVideo(videoPathTmp, audioBuffer, fonte.seconds) : await criarVideo(imagem, audioBuffer, fonte.seconds);
        await sock.sendMessage(idChat, { video, mimetype: 'video/mp4', gifPlayback: modo === 'gif' }, { quoted: msg });
      }
      console.log(`✅ figsom (${modo}) enviado`);
    } catch (e) {
      console.log('Erro no comando figsom:', e);
      await dizer(e.code === 'ENOENT' ? '❌ O *ffmpeg* não está instalado no servidor.' : `❌ Não consegui criar a figurinha com áudio: ${e.message}`);
    } finally {
      if (videoTmpDir) limparPasta(videoTmpDir);
    }
  };
}

export const executar = criarComando('nativo');
export const executarWebp = criarComando('webp');
export const executarGif = criarComando('gif');
export const executarVideo = criarComando('video');
