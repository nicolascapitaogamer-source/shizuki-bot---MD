import { abrirPainel } from '../../sistemas/gangue_menu.js';
import { presoMin, caixaPreso, procuradoAtual, nivelProcurado } from '../../sistemas/crime_policia.js';
import { vidaAtual } from '../../sistemas/hospital.js';
import { FACCOES, CARGOS, ler, gravar, est, achar, membrosDe, totalMembros, poder, ajustarExtra, recompensa, subirProc, checarPromocao, caixa, R } from '../../sistemas/faccoes.js';

const tempo = m => m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'min' : m + ' min';
const rnd = (a, b) => a + Math.random() * (b - a);
const num = j => String(j).split('@')[0];

export default {
  nomes: ['alinhar', 'gangues', 'gangue', 'invadir', 'sairgangue', 'recrutar', 'doargangue'],
  async executar(__x) {
    const { shizukiUser, salvarShizuki, checarCooldown, carregarJSON, FILE_SHIZUKI, isGroup, sender, msg, sock, from } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const cmd = String(__x.command || '').toLowerCase();
    const args = __x.args || [];
    const resp = (t, m) => sock.sendMessage(from, { text: t, mentions: m || [] }, { quoted: msg });
    const u = shizukiUser(sender);
    const users = carregarJSON(FILE_SHIZUKI);
    const db = ler();
    const minha = () => u.gangue ? FACCOES.find(f => f.id === u.gangue.id) : null;
    const bloqueio = () => {
      if (vidaAtual(u) <= 0) return '💀 Você está desmaiado! Vá ao hospital: *!consulta* ou *!internar*';
      if (presoMin(u)) return caixaPreso(u);
      return null;
    };

    // ───────── !gangues (lista) ─────────
    if (cmd === 'gangues') {
      const linhas = [];
      for (const f of [...FACCOES].sort((x, y) => poder(users, y.id) - poder(users, x.id))) {
        const e = est(db, f.id);
        linhas.push(`${f.emoji} *${f.nome}*`);
        linhas.push(`   👤 Fundador: ${f.fundador}`);
        linhas.push(`   👥 ${totalMembros(users, f.id)} membros | ⚔️ Poder ${poder(users, f.id)} | 💰 ${R(e.cofre)}`);
        linhas.push('');
      }
      linhas.push('🎲 *!alinhar* - Teste sua sorte');
      linhas.push('📖 *!gangue <nome>* - Ver a história');
      return resp(caixa('🏴 𝐅𝐀𝐂̧𝐎̃𝐄𝐒 𝐃𝐀 𝐂𝐈𝐃𝐀𝐃𝐄', linhas));
    }

    // ───────── !gangue (status ou história) ─────────
    if (cmd === 'gangue') {
      if (args[0]) {
        const f = achar(args.join(' '));
        if (!f) return resp('⚠️ Facção não encontrada. Veja *!gangues*.');
        const e = est(db, f.id);
        const linhas = [
          `${f.emoji} *${f.nome}*`, `👤 Fundador: *${f.fundador}*`, `💬 _"${f.lema}"_`, '',
          `📜 ${f.historia}`, '',
          `👥 Membros: ${totalMembros(users, f.id)} | ⚔️ Poder: ${poder(users, f.id)}`,
          `💰 Cofre: ${R(e.cofre)} | 🏆 ${e.vit}V / ${e.der}D`
        ];
        if (e.lider) linhas.push(`👑 Líder (jogador): @${num(e.lider)}`);
        return resp(caixa(f.emoji + ' 𝐃𝐎𝐒𝐒𝐈𝐄̂', linhas), e.lider ? [e.lider] : []);
      }
      const f = minha();
      if (!f) return resp('🏴 Você não tem facção.\nUse *!alinhar* pra tentar entrar ou *!gangues* pra conhecer.');
      return abrirPainel(sock, from, msg, sender, u);
      const g = u.gangue, c = CARGOS[g.cargo], prox = CARGOS[g.cargo + 1];
      const [ne, nn] = nivelProcurado(procuradoAtual(u));
      return resp(caixa(f.emoji + ' 𝐒𝐔𝐀 𝐅𝐀𝐂𝐂̧𝐀̃𝐎', [
        `🏴 *${f.nome}*`,
        `${c.emoji} Cargo: *${c.nome}*`,
        `⭐ Pontos: *${g.pts}*${prox ? ' (próx. cargo: ' + prox.pts + ')' : ''}`,
        `🌟 Fama: *${g.fama || 0}*`,
        `${ne} Procurado: *${procuradoAtual(u)}%* (${nn})`,
        `🎯 Recompensa: *${R(recompensa(u))}*`,
        '',
        '🏅 Invasões vencidas: *' + (g.inv || 0) + '* | Missões: *' + (g.miss || 0) + '*', '🗡️ *!missaogangue* | *!invadir <facção>* | *!recrutar*'
      ]));
    }

    // ───────── !alinhar ─────────
    if (cmd === 'alinhar') {
      const f0 = minha();
      if (f0) return resp(`🏴 Você já é da *${f0.nome}*.\nPra sair: *!sairgangue*`);
      const cd = checarCooldown(u.ultimoAlinhar, 10 * 60000);
      if (!cd.ok) return resp(`⏰ A rua ainda tá de olho em você. Tente de novo em *${tempo(cd.minutos)}*.`);
      let f = args[0] ? achar(args.join(' ')) : null;
      if (args[0] && !f) return resp('⚠️ Facção não encontrada. Veja *!gangues*.');
      if (!f) f = FACCOES[Math.floor(Math.random() * FACCOES.length)];
      u.ultimoAlinhar = Date.now();
      const chance = Math.min(0.75, 0.45 + procuradoAtual(u) / 400);
      if (Math.random() > chance) {
        salvarShizuki(sender, u);
        return resp(caixa('❌ 𝐑𝐄𝐉𝐄𝐈𝐓𝐀𝐃𝐎', [
          `${f.emoji} *${f.fundador}* olhou pra você e riu.`, '',
          `💬 "Você não é verídico. Some daqui."`, '',
          '🎲 Nova tentativa em *10 min*.'
        ]));
      }
      u.gangue = { id: f.id, cargo: 0, pts: 0, fama: 0, desde: Date.now() };
      subirProc(u, 10);
      salvarShizuki(sender, u);
      const rivais = FACCOES.filter(x => x.id !== f.id).map(x => x.emoji + ' ' + x.nome).join('\n┃    ');
      return resp(caixa('✅ 𝐀𝐋𝐈𝐍𝐇𝐀𝐃𝐎!', [
        `${f.emoji} *${f.nome}* aceitou @${num(sender)}!`, '',
        `💬 _"${f.lema}"_ — ${f.fundador}`, '',
        `🔰 Cargo: *Recruta*`,
        `🎯 Recompensa na sua cabeça: *${R(recompensa(u))}*`, '',
        '⚠️ Agora você é alvo das rivais:', rivais, '',
        '🗡️ *!missaogangue* pra subir de cargo'
      ]), [sender]);
    }

    // ───────── !missaogangue ─────────
    if (cmd === 'missaogangue') {
      const f = minha();
      if (!f) return resp('🏴 Você precisa de uma facção. Use *!alinhar*.');
      const b = bloqueio(); if (b) return resp(b);
      const cd = checarCooldown(u.ultimaMissaoG, 5 * 60000);
      if (!cd.ok) return resp(`⏰ Aguarde *${tempo(cd.minutos)}* pra outra missão.`);
      u.ultimaMissaoG = Date.now();
      const g = u.gangue, mult = g.cargo + 1;
      const MISSOES = ['cobrou o pedágio de uma rua', 'escoltou uma carga suspeita', 'entregou um pacote sem perguntar', 'vigiou o quarteirão a noite toda'];
      const m = MISSOES[Math.floor(Math.random() * MISSOES.length)];
      const e = est(db, g.id);
      let txt;
      if (Math.random() < 0.7) {
        const ganho = Math.floor(rnd(200, 800) * mult), pts = Math.floor(rnd(8, 16));
        u.reais = (u.reais || 0) + ganho; g.pts += pts; g.fama = (g.fama || 0) + 2;
        e.cofre += Math.floor(ganho * 0.25); subirProc(u, 4); g.miss = (g.miss || 0) + 1; if (g.miss % 5 === 0) ajustarExtra(e, g.id, 1);
        txt = `✅ Você ${m}.\n┃ 💰 +${R(ganho)} | ⭐ +${pts} pts | 🌟 +2 fama` + (g.miss % 5 === 0 ? '\n┃ 👥 +1 membro recrutado pra facção' : '');
      } else {
        subirProc(u, 6);
        txt = `❌ Você tentou ${m.replace(/^(\w+)ou/, '$1ar')}, mas deu ruim.\n┃ 🔎 Procurado subiu`;
      }
      const promo = checarPromocao(u, sender, db);
      if (promo) txt += `\n┃\n┃ 🎖️ *PROMOVIDO a ${promo.emoji} ${promo.nome}!*\n┃ 🎯 Nova recompensa: *${R(recompensa(u))}*`;
      if (Math.random() < 0.2) {
        const riv = FACCOES.filter(x => x.id !== g.id);
        const r = riv[Math.floor(Math.random() * riv.length)];
        const perda = Math.min(Math.floor((u.reais || 0) * 0.05), 2000);
        u.reais = Math.max(0, (u.reais || 0) - perda);
        txt += `\n┃\n┃ 🩸 *EMBOSCADA!* ${r.emoji} ${r.nome} te pegou na saída.\n┃ 💸 Perdeu ${R(perda)}`;
      }
      salvarShizuki(sender, u); gravar(db);
      return resp(caixa(f.emoji + ' 𝐌𝐈𝐒𝐒𝐀̃𝐎', txt.split('\n').map(l => l.replace(/^┃ ?/, ''))));
    }

    // ───────── !invadir ─────────
    if (cmd === 'invadir') {
      const f = minha();
      if (!f) return resp('🏴 Você precisa de uma facção. Use *!alinhar*.');
      const b = bloqueio(); if (b) return resp(b);
      const alvo = achar(args.join(' '));
      if (!alvo) return resp('⚠️ Diga a facção alvo.\n\nEx: !invadir dkc\nVeja *!gangues*.');
      if (alvo.id === f.id) return resp('😅 Não dá pra invadir a própria facção.');
      const cd = checarCooldown(u.ultimoInvadir, 10 * 60000);
      if (!cd.ok) return resp(`⏰ Aguarde *${tempo(cd.minutos)}* pra outra invasão.`);
      const ed = est(db, alvo.id), ea = est(db, f.id);
      if (ed.protegidoAte > Date.now()) return resp(`🛡️ A *${alvo.nome}* acabou de ser invadida e está de guarda alta. Tente em *${Math.ceil((ed.protegidoAte - Date.now()) / 60000)} min*.`);
      u.ultimoInvadir = Date.now();
      const g = u.gangue;
      const atk = poder(users, f.id) * rnd(0.7, 1.3) + (g.cargo + 1) * 15;
      const def = poder(users, alvo.id) * rnd(0.7, 1.3) + Math.min(ed.cofre / 2000, 50);
      let linhas;
      if (atk > def) {
        const butim = Math.min(Math.max(Math.floor(ed.cofre * 0.15), Math.min(ed.cofre, 300)), 20000);
        ed.cofre -= butim; ed.protegidoAte = Date.now() + 10 * 60000; ed.der++;
        ea.vit++; ea.cofre += Math.floor(butim * 0.2); ajustarExtra(ea, f.id, 1); ajustarExtra(ed, alvo.id, -1); g.inv = (g.inv || 0) + 1;
        u.reais = (u.reais || 0) + butim; g.pts += 30; g.fama = (g.fama || 0) + 10; subirProc(u, 15);
        linhas = [`🏆 *VITÓRIA!* ${f.emoji} ${f.nome} invadiu ${alvo.emoji} ${alvo.nome}!`, '', `💰 Butim: *${R(butim)}*`, '⭐ +30 pts | 🌟 +10 fama', '🔎 Procurado +15'];
      } else {
        const perda = Math.min(Math.floor((u.reais || 0) * 0.1), 5000);
        u.reais = Math.max(0, (u.reais || 0) - perda); ea.der++; ed.vit++; ajustarExtra(ea, f.id, -1); ajustarExtra(ed, alvo.id, 1);
        g.pts += 5; subirProc(u, 5);
        linhas = [`💥 *DERROTA!* ${alvo.emoji} ${alvo.nome} repeliu a invasão.`, '', `💸 Você perdeu *${R(perda)}*`, '⭐ +5 pts (pela coragem)'];
      }
      const promo = checarPromocao(u, sender, db);
      if (promo) linhas.push('', `🎖️ *PROMOVIDO a ${promo.emoji} ${promo.nome}!*`);
      salvarShizuki(sender, u); gravar(db);
      return resp(caixa('⚔️ 𝐈𝐍𝐕𝐀𝐒𝐀̃𝐎', linhas));
    }

    // ───────── !recrutar ─────────
    if (cmd === 'recrutar') {
      const f = minha();
      if (!f) return resp('🏴 Você precisa de uma facção. Use *!alinhar*.');
      const bl = bloqueio(); if (bl) return resp(bl);
      const g = u.gangue;
      if (g.cargo < 1) return resp('🔰 Só *Soldado* ou acima pode recrutar. Faça *!missaogangue* pra subir.');
      const cd = checarCooldown(u.ultimoRecrutar, 10 * 60000);
      if (!cd.ok) return resp(`⏰ Aguarde *${tempo(cd.minutos)}* pra recrutar de novo.`);
      const n = Math.max(1, Math.min(parseInt(args[0]) || 1, 10));
      const custo = 3000 * n;
      if ((u.reais || 0) < custo) return resp(`💸 Recrutar ${n} custa *${R(custo)}* e você tem *${R(u.reais)}*.`);
      u.reais -= custo; u.ultimoRecrutar = Date.now();
      const e = est(db, g.id); ajustarExtra(e, g.id, n);
      g.pts += 4 * n; g.fama = (g.fama || 0) + n;
      const linhas = [`${f.emoji} Você recrutou *${n}* membro(s) pra *${f.nome}*!`, '', `💸 Custo: *${R(custo)}*`, `⭐ +${4 * n} pts | 🌟 +${n} fama`, `👥 Total: *${totalMembros(users, f.id) + n}* membros`];
      const promo = checarPromocao(u, sender, db);
      if (promo) linhas.push('', `🎖️ *PROMOVIDO a ${promo.emoji} ${promo.nome}!*`);
      salvarShizuki(sender, u); gravar(db);
      return resp(caixa('👥 𝐑𝐄𝐂𝐑𝐔𝐓𝐀𝐌𝐄𝐍𝐓𝐎', linhas));
    }

    // ───────── !doargangue ─────────
    if (cmd === 'doargangue') {
      const f = minha();
      if (!f) return resp('🏴 Você precisa de uma facção. Use *!alinhar*.');
      const v = Math.floor(Number(String(args[0] || '').replace(/[^0-9]/g, '')));
      if (!v || v < 100) return resp('⚠️ Diga o valor (mín. R$ 100).\n\nEx: !doargangue 5000');
      if ((u.reais || 0) < v) return resp(`💸 Você só tem *${R(u.reais)}*.`);
      u.reais -= v;
      const g = u.gangue, e = est(db, g.id);
      e.cofre += v; g.pts += Math.floor(v / 200); g.fama = (g.fama || 0) + Math.floor(v / 2000);
      const linhas = [`${f.emoji} Você depositou *${R(v)}* no cofre da *${f.nome}*.`, '', `💰 Cofre: *${R(e.cofre)}*`, `⭐ +${Math.floor(v / 200)} pts | 🌟 +${Math.floor(v / 2000)} fama`];
      const promo = checarPromocao(u, sender, db);
      if (promo) linhas.push('', `🎖️ *PROMOVIDO a ${promo.emoji} ${promo.nome}!*`);
      salvarShizuki(sender, u); gravar(db);
      return resp(caixa('💰 𝐃𝐎𝐀𝐂̧𝐀̃𝐎', linhas));
    }

    // ───────── !sairgangue ─────────
    if (cmd === 'sairgangue') {
      const f = minha();
      if (!f) return resp('🏴 Você não está em nenhuma facção.');
      const multa = Math.min(Math.max(500, Math.floor((u.reais || 0) * 0.15)), 20000, u.reais || 0);
      u.reais = (u.reais || 0) - multa;
      const e = est(db, f.id); if (e.lider === sender) e.lider = null;
      subirProc(u, 10);
      u.gangue = null; u.ultimoAlinhar = Date.now();
      salvarShizuki(sender, u); gravar(db);
      return resp(caixa('🚪 𝐒𝐀𝐈́𝐃𝐀', [`${f.emoji} Você largou a *${f.nome}*.`, `💸 Multa: *${R(multa)}*`, '🔎 Procurado +10 (traidor)', '⏰ Só pode se alinhar de novo em *10 min*.']));
    }

    // ───────── !rankgangues ─────────
    if (cmd === 'rankgangues') {
      const ord = [...FACCOES].sort((a, b) => poder(users, b.id) - poder(users, a.id));
      const medalhas = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      const linhas = ord.map((f, i) => `${medalhas[i]} ${f.emoji} *${f.nome}* — ⚔️ ${poder(users, f.id)} | 🏆 ${est(db, f.id).vit}V`);
      const top = Object.entries(users).filter(([, x]) => x && x.gangue).sort((a, b) => recompensa(b[1]) - recompensa(a[1])).slice(0, 5);
      linhas.push('', '🎯 *Mais procurados:*');
      if (!top.length) linhas.push('Ninguém ainda...');
      top.forEach(([j, x], i) => linhas.push(`${i + 1}. @${num(j)} ${CARGOS[x.gangue.cargo].emoji} — ${R(recompensa(x))}`));
      return resp(caixa('🏆 𝐑𝐀𝐍𝐊 𝐃𝐀𝐒 𝐅𝐀𝐂̧𝐎̃𝐄𝐒', linhas), top.map(t => t[0]));
    }
  }
};
