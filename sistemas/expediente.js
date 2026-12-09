import { perderVida } from './hospital.js';
import { JOBS2 } from './cenas_extra.js';
import { EV_TRAB } from './eventos_trabalho.js';
import { petTrab } from './pets.js';

const MIN = 60000;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const mix = a => [...a].sort(() => Math.random() - 0.5);
const box = (t, l) => '╭━━━〔 ' + t + ' 〕━━━╮\n┃\n' + l.map(x => '┃ ' + x).join('\n') + '\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
const PASSOS = { 1: 3, 2: 3, 3: 4, 4: 4, 5: 5 };
const RISCO = { 1: 0, 2: 0.08, 3: 0.15, 4: 0.22, 5: 0.3 };
const TEMPO = { 1: 5, 2: 5, 3: 3, 4: 2, 5: 2 };
const PERIGO = ['policial', 'bombeiro', 'paramedico'];

// op: [emoji, nome, pontos 0-2, resultado]
const JOBS = {
  policial: { t: '🚓 𝐏𝐀𝐓𝐑𝐔𝐋𝐇𝐀', e: [
    { c: '📻 Rádio: briga de bar no centro.', o: [['🚨', 'Chegar de sirene e cercar o bar', 1, 'Todos se acalmaram, mas virou show.'], ['🗣️', 'Chegar a pé e apartar na conversa', 2, 'A briga acabou sem ninguém ferido.'], ['🔫', 'Entrar sacando a arma', 0, 'Exagero! O dono do bar reclamou.']] },
    { c: '🚗 Um carro ignora a blitz e acelera.', o: [['🏎️', 'Perseguir em alta velocidade', 0, 'Quase atropelou um pedestre.'], ['📻', 'Passar a placa pra outra viatura', 2, 'Cercaram o carro mais à frente.'], ['🛑', 'Deixar passar', 0, 'O suspeito fugiu e o chefe ficou furioso.']] },
    { c: '📝 Fim do turno: ocorrência pendente.', o: [['✍️', 'Registrar o B.O. completo', 2, 'Relatório impecável.'], ['📱', 'Resumir por mensagem', 1, 'Serviu, mas faltou detalhe.'], ['😴', 'Deixar pro próximo turno', 0, 'O delegado cobrou você.']] },
    { c: '🏪 Alarme de loja disparou de madrugada.', o: [['🔦', 'Cercar o local e aguardar apoio', 2, 'Perímetro seguro, suspeito rendido.'], ['🚪', 'Entrar sozinho pra ser rápido', 0, 'Você foi pego de surpresa.'], ['📻', 'Só registrar o alarme e seguir', 1, 'Pode ter sido falso, mas ficou o risco.']] },
    { c: '🧒 Um menor é flagrado com uma mochila suspeita.', o: [['🗣️', 'Conversar, revistar com respeito e acionar o conselho', 2, 'Procedimento correto.'], ['👊', 'Intimidar pra ele falar', 0, 'Abuso! A corregedoria abriu processo.'], ['🚔', 'Levar direto pra delegacia sem avisar ninguém', 1, 'Faltou comunicar o responsável.']] }
  ] },
  bombeiro: { t: '🚒 𝐀𝐋𝐀𝐑𝐌𝐄', e: [
    { c: '🔔 Alarme: incêndio num prédio de 3 andares.', o: [['🚒', 'Posicionar o caminhão e ligar o hidrante', 2, 'A água chegou ao 3º andar rápido.'], ['🏃', 'Entrar direto sem equipamento', 0, 'Você inalou fumaça e atrasou a equipe.'], ['📞', 'Esperar reforço chegar', 1, 'Seguro, mas o fogo cresceu.']] },
    { c: '👤 Uma pessoa pede socorro na janela.', o: [['🪜', 'Subir a escada Magirus', 2, 'Resgate perfeito!'], ['🛏️', 'Mandar pular no colchão de ar', 1, 'Funcionou, com um susto.'], ['🗣️', 'Gritar pra ela descer sozinha', 0, 'Ela entrou em pânico.']] },
    { c: '🧯 O fogo reacende na cozinha.', o: [['🧯', 'Usar o extintor certo e abafar', 2, 'Fogo controlado.'], ['💧', 'Jogar água em tudo', 0, 'Era óleo! O fogo se espalhou.'], ['🚪', 'Fechar a porta e isolar', 1, 'Segurou até o reforço chegar.']] },
    { c: '🌫️ Vazamento de gás num restaurante.', o: [['🚪', 'Evacuar, ventilar e cortar o registro sem faíscas', 2, 'Vazamento controlado.'], ['🔌', 'Ligar o exaustor elétrico', 0, 'Faísca! Quase explodiu.'], ['📞', 'Esperar a empresa de gás', 1, 'Seguro, mas demorou.']] },
    { c: '🌊 Alagamento prende um carro na rua.', o: [['🪢', 'Isolar a área e usar corda e bote', 2, 'Motorista resgatado.'], ['🏊', 'Mergulhar sem equipamento', 0, 'A correnteza quase levou você.'], ['🚧', 'Só sinalizar a rua', 1, 'Ninguém se feriu, mas o carro ficou preso.']] }
  ] },
  paramedico: { t: '🚑 𝐂𝐇𝐀𝐌𝐀𝐃𝐎', e: [
    { c: '📟 SAMU: homem caído na rua, sem reação.', o: [['🫀', 'Checar pulso e iniciar RCP', 2, 'Você estabilizou o paciente.'], ['🚑', 'Levar logo pra ambulância', 1, 'Perdeu tempo precioso.'], ['📱', 'Esperar a família chegar', 0, 'Demorou demais.']] },
    { c: '🩸 Ferimento com muito sangramento no braço.', o: [['🩹', 'Compressão direta no ferimento', 2, 'Sangramento contido.'], ['🧴', 'Lavar com álcool', 0, 'Piorou a dor e o sangue continuou.'], ['🪢', 'Torniquete na hora', 1, 'Funcionou, mas era exagero.']] },
    { c: '🏥 Chegada ao hospital.', o: [['📋', 'Passar o relato completo à equipe', 2, 'Triagem rapidíssima.'], ['🏃', 'Deixar o paciente e sair', 0, 'Faltaram informações no prontuário.'], ['📞', 'Ligar pra central primeiro', 1, 'Ok, mas atrasou a passagem.']] },
    { c: '🏍️ Acidente de moto: vítima consciente, capacete no chão.', o: [['🧍', 'Imobilizar o pescoço e avaliar', 2, 'Protocolo perfeito.'], ['🪑', 'Sentar a vítima pra ela respirar', 0, 'Risco de lesão na coluna.'], ['💧', 'Dar água e esperar', 1, 'Não ajudou muito.']] },
    { c: '🫁 Criança engasgada, sem conseguir falar.', o: [['🤲', 'Manobra de Heimlich adaptada', 2, 'Objeto expelido!'], ['💧', 'Dar água', 0, 'Piorou o engasgo.'], ['👏', 'Tapas nas costas sem avaliar', 1, 'Ajudou, mas sem técnica.']] }
  ] },
  medico: { t: '🩺 𝐏𝐋𝐀𝐍𝐓𝐀̃𝐎', e: [
    { c: '🤒 Paciente com febre alta e dor no corpo.', o: [['🩺', 'Fazer anamnese e examinar', 2, 'Diagnóstico preciso.'], ['💊', 'Receitar antibiótico direto', 0, 'Sem exame, a receita foi precipitada.'], ['🔬', 'Pedir todos os exames', 1, 'Correto, porém demorado.']] },
    { c: '📊 Exame mostra resultado fora do normal.', o: [['👨‍⚕️', 'Chamar o especialista', 2, 'Decisão segura.'], ['🙈', 'Ignorar e liberar', 0, 'Risco enorme!'], ['📞', 'Ligar pra família', 1, 'Informou, mas sem plano.']] },
    { c: '🏥 Pronto-socorro lotado.', o: [['📋', 'Fazer triagem por gravidade', 2, 'Os graves foram atendidos primeiro.'], ['⏱️', 'Atender por ordem de chegada', 1, 'Justo, mas um caso grave esperou.'], ['😤', 'Atender só os conhecidos', 0, 'Gerou denúncia.']] },
    { c: '💉 Paciente alérgico precisa de medicação.', o: [['📋', 'Checar o histórico de alergias antes', 2, 'Evitou uma reação grave.'], ['💊', 'Aplicar o padrão', 0, 'Reação alérgica!'], ['🗣️', 'Perguntar só ao acompanhante', 1, 'Informação incompleta.']] },
    { c: '🔪 Cirurgia de urgência: falta uma peça do kit.', o: [['⏸️', 'Pausar, repor o material e seguir o protocolo', 2, 'Cirurgia segura.'], ['✂️', 'Improvisar com o que tem', 0, 'Complicação na cirurgia.'], ['🏃', 'Transferir sem estabilizar', 1, 'Arriscado.']] }
  ] },
  ceo: { t: '👑 𝐃𝐈𝐑𝐄𝐓𝐎𝐑𝐈𝐀', e: [
    { c: '📉 Queda de 15% nas vendas do trimestre.', o: [['🔎', 'Analisar os dados e ajustar a estratégia', 2, 'A equipe reagiu bem ao plano.'], ['✂️', 'Demitir 20% da equipe', 0, 'O clima interno despencou.'], ['🤞', 'Esperar o mercado melhorar', 1, 'Nada piorou, nada melhorou.']] },
    { c: '🤝 Um investidor propõe comprar 30% da empresa.', o: [['📑', 'Pedir due diligence e negociar', 2, 'Você fechou uma proposta melhor.'], ['✍️', 'Aceitar na hora', 0, 'Você cedeu valor demais.'], ['🚪', 'Recusar sem ouvir', 1, 'Segurou o controle, mas perdeu caixa.']] },
    { c: '📣 Crise de imagem nas redes.', o: [['🎙️', 'Comunicado transparente e plano de ação', 2, 'A reputação se recuperou.'], ['🤐', 'Ficar em silêncio', 0, 'A crise cresceu.'], ['⚖️', 'Processar os críticos', 0, 'Piorou a imagem.']] },
    { c: '⚖️ Um sócio quer desviar verba pra um projeto pessoal.', o: [['📑', 'Auditar, documentar e levar ao conselho', 2, 'Governança preservada.'], ['🤐', 'Fingir que não viu', 0, 'O escândalo veio depois.'], ['🗣️', 'Confrontar em público', 1, 'Resolveu, mas vazou.']] },
    { c: '🌍 Chance de expandir pra outro país, com risco cambial.', o: [['📊', 'Estudar o mercado e entrar com piloto', 2, 'Expansão controlada.'], ['🚀', 'Expandir tudo de uma vez', 0, 'Queimou o caixa.'], ['🛑', 'Recusar por medo', 1, 'Segurança, mas o concorrente entrou.']] }
  ] }
};
const GEN = nome => ({ t: '💼 𝐄𝐗𝐏𝐄𝐃𝐈𝐄𝐍𝐓𝐄', e: [
  { c: '🌅 Início do turno de ' + nome + '.', o: [['⏰', 'Chegar cedo e se organizar', 2, 'Turno começou redondo.'], ['🚶', 'Chegar na hora', 1, 'Tudo normal.'], ['😴', 'Chegar atrasado', 0, 'O chefe notou.']] },
  { c: '⚠️ Um imprevisto atrapalha o serviço.', o: [['🧠', 'Resolver com calma', 2, 'Problema resolvido.'], ['🙋', 'Pedir ajuda ao colega', 1, 'Resolveu, mas demorou.'], ['🙈', 'Fingir que não viu', 0, 'Piorou depois.']] },
  { c: '📋 Fim do dia: hora de fechar o serviço.', o: [['✅', 'Conferir tudo antes de sair', 2, 'Nenhuma pendência.'], ['🏃', 'Sair correndo', 0, 'Ficaram erros.'], ['📝', 'Deixar um bilhete', 1, 'Ok pra amanhã.']] },
  { c: '📞 Um cliente exige falar com o gerente.', o: [['🤝', 'Ouvir, resolver o que dá e escalar o resto', 2, 'Cliente satisfeito.'], ['😤', 'Dizer que não é problema seu', 0, 'Reclamação formal.'], ['📱', 'Passar o contato e sumir', 1, 'Resolveu pela metade.']] },
  { c: '🔧 Um equipamento começa a falhar.', o: [['🛠️', 'Parar, avisar e isolar o equipamento', 2, 'Evitou prejuízo.'], ['🙈', 'Continuar usando', 0, 'Quebrou de vez.'], ['🔁', 'Reiniciar e torcer', 1, 'Funcionou por pouco.']] }
] });

async function enviar(sock, from, msg, texto, mentions, dados) {
  const env = await sock.sendMessage(from, { text: texto, mentions }, { quoted: msg });
  estados.set(env.key.id, { ...dados, exp: Date.now() + dados.ms });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

async function etapa(sock, from, msg, sender, S, aviso) {
  const E = S.cenas[S.i];
  const prog = S.cenas.map((_, i) => i < S.i ? S.hist[i] : i === S.i ? '🟨' : '⬛').join('');
  const l = [S.emp.emoji + ' *' + S.emp.nome + '* • Etapa *' + (S.i + 1) + '/' + S.cenas.length + '*', prog, ''];
  if (aviso) l.push(aviso, '');
  l.push(E.c, '', 'Marque esta mensagem e', 'responda só o número:', '', ...E.o.map((o, i) => NUM[i] + ' ' + o[0] + ' *' + o[1] + '*'), '', '⏳ _Você tem ' + (S.ms / MIN) + ' min nessa etapa._');
  await enviar(sock, from, msg, box(S.t, l), [sender], S);
}

export async function abrirExpediente(sock, from, msg, sender, emp, sal) {
  const base = JOBS[emp.id] || JOBS2[emp.id] || GEN(emp.nome);
  const lv = emp.nivel || 1;
  const cenas = mix(base.e).slice(0, PASSOS[lv] || 3).map(x => ({ c: x.c, o: mix(x.o) }));
  if (Math.random() < 0.35) { const ev = EV_TRAB[Math.floor(Math.random() * EV_TRAB.length)]; cenas.splice(Math.floor(Math.random() * (cenas.length + 1)), 0, { c: ev.c, o: mix(ev.o) }); }
  const S = { dono: key(sender), emp, t: base.t, cenas, sal, i: 0, score: 0, falhas: 0, hist: [], lv, ms: (TEMPO[lv] || 5) * MIN };
  await etapa(sock, from, msg, sender, S, '🕗 Seu expediente começou!');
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
    if (Date.now() > S.exp) { await fala('⌛ Você demorou demais e o serviço andou sem você. Turno perdido, sem pagamento.'); return true; }
    const o = S.cenas[S.i].o[Number(t) - 1];
    let pts = o[2], txt = o[3];
    const r = Math.random(), risco = RISCO[S.lv] || 0;
    if (pts === 2 && r < risco) { pts = 1; txt = 'Você agiu certo, mas um imprevisto atrapalhou o resultado.'; }
    else if (pts === 1 && r < risco / 2) { pts = 0; txt = 'A decisão morna não segurou e deu problema.'; }
    S.score += pts; if (!pts) S.falhas++;
    S.hist.push(pts === 2 ? '🟩' : pts === 1 ? '🟧' : '🟥'); S.i++;
    const aviso = (pts === 2 ? '✅ ' : pts === 1 ? '🟡 ' : '❌ ') + txt;
    if (S.i < S.cenas.length) { await etapa(sock, from, msg, sender, S, aviso); return true; }
    const ratio = S.score / (S.cenas.length * 2);
    const __u0 = shizukiUser(sender), __b0 = (__u0.burn && Date.now() - (__u0.burn.t || 0) < 2 * 3600000) ? (__u0.burn.n || 0) : 0;
    const mult = Math.max(0.15, ratio * 1.5 - 0.1) * (1 + Math.min(100, __u0.rep || 0) / 100 * 0.2) * (1 + (__u0.aumento || 0)) * (1 + petTrab(__u0, S.emp.id)) * (__b0 >= 8 ? 0.5 : __b0 >= 5 ? 0.7 : 1);
    const pago = Math.floor(S.sal.total * mult);
    const u = shizukiUser(sender);
    u.reais = (u.reais || 0) + pago;
    u.totalGanho = (u.totalGanho || 0) + pago;
    if (!u.bn) u.bn = { base: (u.totalGanho || 0) - pago, base13: (u.totalGanho || 0) - pago, ult: 0, ano13: 0 };
    u.totalTrabalhos = (u.totalTrabalhos || 0) + 1;
    const ganhoInt = ratio >= 0.8 ? 2 : ratio >= 0.5 ? 1 : 0;
    u.intelecto = Math.min(100, (u.intelecto || 0) + ganhoInt);
    u.rep = Math.max(0, Math.min(100, (u.rep || 0) + (ratio >= 0.8 ? 2 : ratio >= 0.5 ? 1 : ratio < 0.3 ? -2 : 0)));
    u.burn = { n: __b0 + 1, t: Date.now() };
    let dano = 0;
    if (PERIGO.includes(S.emp.id) && S.falhas) { dano = 6 * S.falhas; perderVida(u, dano); }
    salvarShizuki(sender, u);
    const nota = ratio >= 0.8 ? '🏆 Turno excelente!' : ratio >= 0.5 ? '👍 Turno razoável.' : '😬 Turno péssimo.';
    const l = [aviso, '', S.hist.join(''), nota, '⭐ Desempenho: *' + S.score + '/' + (S.cenas.length * 2) + '*', '💵 Base: *' + R(S.sal.base) + '* • x' + mult.toFixed(2), '💰 Recebeu: *' + R(pago) + '*', '🧠 Intelecto +' + ganhoInt + ' (*' + u.intelecto + '/100*)'];
    if (dano) l.push('❤️ *-' + dano + ' de vida* (erros em serviço)');
    if (petTrab(u, S.emp.id) > 0) l.push('🐾 Seu pet ajudou: *+' + Math.round(petTrab(u, S.emp.id) * 100) + '%* no salário');
    l.push('🏅 Reputação: *' + u.rep + '/100*' + (u.burn.n >= 6 ? ' • 💤 *cansado: salário reduzido, descanse!*' : u.burn.n >= 4 ? ' • 😮‍💨 começando a cansar' : ''));
    l.push('💰 Saldo: *' + R(u.reais) + '*', '', '⏰ Próximo turno em 10 min.');
    await fala(box('💵 𝐅𝐈𝐌 𝐃𝐎 𝐓𝐔𝐑𝐍𝐎', l));
  } catch (err) {
    console.log('[expediente]', err.stack);
    await fala('⚠️ Erro no expediente: ' + err.message);
  }
  return true;
}
