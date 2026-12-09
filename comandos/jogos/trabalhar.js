import { abrirExpediente } from '../../sistemas/expediente.js';
import { checarBurnout } from '../../sistemas/trabalho3.js';

export default {
  nomes: ['trabalhar'],
  async executar(__x) {
    const { shizukiUser, acharEmprego, eVIP, SHIZUKI_DATA, checarCooldown, calcularSalario, desgastarVeiculo, salvarShizuki, isGroup, sender, sock, from, msg } = Object.assign({}, __x.utils, __x);
    if (!isGroup) return;
    const resp = t => sock.sendMessage(from, { text: t }, { quoted: msg });
    const u = shizukiUser(sender);
    const pm = globalThis.__presoMin ? globalThis.__presoMin(u) : 0;
    if (pm) return resp('⛓️ Você está preso! Faltam *' + pm + ' min*.\n💡 !fianca | !fugir');
    if (!u.emprego) return resp('❌ Você está desempregado!\n\nUse *!fazerprova* pra escolher uma vaga.');
    const emprego = acharEmprego(u.emprego);
    if (!emprego) return resp('❌ Emprego inválido! Use *!fazerprova*.');
    { const __bn = checarBurnout(u, salvarShizuki, sender); if (__bn) return resp(__bn); }
    const custoE = 10 + (emprego.nivel || 1) * 5;
    if (u.energia < custoE) return resp('😴 Você está exausto!\n\nUse *!dormir* pra recuperar energia.');
    const cdMs = (typeof eVIP === 'function' && eVIP(sender)) ? 5 * 60 * 1000 : SHIZUKI_DATA.cooldownTrabalho;
    const cd = checarCooldown(u.ultimoTrabalho, cdMs);
    if (!cd.ok) return resp('⏰ Calma! Você já trabalhou.\n\nAguarde *' + cd.minutos + ' minuto(s)*.');
    const sal = calcularSalario(emprego, u);
    desgastarVeiculo(u, sender, 2);
    u.energia -= custoE;
    u.ultimoTrabalho = Date.now();
    salvarShizuki(sender, u);
    return abrirExpediente(sock, from, msg, sender, emprego, sal);
  }
};
