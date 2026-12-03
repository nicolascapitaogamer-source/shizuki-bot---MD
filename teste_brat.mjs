import fs from 'fs';
import { criarBratEmoji } from './brat_emoji.js';
const cores = { rosa: { bg: '0xFF69B4', fg: '0x5A0030' } };
try {
  const b = await criarBratEmoji('oi 😂🔥❤️', 'rosa', './fontes/fonte.ttf', cores);
  fs.writeFileSync('teste_brat.jpg', b);
  console.log('OK', b.length, 'bytes');
} catch (e) { console.log('ERRO:', e); }
