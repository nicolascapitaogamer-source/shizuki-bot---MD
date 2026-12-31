import { lerBloq } from './bloqueio_db.js';
import { getPrefixo } from '../prefixo.js';

const estado = new Map();
const chave = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');

const TOPO = `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃    🌸 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐂𝐈𝐓𝐘 🌸    ┃
┃       𝘚𝘶𝘢 𝘷𝘪𝘥𝘢 𝘷𝘪𝘳𝘵𝘶𝘢𝘭       ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
const FIM = `┃\n┃ 🔙 *0* - Voltar ao menu\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;

function secao(titulo, linhas) {
  return `╭━━━〔 ${titulo} 〕━━━╮\n┃\n${linhas.join('\n')}\n${FIM}`;
}

function secoes(p) {
  return {
    '10': secao('📰 𝐒𝐇𝐈𝐙𝐔𝐊𝐈 𝐍𝐄𝐖𝐒', [
      `┃ 📰 *!vernoticias*`
    ].map(l => l.replace(/!/g, p))),
    '9': secao('🏥 𝐇𝐎𝐒𝐏𝐈𝐓𝐀𝐋', [
      `┃ ❤️ *!hp* - Ver sua vida`,
      `┃ 🩺 *!consulta* - Triagem e tratamento`,
      `┃ 🔬 *!exame* - Raio-X, sangue, check-up`,
      `┃ 💉 *!curar* - Cura rápida (cara)`,
      `┃ 🛏️ *!internar* - Cura barata (demora)`,
      `┃`,
      `┃ 💡 Lesão trava a regeneração da vida`
    ].map(l => l.replace(/!/g, p))),
    '1': secao('🏠 𝐕𝐈𝐃𝐀 & 𝐂𝐀𝐒𝐀𝐒', [
      `┃`,
      `┃ 🏡 *Casa:*`,
      `┃ 🏡 *!casas*`,
      `┃ 🔑 *!minhacasa*`,
      `┃ 🚪 *!visitar*`,
      `┃ 🧹 *!faxina*`,
      `┃ 🔐 *!cofre*`,
      `┃ 🎊 *!festaemcasa*`,
      `┃ 🍽️ *!comida*`,
      `┃`,
      `┃ 🐾 *Pets:*`,
      `┃ 🏪 *!petshop*`,
      `┃ 🐕 *!meupet*`,
      `┃ ✏️ *!nomearpet*`,
      `┃ 🧠 *!terapia*`,
      `┃`,
      `┃ 🌙 *Rotina:*`,
      `┃ 😴 *!dormir*`,
      `┃ 🎉 *!balada*`,
      `┃ 🎂 *!aniversario*`,
      `┃ 🎪 *!eventos*`,
      `┃`,
      `┃ 🌆 *Cidade:*`,
      `┃ 👤 *!perfil*`,
      `┃ 🌆 *!shizukicity*`
    ].map(l => l.replace(/!/g, p))),
    '2': secao('🚨 𝐂𝐑𝐈𝐌𝐄 & 𝐏𝐎𝐋𝐈́𝐂𝐈𝐀', [
      `┃ 🕶️ *!roubar* - Roubar alguém`,
      `┃ 🔫 *!assaltar* - Assaltar um local`,
      `┃ 🚗 *!sequestrar* - Sequestrar alguém`,
      `┃ 🚙 *!furtarcarro* - Furtar um carro`,
      `┃ 📦 *!contrabando* - Contrabandear`,
      `┃ 💻 *!hackear* - Hackear alguém`,
      `┃ 🔥 *!incendio* - Incêndio a mando`,
      `┃ 🎭 *!golpe* - Aplicar golpe`,
      `┃`,
      `┃ ⛓️ *Prisão:*`,
      `┃ 🧱 *!cadeia* - Encurtar a pena`,
      `┃ 💵 *!fianca* - Pagar a sua fiança`,
      `┃ 🤝 *!pagarfianca* - Pagar a de alguém`,
      `┃ 🏃 *!fugir* - Tentar fugir`,
      `┃`,
      `┃ 🏴 *Facções:*`,
      `┃ 🎲 *!alinhar* - Teste sua sorte`,
      `┃ 📜 *!gangues* | *!gangue*`,
      `┃ 🗡️ *!missaogangue* | *!invadir*`,
      `┃ 🏆 *!rankgangues* | *!sairgangue*`,
      `┃ 👥 *!recrutar* | *!doargangue*`,
      `┃ 🏦 *!bancogangue* | *!aliado*`,
      `┃`,
    ].map(l => l.replace(/!/g, p))),
    '3': secao('💼 𝐄𝐌𝐏𝐑𝐄𝐆𝐎𝐒 & 𝐂𝐀𝐑𝐑𝐄𝐈𝐑𝐀', [
      `┃ 📋 *!empregos* - Lista de vagas`,
      `┃ 📝 *!fazerprova* - Entrar numa vaga`,
      `┃ 🛠️ *!trabalhar*`,
      `┃ 🔁 *!segundotrabalho*`,
      `┃ 📈 *!promocao*`,
      `┃ 🏖️ *!ferias*`,
      `┃ 🚪 *!demitir*`,
      `┃ 🧓 *!aposentar*`,
      `┃ 🧠 *!intelecto*`,
      `┃ 🎓 *!curso*`,
      `┃ 🎯 *!metas*`,
      `┃ 💸 *!bonus*`,
      `┃ 📊 *!aumento*`,
      `┃ 🚀 *!empreender*`,
      `┃ 🏢 *!empresa*`,
      `┃`,
      `┃ 🚧 *Em breve:* mais cargos e níveis`
    ].map(l => l.replace(/!/g, p))),
    '4': secao('🏦 𝐁𝐀𝐍𝐂𝐎 & 𝐋𝐔𝐗𝐎', [
      `┃ 🏦 *!banco*`,
      `┃ 📈 *!investir*`,
      `┃ 📊 *!carteira*`,
      `┃ 🛒 *!comprarloja*`,
      `┃ 🚘 *!meusveiculos*`,
      `┃ ✈️ *!viagens*`,
      `┃ 🌴 *!viajar*`,
      `┃ 🏝️ *!minhailha*`,
      `┃ 📸 *!shizugram*`,
      `┃ 🏛️ *!museu*`
    ].map(l => l.replace(/!/g, p))),
    '5': secao('🌾 𝐅𝐀𝐙𝐄𝐍𝐃𝐀 & 𝐏𝐄𝐒𝐂𝐀', [
      `┃ 🎣 *!pescar*`,
      `┃ ⛏️ *!minerar*`,
      `┃ 🏁 *!corrida*`,
      `┃`,
      `┃ 🚜 *!fazenda*`,
      `┃ ⚙️ *!moinho*`,
      `┃ 📦 *!celeiro*`,
      `┃ 🩺 *!veterinario*`,
      `┃ 📜 *!missaofazenda*`,
      `┃ 🔨 *!leilao*`,
      `┃ 🐝 *!apiario*`,
      `┃ 🐟 *!lago*`,
      `┃ 🐕 *!cao*`,
      `┃ 👩‍🍳 *!cozinhar*`,
      `┃ 🎪 *!feira*`
    ].map(l => l.replace(/!/g, p))),
    '6': ["╭── ⋆ 🌸 ⋆ ──╮","  💞 *RELACIONAMENTO*","╰── ⋆ 🌸 ⋆ ──╯","","💘 *!pedirnamoro*","👫 *!minhadupla*","💔 *!terminar*","⚖️ *!divorciar*","👨‍👩‍👧 *!criarfamilia*","🍼 *!adotar*","👶 *!bebe*","✏️ *!mudarnome*","","🔙 *0* • Voltar"].join('\n').replace(/!/g, p),
    '7': secao('🎰 𝐂𝐀𝐒𝐒𝐈𝐍𝐎 & 𝐉𝐎𝐆𝐎𝐒', [
      `┃ 🎲 *!loteria*`,
      `┃ 🏁 *!corrida*`
    ].map(l => l.replace(/!/g, p))),
    '8': secao('🏆 𝐑𝐀𝐍𝐊𝐈𝐍𝐆𝐒', [
      `┃ 🥇 *!rankingshizuki* - Os mais ricos`
    ].map(l => l.replace(/!/g, p)))
  };
}

function principal(sender, u) {
  const saldo = u && typeof u.reais === 'number' ? `R$ ${u.reais.toLocaleString('pt-BR')}` : '-';
  const en = u && u.energia != null ? u.energia : '-';
  return `${TOPO}
┃
┃ 👤 @${String(sender).split('@')[0]}
┃ 💰 *${saldo}*  |  ⚡ *${en}*
┃
┃ Marque esta mensagem e
┃ responda o número da seção:
┃
┃ 1️⃣ 🏠 *Vida & Casas*
┃ 2️⃣ 🚨 *Crime & Polícia*
┃ 3️⃣ 💼 *Empregos & Carreira*
┃ 4️⃣ 🏦 *Banco & Luxo*
┃ 5️⃣ 🌾 *Fazenda & Pesca*
┃ 6️⃣ 💞 *Relacionamento*
┃ 7️⃣ 🎰 *Cassino & Jogos*
┃ 8️⃣ 🏆 *Rankings*
┃ 9️⃣ 🏥 *Hospital*
┃ 🔟 📰 *Shizuki News*
┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
}

export function comandosDaSecao(n) {
  const t = secoes('!')[String(n)];
  if (String(n) === '6') return ["pedirnamoro","terminar","casar","divorciar","divorcio","criarfamilia","adotar","meusfilhos","filhos","mudarnome","pensao","pensão","minhadupla","dupla","arvoregeneologica","arvore","familia","carinho","encontro","presente","bebe","prenatal","parto"];
  return t ? [...new Set([...t.matchAll(/!([a-z0-9]+)/gi)].map(m => m[1].toLowerCase()))] : null;
}

export async function abrirMenuShizuki(sock, from, msg, sender, u) {
  const env = await sock.sendMessage(from, { text: principal(sender, u), mentions: [sender] }, { quoted: msg });
  estado.set(chave(sender), { secao: 'principal', msgId: env.key.id, u });
}

export async function tratarMenuShizuki(sock, msg, from, sender, text, stanzaId) {
  const e = estado.get(chave(sender));
  if (!e || !stanzaId || stanzaId !== e.msgId) return false;
  const t = String(text || '').trim();
  if (!/^(10|[0-9])$/.test(t)) return false;

  if (t === '0') {
    const env = await sock.sendMessage(from, { text: principal(sender, e.u), mentions: [sender] }, { quoted: msg });
    estado.set(chave(sender), { secao: 'principal', msgId: env.key.id, u: e.u });
    return true;
  }
  if (e.secao !== 'principal') {
    const env = await sock.sendMessage(from, { text: principal(sender, e.u), mentions: [sender] }, { quoted: msg });
    estado.set(chave(sender), { secao: 'principal', msgId: env.key.id, u: e.u });
    return true;
  }
  let txt = secoes(getPrefixo(from))[t];
  if (!txt) return false;
  const bs = lerBloq().secoes[t];
  if (bs) txt = txt.replace('┃\n', () => '┃\n┃ 🚫 *SEÇÃO BLOQUEADA*\n┃ 📝 ' + bs.motivo + '\n┃\n');
  if (bs && !txt.includes('SEÇÃO BLOQUEADA')) txt = '🚫 *SEÇÃO BLOQUEADA*\n📝 ' + bs.motivo + '\n\n' + txt;
  const env = await sock.sendMessage(from, { text: txt }, { quoted: msg });
  estado.set(chave(sender), { secao: t, msgId: env.key.id, u: e.u });
  return true;
}
