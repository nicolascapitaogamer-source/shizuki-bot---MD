const MIN = 60000;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const mix = a => [...a].sort(() => Math.random() - 0.5);
const box = (t, l) => '╭━━━〔 ' + t + ' 〕━━━╮\n┃\n' + l.map(x => '┃ ' + x).join('\n') + '\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';

// op: [emoji, nome, pontos 0-2, resultado]
const JOBS = {
  policial: { t: '🚓 𝐏𝐀𝐓𝐑𝐔𝐋𝐇𝐀', e: [
    { c: '📻 Rádio: briga de bar no centro.', o: [['🚨', 'Chegar de sirene e cercar o bar', 1, 'Todos se acalmaram, mas virou show.'], ['🗣️', 'Chegar a pé e apartar na conversa', 2, 'A briga acabou sem ninguém ferido.'], ['🔫', 'Entrar sacando a arma', 0, 'Exagero! O dono do bar reclamou.']] },
    { c: '🚗 Um carro ignora a blitz e acelera.', o: [['🏎️', 'Perseguir em alta velocidade', 0, 'Quase atropelou um pedestre.'], ['📻', 'Passar a placa pra outra viatura', 2, 'Cercaram o carro mais à frente.'], ['🛑', 'Deixar passar', 0, 'O suspeito fugiu e o chefe ficou furioso.']] },
    { c: '📝 Fim do turno: ocorrência pendente.', o: [['✍️', 'Registrar o B.O. completo', 2, 'Relatório impecável.'], ['📱', 'Resumir por mensagem', 1, 'Serviu, mas faltou detalhe.'], ['😴', 'Deixar pro próximo turno', 0, 'O delegado cobrou você.']] }
  ] },
  bombeiro: { t: '🚒 𝐀𝐋𝐀𝐑𝐌𝐄', e: [
    { c: '🔔 Alarme: incêndio num prédio de 3 andares.', o: [['🚒', 'Posicionar o caminhão e ligar o hidrante', 2, 'A água chegou ao 3º andar rápido.'], ['🏃', 'Entrar direto sem equipamento', 0, 'Você inalou fumaça e atrasou a equipe.'], ['📞', 'Esperar reforço chegar', 1, 'Seguro, mas o fogo cresceu.']] },
    { c: '👤 Uma pessoa pede socorro na janela.', o: [['🪜', 'Subir a escada Magirus', 2, 'Resgate perfeito!'], ['🛏️', 'Mandar pular no colchão de ar', 1, 'Funcionou, com um susto.'], ['🗣️', 'Gritar pra ela descer sozinha', 0, 'Ela entrou em pânico.']] },
    { c: '🧯 O fogo reacende na cozinha.', o: [['🧯', 'Usar o extintor certo e abafar', 2, 'Fogo controlado.'], ['💧', 'Jogar água em tudo', 0, 'Era óleo! O fogo se espalhou.'], ['🚪', 'Fechar a porta e isolar', 1, 'Segurou até o reforço chegar.']] }
  ] },
  paramedico: { t: '🚑 𝐂𝐇𝐀𝐌𝐀𝐃𝐎', e: [
    { c: '📟 SAMU: homem caído na rua, sem reação.', o: [['🫀', 'Checar pulso e iniciar RCP', 2, 'Você estabilizou o paciente.'], ['🚑', 'Levar logo pra ambulância', 1, 'Perdeu tempo precioso.'], ['📱', 'Esperar a família chegar', 0, 'Demorou demais.']] },
    { c: '🩸 Ferimento com muito sangramento no braço.', o: [['🩹', 'Compressão direta no ferimento', 2, 'Sangramento contido.'], ['🧴', 'Lavar com álcool', 0, 'Piorou a dor e o sangue continuou.'], ['🪢', 'Torniquete na hora', 1, 'Funcionou, mas era exagero.']] },
    { c: '🏥 Chegada ao hospital.', o: [['📋', 'Passar o relato completo à equipe', 2, 'Triagem rapidíssima.'], ['🏃', 'Deixar o paciente e sair', 0, 'Faltaram informações no prontuário.'], ['📞', 'Ligar pra central primeiro', 1, 'Ok, mas atrasou a passagem.']] }
  ] },
  medico: { t: '🩺 𝐏𝐏𝐋𝐀𝐍𝐓𝐀̃𝐎', e: [
    { c: '🤒 Paciente com febre alta e dor no corpo.', o: [['🩺', 'Fazer anamnese e examinar', 2, 'Diagnóstico preciso.'], ['💊', 'Receitar antibiótico direto', 0, 'Sem exame, a receita foi precipitada.'], ['🔬', 'Pedir todos os exames', 1, 'Correto, porém demorado.']] },
    { c: '📊 Exame mostra resultado fora do normal.', o: [['👨‍⚕️', 'Chamar o especialista', 2, 'Decisão segura.'], ['🙈', 'Ignorar e liberar', 0, 'Risco enorme!'], ['📞', 'Ligar pra família', 1, 'Informou, mas sem plano.']] },
    { c: '🏥 Pronto-socorro lotado.', o: [['📋', 'Fazer triagem por gravidade', 2, 'Os graves foram atendidos primeiro.'], ['⏱️', 'Atender por ordem de chegada', 1, 'Justo, mas um caso grave esperou.'], ['😤', 'Atender só os conhecidos', 0, 'Gerou denúncia.']] }
  ] },
  ceo: { t: '👑 𝐃𝐈𝐑𝐄𝐓𝐎𝐑𝐈𝐀', e: [
    { c: '📉 Queda de 15% nas vendas do trimestre.', o: [['🔎', 'Analisar os dados e ajustar a estratégia', 2, 'A equipe reagiu bem ao plano.'], ['✂️', 'Demitir 20% da equipe', 0, 'O clima interno despencou.'], ['🤞', 'Esperar o mercado melhorar', 1, 'Nada piorou, nada melhorou.']] },
    { c: '🤝 Um investidor propõe comprar 30% da empresa.', o: [['📑', 'Pedir due diligence e negociar', 2, 'Você fechou uma proposta melhor.'], ['✍️', 'Aceitar na hora', 0, 'Você cedeu valor demais.'], ['🚪', 'Recusar sem ouvir', 1, 'Segurou o controle, mas perdeu caixa.']] },
    { c: '📣 Crise de imagem nas redes.', o: [['🎙️', 'Comunicado transparente e plano de ação', 2, 'A reputação se recuperou.'], ['🤐', 'Ficar em silêncio', 0, 'A crise cresceu.'], ['⚖️', 'Processar os críticos', 0, 'Piorou a imagem.']] }
  ] }
};
const GEN = nome => ({ t: '💼 𝐄𝐗𝐏𝐄𝐃𝐈𝐄𝐍𝐓𝐄', e: [
  { c: '🌅 Início do turno de ' + nome + '.', o: [['⏰', 'Chegar cedo e se organizar', 2, 'Turno começou redondo.'], ['🚶', 'Chegar na hora', 1, 'Tudo normal.'], ['😴', 'Chegar atrasado', 0, 'O chefe notou.']] },
  { c: '⚠️ Um imprevisto atrapalha o serviço.', o: [['🧠', 'Resolver com calma', 2, 'Problema resolvido.'], ['🙋', 'Pedir ajuda ao colega', 1, 'Resolveu, mas demorou.'], ['🙈', 'Fingir que não viu', 0, 'Piorou depois.']] },
  { c: '📋 Fim do dia: hora de fechar o serviço.', o: [['✅', 'Conferir tudo antes de sair', 2, 'Nenhuma pendência.'], ['🏃', 'Sair correndo', 0, 'Ficaram erros.'], ['📝', 'Deixar um bilhete', 1, 'Ok pra amanhã.']] }
] });

async function enviar(sock, from, msg, texto, mentions, dados) {
  const env = await sock.sendMessage(from, { text: texto, mentions }, { quoted: msg });
  estados.set(env.key.id, { ...dados, exp: Date.now() + 5 * MIN });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

async function etapa(sock, from, msg, sender, S, aviso) {
  const J = S.job, E = J.e[S.i];
  const prog = [0, 1, 2].map(i => i < S.i ? '🟩' : i === S.i ? '🟨' : '⬛').join('');
  const l = [S.emp.emoji + ' *' + S.emp.nome + '* • Etapa *' + (S.i + 1) + '/3*', prog, ''];
  if (aviso) l.push(aviso, '');
  l.push(E.c, '', 'Marque esta mensagem e', 'responda só o número:', '', ...E.o.flatMap((o, i) => [NUM[i] + ' ' + o[0] + ' *' + o[1] + '*']), '', '⏳ _Você tem 5 minutos._');
  await enviar(sock, from, msg, box(J.t, l), [sender], S);
}

export async function abrirExpediente(sock, from, msg, sender, emp, sal) {
  const base = JOBS[emp.id] || GEN(emp.nome);
  const job = { t: base.t, e: base.e.map(x => ({ c: x.c, o: mix(x.o) })) };
  await etapa(sock, from, msg, sender, { dono: key(sender), emp, job, sal, i: 0, score: 0 }, '🕗 Seu expediente começou!');
}

export async function tratarExpediente(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki }) {
  if (!stanzaId) return false;
  const S = estados.get(stanzaId);
  if (!S || key(sender) !== S.dono) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  const fala = (x, m = [sender]) => sock.sendMessage(from, { text: x, mentions: m }, { quoted: msg });
  try {
    estados.delete(stanzaId);
    if (Date.now() > S.exp) { await fala('⌛ Você sumiu do serviço. O turno foi perdido, sem pagamento.'); return true; }
    const o = S.job.e[S.i].o[Number(t) - 1];
    S.score += o[2]; S.i++;
    const aviso = (o[2] === 2 ? '✅ ' : o[2] === 1 ? '🟡 ' : '❌ ') + o[3];
    if (S.i < 3) { await etapa(sock, from, msg, sender, S, aviso); return true; }
    const mult = 0.5 + S.score / 6;
    const pago = Math.floor(S.sal.total * mult);
    const u = shizukiUser(sender);
    u.reais = (u.reais || 0) + pago;
    u.totalGanho = (u.totalGanho || 0) + pago;
    u.totalTrabalhos = (u.totalTrabalhos || 0) + 1;
    const ganhoInt = S.score >= 5 ? 2 : 1;
    u.intelecto = Math.min(100, (u.intelecto || 0) + ganhoInt);
    salvarShizuki(sender, u);
    const nota = S.score >= 5 ? '🏆 Turno excelente!' : S.score >= 3 ? '👍 Turno bom.' : '😬 Turno ruim.';
    await fala(box('💵 𝐅𝐈𝐌 𝐃𝐎 𝐓𝐔𝐑𝐍𝐎', [aviso, '', nota, '⭐ Desempenho: *' + S.score + '/6*', '💵 Base: *' + R(S.sal.base) + '* • x' + mult.toFixed(2), '💰 Recebeu: *' + R(pago) + '*', '🧠 Intelecto +' + ganhoInt + ' (*' + u.intelecto + '/100*)', '💰 Saldo: *' + R(u.reais) + '*', '', '⏰ Próximo turno em 10 min.']));
  } catch (err) {
    console.log('[expediente]', err.stack);
    await fala('⚠️ Erro no expediente: ' + err.message);
  }
  return true;
}
