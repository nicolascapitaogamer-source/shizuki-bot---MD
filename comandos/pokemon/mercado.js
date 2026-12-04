import fs from 'fs';
import { getParceiro } from '../../escola_pokemon/escola_core.js';

const ARQ = './pokemon_mercado.json';
const MAX_TIME = 4;
const MAX_OFERTAS = 3;
const EXPIRA = 10 * 60 * 1000;

function ler() { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch { return {}; } }
function gravar(d) { fs.writeFileSync(ARQ, JSON.stringify(d, null, 2)); }
function grupo(db, g) {
  if (!db[g]) db[g] = { nextId: 1, ofertas: [], trocas: [], stats: {} };
  if (!db[g].trocas) db[g].trocas = [];
  if (!db[g].stats) db[g].stats = {};
  return db[g];
}
function stat(G, j) {
  if (!G.stats[j]) G.stats[j] = { comprou: 0, gasto: 0, vendeu: 0, ganho: 0 };
  return G.stats[j];
}
const nm = p => (p.nome || p.name || '');
const tag = j => '@' + String(j).split('@')[0];
function achar(time, nome) {
  const n = nome.toLowerCase();
  let i = time.findIndex(p => nm(p).toLowerCase() === n);
  if (i === -1) i = time.findIndex(p => nm(p).toLowerCase().startsWith(n));
  if (i === -1) i = time.findIndex(p => nm(p).toLowerCase().includes(n));
  return i;
}

export default {
  nomes: ["venderpoke", "mercadopoke", "comprarpoke", "cancelarvenda", "trocarpoke", "aceitartroca", "recusartroca", "topmercado"],
  async executar(__x) {
    const { pokeUser, salvarPokeUser, pokeBatalhaDB, chaveBatalha, isGroup, sock, from, msg, sender } = Object.assign({}, __x.utils, __x);
    const args = __x.args || [];
    const cmd = String(__x.command || '').toLowerCase();
    const resp = (t, m) => sock.sendMessage(from, { text: t, mentions: m || [] }, { quoted: msg });

    if (!isGroup) return resp('❌ O mercado só funciona em grupos!');

    const emBatalha = j => {
      try { const bt = pokeBatalhaDB()[chaveBatalha(from)]; return !!(bt && (bt.j1 === j || bt.j2 === j)); } catch { return false; }
    };
    const ehParceiro = async (j, poke) => {
      try { const par = await getParceiro(j); return !!(par && par.toLowerCase() === nm(poke).toLowerCase()); } catch { return false; }
    };

    const db = ler();
    const G = grupo(db, from);

    // ---------- VENDER ----------
    if (cmd === 'venderpoke') {
      const preco = parseInt(args[args.length - 1]);
      const nome = args.slice(0, -1).join(' ').trim();
      if (!nome || isNaN(preco)) return resp('❌ Use: *!venderpoke <pokémon> <preço>*\n💡 Ex: !venderpoke Ekans 500');
      if (preco < 10 || preco > 1000000) return resp('❌ O preço deve ficar entre 10 e 1.000.000 PokéCoins.');
      if (emBatalha(sender)) return resp('⚔️ Termine a batalha antes de vender.');
      if (G.ofertas.filter(o => o.vendedor === sender).length >= MAX_OFERTAS)
        return resp(`❌ Você já tem ${MAX_OFERTAS} ofertas ativas. Cancele uma com *!cancelarvenda <id>*.`);

      const u = pokeUser(sender);
      const idx = achar(u.time || [], nome);
      if (idx === -1) return resp(`❌ Você não tem nenhum *${nome}* no seu time.`);
      const poke = u.time[idx];
      if (await ehParceiro(sender, poke)) return resp(`❌ *${nm(poke)}* é seu parceiro! Troque de parceiro antes de vender.`);

      u.time.splice(idx, 1);
      salvarPokeUser(sender, u);
      const id = G.nextId++;
      G.ofertas.push({ id, vendedor: sender, poke, preco, data: Date.now() });
      gravar(db);
      return resp(`🏪 *Oferta #${id} criada!*\n🐾 ${nm(poke)} (Nv.${poke.nivel || 1})\n💰 ${preco} PokéCoins\n\n_O Pokémon fica guardado até alguém comprar ou você cancelar._`);
    }

    // ---------- LISTAR ----------
    if (cmd === 'mercadopoke') {
      if (!G.ofertas.length) return resp('🏪 O mercado deste grupo está vazio.\nUse *!venderpoke <pokémon> <preço>*.');
      const linhas = G.ofertas.map(o => `┃ #${o.id} 🐾 *${nm(o.poke)}* (Nv.${o.poke.nivel || 1})\n┃    💰 ${o.preco} | ${tag(o.vendedor)}`).join('┃\n');
      return resp(`╭━━━〔 🏪 𝐌𝐄𝐑𝐂𝐀𝐃𝐎 〕━━━╮\n┃\n${linhas}\n┃\n┃ 🛒 *!comprarpoke <id>*\n╰━━━━━━━━━━━━━━━━━━╯`, G.ofertas.map(o => o.vendedor));
    }

    // ---------- COMPRAR ----------
    if (cmd === 'comprarpoke') {
      const id = parseInt(args[0]);
      if (isNaN(id)) return resp('❌ Use: *!comprarpoke <id>*');
      const i = G.ofertas.findIndex(o => o.id === id);
      if (i === -1) return resp('❌ Oferta não encontrada neste grupo.');
      const o = G.ofertas[i];
      if (o.vendedor === sender) return resp('🤨 Você não pode comprar a própria oferta. Use *!cancelarvenda*.');
      if (emBatalha(sender)) return resp('⚔️ Termine a batalha antes de comprar.');

      const comp = pokeUser(sender);
      if ((comp.time || []).length >= MAX_TIME) return resp(`❌ Seu time está cheio (${comp.time.length}/${MAX_TIME}).`);
      if ((comp.pokecoins || 0) < o.preco) return resp(`❌ Faltam PokéCoins. Preço: ${o.preco} | Você tem: ${comp.pokecoins || 0}.`);

      const vend = pokeUser(o.vendedor);
      comp.pokecoins -= o.preco;
      comp.time.push(o.poke);
      vend.pokecoins = (vend.pokecoins || 0) + o.preco;
      salvarPokeUser(sender, comp);
      salvarPokeUser(o.vendedor, vend);

      const sc = stat(G, sender); sc.comprou++; sc.gasto += o.preco;
      const sv = stat(G, o.vendedor); sv.vendeu++; sv.ganho += o.preco;
      G.ofertas.splice(i, 1);
      gravar(db);
      return resp(`✅ ${tag(sender)} comprou *${nm(o.poke)}* de ${tag(o.vendedor)} por *${o.preco}* PokéCoins!`, [sender, o.vendedor]);
    }

    // ---------- CANCELAR ----------
    if (cmd === 'cancelarvenda') {
      const id = parseInt(args[0]);
      if (isNaN(id)) return resp('❌ Use: *!cancelarvenda <id>*');
      const i = G.ofertas.findIndex(o => o.id === id && o.vendedor === sender);
      if (i === -1) return resp('❌ Você não tem essa oferta neste grupo.');
      const u = pokeUser(sender);
      if ((u.time || []).length >= MAX_TIME) return resp(`❌ Seu time está cheio (${u.time.length}/${MAX_TIME}). Libere espaço antes de cancelar.`);
      u.time.push(G.ofertas[i].poke);
      salvarPokeUser(sender, u);
      const nome = nm(G.ofertas[i].poke);
      G.ofertas.splice(i, 1);
      gravar(db);
      return resp(`↩️ Oferta #${id} cancelada. *${nome}* voltou pro seu time.`);
    }

    // ---------- PROPOR TROCA ----------
    if (cmd === 'trocarpoke') {
      const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      const ps = args.filter(a => !a.startsWith('@'));
      if (!alvo || ps.length < 2) return resp('❌ Use: *!trocarpoke @pessoa <meu pokémon> <pokémon dele>*\n💡 Ex: !trocarpoke @joao Ekans Pikachu');
      if (alvo === sender) return resp('🤨 Você não pode trocar com você mesmo.');
      if (emBatalha(sender) || emBatalha(alvo)) return resp('⚔️ Alguém está em batalha. Tente depois.');

      const u1 = pokeUser(sender), u2 = pokeUser(alvo);
      const i1 = achar(u1.time || [], ps[0]);
      const i2 = achar(u2.time || [], ps[1]);
      if (i1 === -1) return resp(`❌ Você não tem *${ps[0]}* no time.`);
      if (i2 === -1) return resp(`❌ ${tag(alvo)} não tem *${ps[1]}* no time.`, [alvo]);
      if (await ehParceiro(sender, u1.time[i1])) return resp(`❌ *${nm(u1.time[i1])}* é seu parceiro.`);
      if (await ehParceiro(alvo, u2.time[i2])) return resp(`❌ *${nm(u2.time[i2])}* é parceiro de ${tag(alvo)}.`, [alvo]);

      const id = G.nextId++;
      G.trocas = G.trocas.filter(t => Date.now() - t.data < EXPIRA);
      G.trocas.push({ id, de: sender, para: alvo, pokeDe: nm(u1.time[i1]), pokePara: nm(u2.time[i2]), data: Date.now() });
      gravar(db);
      return resp(`🔄 *Proposta de troca #${id}*\n${tag(sender)} oferece *${nm(u1.time[i1])}* por *${nm(u2.time[i2])}* de ${tag(alvo)}.\n\n${tag(alvo)}, responda com *!aceitartroca ${id}* ou *!recusartroca ${id}* (vale 10 min).`, [sender, alvo]);
    }

    // ---------- ACEITAR / RECUSAR ----------
    if (cmd === 'aceitartroca' || cmd === 'recusartroca') {
      const id = parseInt(args[0]);
      if (isNaN(id)) return resp(`❌ Use: *!${cmd} <id>*`);
      const i = G.trocas.findIndex(t => t.id === id && t.para === sender);
      if (i === -1) return resp('❌ Nenhuma proposta pra você com esse id.');
      const t = G.trocas[i];
      if (Date.now() - t.data > EXPIRA) { G.trocas.splice(i, 1); gravar(db); return resp('⌛ Essa proposta expirou.'); }
      if (cmd === 'recusartroca') { G.trocas.splice(i, 1); gravar(db); return resp(`❌ ${tag(sender)} recusou a troca #${id}.`, [sender]); }

      if (emBatalha(t.de) || emBatalha(t.para)) return resp('⚔️ Alguém está em batalha. Tente depois.');
      const u1 = pokeUser(t.de), u2 = pokeUser(t.para);
      const i1 = achar(u1.time || [], t.pokeDe);
      const i2 = achar(u2.time || [], t.pokePara);
      if (i1 === -1 || i2 === -1) { G.trocas.splice(i, 1); gravar(db); return resp('❌ Um dos Pokémon não está mais no time. Troca cancelada.'); }
      if (await ehParceiro(t.de, u1.time[i1]) || await ehParceiro(t.para, u2.time[i2])) return resp('❌ Um dos Pokémon virou parceiro. Troca cancelada.');

      const p1 = u1.time[i1], p2 = u2.time[i2];
      u1.time[i1] = p2;
      u2.time[i2] = p1;
      salvarPokeUser(t.de, u1);
      salvarPokeUser(t.para, u2);
      G.trocas.splice(i, 1);
      gravar(db);
      return resp(`✅ *Troca feita!*\n${tag(t.de)} recebeu *${nm(p2)}*\n${tag(t.para)} recebeu *${nm(p1)}*`, [t.de, t.para]);
    }

    // ---------- RANKING ----------
    if (cmd === 'topmercado') {
      const lista = Object.entries(G.stats);
      if (!lista.length) return resp('📊 Ainda não houve negociações neste grupo.');
      const medalha = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      const comp = lista.filter(([, s]) => s.comprou > 0).sort((a, b) => b[1].gasto - a[1].gasto).slice(0, 5);
      const vend = lista.filter(([, s]) => s.vendeu > 0).sort((a, b) => b[1].ganho - a[1].ganho).slice(0, 5);
      const txtC = comp.map(([j, s], k) => `┃ ${medalha[k]} ${tag(j)} - ${s.gasto} (${s.comprou}x)`).join('\n') || '┃ (ninguém ainda)';
      const txtV = vend.map(([j, s], k) => `┃ ${medalha[k]} ${tag(j)} - ${s.ganho} (${s.vendeu}x)`).join('\n') || '┃ (ninguém ainda)';
      return resp(`╭━━━〔 📊 𝐓𝐎𝐏 𝐌𝐄𝐑𝐂𝐀𝐃𝐎 〕━━━╮\n┃\n┃ 🛒 *Maiores compradores*\n${txtC}\n┃\n┃ 💰 *Maiores vendedores*\n${txtV}\n┃\n╰━━━━━━━━━━━━━━━━━━━━╯`, [...comp, ...vend].map(([j]) => j));
    }
  }
};
