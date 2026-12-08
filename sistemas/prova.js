import { procuradoAtual } from './crime_policia.js';

const MIN = 60000, TOTAL = 7, NEED = 5;
const NUM = ['1️⃣', '2️⃣', '3️⃣'];
const estados = new Map();
const ativos = new Map();
const key = j => String(j || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
const R = n => 'R$ ' + Number(n || 0).toLocaleString('pt-BR');
const mix = a => [...a].sort(() => Math.random() - 0.5);
const box = (t, l) => '╭━━━〔 ' + t + ' 〕━━━╮\n┃\n' + l.map(x => '┃ ' + x).join('\n') + '\n┃\n╰━━━━━━━━━━━━━━━━━━━━━━━━╯';
const INTRO = ['Marque esta mensagem e', 'responda só o número:', ''];
const NIVEL = { 1: '🟢 Fácil', 2: '🟡 Médio', 3: '🟠 Difícil', 4: '🔴 Muito difícil', 5: '💀 Lendário' };
export const INT_MIN = { 1: 0, 2: 10, 3: 25, 4: 45, 5: 70 };
export const intMin = e => e.int ?? INT_MIN[e.nivel] ?? 0;
const needDe = e => e.need ?? NEED;
const barra = v => { const n = Math.min(10, Math.floor(v / 10)); return '🟦'.repeat(n) + '⬜'.repeat(10 - n); };
const falar = (sock, from, msg, t, m = []) => sock.sendMessage(from, { text: t, mentions: m }, { quoted: msg });

// [pergunta, certa, errada1, errada2]  (uma lista por vaga)
const BANCO = {
  atendente: [
    ['Cliente reclama de um pedido errado. O que fazer primeiro?', 'Ouvir com calma e pedir desculpas', 'Discutir com ele', 'Ignorar a reclamação'],
    ['O que é upselling?', 'Oferecer um item maior ou melhor ao cliente', 'Devolver o dinheiro', 'Fechar o caixa'],
    ['Como cumprimentar um cliente?', 'Com sorriso e boa educação', 'Sem olhar para ele', 'Só depois de ele falar três vezes'],
    ['O cliente pagou R$ 50 por uma conta de R$ 37,50. Qual o troco?', 'R$ 12,50', 'R$ 13,50', 'R$ 12,00'],
    ['O que fazer com um alimento que caiu no chão antes de servir?', 'Descartar', 'Soprar e servir', 'Servir rápido'],
    ['No estoque, o que significa FIFO?', 'Primeiro que entra, primeiro que sai', 'Fila de clientes', 'Fechamento de caixa'],
    ['Qual documento comprova a compra do cliente?', 'Nota fiscal', 'Cardápio', 'Crachá'],
    ['Fila grande no horário de pico. Melhor atitude?', 'Manter a calma e atender com agilidade', 'Fechar o caixa', 'Atender só quem conhece']
  ],
  motorista: [
    ['O que significa a placa PARE?', 'Parada obrigatória', 'Reduzir a velocidade', 'Siga em frente'],
    ['Qual cor do semáforo indica atenção?', 'Amarelo', 'Verde', 'Azul'],
    ['Qual documento é obrigatório para dirigir?', 'CNH', 'CPF', 'Título de eleitor'],
    ['O que significa a sigla CNH?', 'Carteira Nacional de Habilitação', 'Carteira Nacional de Habilidades', 'Cadastro Nacional de Habilitados'],
    ['Qual regra ajuda a manter distância segura do carro da frente?', 'Regra dos dois segundos', 'Regra do meio metro', 'Regra do pisca-alerta'],
    ['O que fazer em chuva forte?', 'Reduzir a velocidade', 'Acelerar para sair logo', 'Usar o pisca-alerta o tempo todo'],
    ['Qual a função do cinto de segurança?', 'Reduzir lesões em impactos', 'Aumentar a velocidade', 'Economizar combustível'],
    ['O que fazer ao ver uma ambulância com sirene?', 'Dar passagem com segurança', 'Acelerar na frente dela', 'Ignorar']
  ],
  cozinheiro: [
    ['Qual faixa de temperatura é a zona de perigo para bactérias?', 'Entre 5 °C e 60 °C', 'Abaixo de 0 °C', 'Acima de 100 °C'],
    ['Qual a proporção comum de água para arroz branco?', 'Cerca de 2 para 1', '5 para 1', 'Sem água'],
    ['O que é mise en place?', 'Organizar os ingredientes antes de cozinhar', 'Um tipo de molho', 'Técnica de fritura'],
    ['Qual corte forma cubinhos bem pequenos?', 'Brunoise', 'Julienne', 'Rodela'],
    ['Por que usar tábuas separadas para carne crua e vegetais?', 'Evitar contaminação cruzada', 'Deixar mais bonito', 'Afiar a faca'],
    ['Quanto tempo ferver um ovo para ficar duro?', 'Cerca de 8 a 10 minutos', 'Cerca de 1 minuto', 'Cerca de 30 minutos'],
    ['O que é refogar?', 'Cozinhar em pouca gordura mexendo', 'Assar no forno', 'Congelar'],
    ['Como lavar as mãos antes de cozinhar?', 'Água e sabão por cerca de 20 segundos', 'Só com água', 'Passar no avental']
  ],
  veterinario: [
    ['Qual a temperatura normal de um cão adulto?', 'Entre 38 °C e 39 °C', 'Entre 35 °C e 36 °C', 'Entre 41 °C e 42 °C'],
    ['Qual vacina protege contra a raiva?', 'Antirrábica', 'V10', 'Tríplice felina'],
    ['Qual doença os carrapatos transmitem com frequência aos cães?', 'Erliquiose', 'Cinomose', 'Parvovirose'],
    ['Quantos dentes tem um cão adulto?', '42', '32', '28'],
    ['Qual alimento é tóxico para cães?', 'Chocolate', 'Arroz', 'Cenoura'],
    ['O que é a castração?', 'Remoção cirúrgica dos órgãos reprodutores', 'Vacinação anual', 'Corte de unhas'],
    ['Qual animal é ruminante?', 'Vaca', 'Cavalo', 'Porco'],
    ['Qual a gestação média de uma cadela?', 'Cerca de 63 dias', 'Cerca de 30 dias', 'Cerca de 120 dias']
  ],
  advogado: [
    ['O que é habeas corpus?', 'Garantia contra prisão ou constrangimento ilegal', 'Pedido de indenização', 'Recurso trabalhista'],
    ['Qual norma está no topo da hierarquia das leis brasileiras?', 'Constituição Federal', 'Código de Trânsito', 'Estatuto da Cidade'],
    ['O que é jurisprudência?', 'Conjunto de decisões reiteradas dos tribunais', 'Lei nova aprovada', 'Contrato entre partes'],
    ['O que significa in dubio pro reo?', 'Na dúvida, decide-se a favor do réu', 'Na dúvida, condena-se', 'O réu deve provar tudo'],
    ['Qual a maioridade penal no Brasil?', '18 anos', '16 anos', '21 anos'],
    ['O que é uma procuração?', 'Documento que dá poderes para representar outra pessoa', 'Sentença final', 'Certidão de nascimento'],
    ['Quem acusa o réu na maioria dos crimes?', 'Ministério Público', 'Defensoria Pública', 'Delegado'],
    ['O que é prescrição?', 'Perda do direito de agir pelo passar do tempo', 'Condenação definitiva', 'Prisão preventiva']
  ],
  programador: [
    ['Qual a complexidade média do Merge Sort?', 'O(n log n)', 'O(n²)', 'O(log n)'],
    ['O que faz o comando git commit?', 'Registra as alterações no repositório local', 'Envia ao servidor remoto', 'Apaga o branch'],
    ['Qual estrutura de dados segue a regra LIFO?', 'Pilha', 'Fila', 'Árvore'],
    ['O que significa API?', 'Interface de Programação de Aplicações', 'Aplicativo de Processamento Interno', 'Acesso Padrão à Internet'],
    ['Em JavaScript, qual operador compara valor e tipo?', '===', '==', '='],
    ['Qual código HTTP indica página não encontrada?', '404', '500', '200'],
    ['O que é chave primária num banco de dados?', 'Identificador único de cada registro', 'Senha do banco', 'Cópia de segurança'],
    ['Qual a complexidade da busca binária?', 'O(log n)', 'O(n)', 'O(n²)']
  ],
  medico: [
    ['Qual o osso mais longo do corpo humano?', 'Fêmur', 'Tíbia', 'Úmero'],
    ['Qual órgão produz a insulina?', 'Pâncreas', 'Fígado', 'Rim'],
    ['Qual o valor aproximado de uma pressão arterial normal?', '120/80 mmHg', '180/110 mmHg', '80/40 mmHg'],
    ['Qual célula do sangue transporta oxigênio?', 'Hemácia', 'Plaqueta', 'Leucócito'],
    ['O que significa taquicardia?', 'Batimentos cardíacos acelerados', 'Batimentos lentos', 'Parada cardíaca'],
    ['Qual exame registra a atividade elétrica do coração?', 'Eletrocardiograma', 'Ressonância magnética', 'Ultrassom abdominal'],
    ['Qual vitamina o corpo produz com a luz do sol?', 'Vitamina D', 'Vitamina C', 'Vitamina B12'],
    ['Qual é o juramento tradicional dos médicos?', 'Juramento de Hipócrates', 'Juramento de Galeno', 'Juramento de Pasteur']
  ],
  ceo: [
    ['O que significa EBITDA?', 'Lucro antes de juros, impostos, depreciação e amortização', 'Lucro líquido após impostos e dividendos', 'Receita bruta menos custos fixos'],
    ['O que é due diligence numa aquisição?', 'Auditoria prévia da empresa-alvo', 'Assinatura final do contrato', 'Pagamento das dívidas da empresa'],
    ['Qual índice mede a inflação oficial no Brasil?', 'IPCA', 'Selic', 'PIB'],
    ['O que mede a liquidez corrente?', 'Capacidade de pagar dívidas de curto prazo', 'Lucro por ação', 'Giro anual do estoque'],
    ['O que é governança corporativa?', 'Regras e práticas que dirigem e controlam a empresa', 'Setor que cuida do RH', 'Plano anual de marketing'],
    ['Qual o principal papel do Conselho de Administração?', 'Definir a estratégia e fiscalizar a diretoria', 'Executar tarefas operacionais', 'Atender clientes'],
    ['O que é um turnaround?', 'Reestruturação para recuperar uma empresa em crise', 'Fusão com concorrente', 'Abertura de capital'],
    ['O que é burn rate?', 'Ritmo em que a empresa consome o caixa', 'Taxa de juros do banco', 'Índice de demissões']
  ],
  bombeiro: [
    ['Qual o número de emergência dos bombeiros no Brasil?', '193', '190', '192'],
    ['Qual extintor é indicado para equipamento elétrico energizado?', 'CO₂', 'Água', 'Espuma'],
    ['Quais são os três elementos do triângulo do fogo?', 'Combustível, comburente e calor', 'Água, ar e terra', 'Gás, fumaça e cinza'],
    ['Como se deslocar num ambiente com muita fumaça?', 'Abaixado, perto do chão', 'Em pé, correndo', 'De costas'],
    ['O que fazer se a roupa pegar fogo?', 'Parar, deitar e rolar', 'Correr até achar ajuda', 'Abanar os braços'],
    ['O que significa a sigla EPI?', 'Equipamento de Proteção Individual', 'Equipe de Primeiros Incêndios', 'Extintor de Pressão Interna'],
    ['Qual a função do hidrante?', 'Fornecer água para o combate ao fogo', 'Medir a temperatura', 'Soar o alarme'],
    ['Fogo em óleo de cozinha: o que NÃO fazer?', 'Jogar água', 'Abafar com uma tampa', 'Desligar o fogo']
  ],
  policial: [
    ['Qual o número da Polícia Militar no Brasil?', '190', '192', '193'],
    ['Qual a principal função da Polícia Militar?', 'Policiamento ostensivo e preservação da ordem', 'Julgar processos', 'Emitir documentos'],
    ['Quem preside o inquérito policial?', 'Delegado de polícia', 'Juiz', 'Promotor'],
    ['O que é flagrante delito?', 'Crime que está acontecendo ou acabou de ocorrer', 'Crime já prescrito', 'Crime investigado há anos'],
    ['Qual direito o preso tem ao ser detido?', 'Permanecer calado', 'Ficar incomunicável por tempo indeterminado', 'Ser julgado sem advogado'],
    ['Como deve ser uma abordagem correta?', 'Identificar-se, dar comando claro e manter a segurança', 'Atirar primeiro', 'Fugir do local'],
    ['O que é o B.O.?', 'Boletim de Ocorrência', 'Busca Obrigatória', 'Bloqueio Operacional'],
    ['O que significa uso progressivo da força?', 'Usar só a força necessária, aumentando conforme a ameaça', 'Usar força máxima sempre', 'Nunca usar força']
  ],
  paramedico: [
    ['Qual o número do SAMU?', '192', '190', '193'],
    ['Qual a proporção de compressões e ventilações na RCP de adulto?', '30 para 2', '15 para 1', '5 para 5'],
    ['Qual o ritmo de compressões na RCP?', '100 a 120 por minuto', '40 a 60 por minuto', '200 por minuto'],
    ['O que significa a sigla DEA?', 'Desfibrilador Externo Automático', 'Dispositivo de Emergência Agudo', 'Diagnóstico de Emergência Adulta'],
    ['Qual é um sinal clássico de AVC?', 'Boca torta e fraqueza num lado do corpo', 'Tosse seca', 'Dor no joelho'],
    ['Com suspeita de lesão na coluna, o que fazer?', 'Imobilizar e evitar mover a vítima', 'Sentar a vítima', 'Dar água'],
    ['Hemorragia externa grave: primeira conduta?', 'Compressão direta no ferimento', 'Lavar com álcool', 'Deixar sangrar'],
    ['A Escala de Glasgow avalia o quê?', 'Nível de consciência', 'Pressão arterial', 'Glicemia']
  ]
};

function montar(emp) {
  const B = BANCO[emp.id] || [];
  return mix(B).slice(0, TOTAL).map(([p, c, ...e]) => { const alts = mix([c, ...e]); return { p, alts, certa: alts.indexOf(c) }; });
}

async function enviar(sock, from, msg, texto, mentions, dados, ms) {
  const env = await sock.sendMessage(from, { text: texto, mentions }, { quoted: msg });
  estados.set(env.key.id, { ...dados, exp: Date.now() + ms });
  for (const [k, v] of estados) if (v.exp < Date.now() - MIN) estados.delete(k);
}

async function perguntar(sock, from, msg, sender, S, aviso) {
  const q = S.perguntas[S.i], emp = S.emp;
  const bar = S.hist.join('') + '⬜'.repeat(TOTAL - S.hist.length);
  const l = [emp.emoji + ' *' + emp.nome + '* • Pergunta *' + (S.i + 1) + '/' + TOTAL + '*', bar, '✅ ' + S.acertos + ' • ❌ ' + S.erros + ' (' + (TOTAL - needDe(emp) + 1) + ' erro(s) reprova)', ''];
  if (aviso) l.push(aviso, '');
  l.push('❓ ' + q.p, '', ...INTRO, ...q.alts.map((a, i) => NUM[i] + ' ' + a), '', '⏳ _Você tem 3 minutos._');
  await enviar(sock, from, msg, box('📝 𝐏𝐑𝐎𝐕𝐀', l), [sender], S, 3 * MIN);
}

export async function abrirLista(sock, from, msg, sender, u, SD, pagina) {
  const vagas = SD.empregos.filter(e => e.notaMinima > 0).sort((a, b) => a.nivel - b.nivel || a.salarioMin - b.salarioMin);
  const paginas = Math.ceil(vagas.length / 3);
  const pg = Math.min(Math.max(1, pagina || 1), paginas);
  const lote = vagas.slice((pg - 1) * 3, pg * 3);
  const ops = lote.flatMap((e, i) => [NUM[i] + ' ' + e.emoji + ' *' + e.nome + '*', '    ' + NIVEL[e.nivel] + ' • 🧠 exige ' + intMin(e) + ' • 📝 ' + needDe(e) + '/7 • 💵 ' + R(e.salarioMin) + '-' + R(e.salarioMax)]);
  const tem = u.intelecto || 0;
  const l = ['🧠 Seu intelecto: *' + tem + '/100*', barra(tem), '📄 Página *' + pg + '/' + paginas + '*', '', ...INTRO, ...ops, '', '💡 *!fazerprova ' + (pg % paginas + 1) + '* → outras vagas', '🗑️ Sem prova: *!fazerprova gari* ou *reciclador*', '', '⏳ _Você tem 5 minutos._'];
  await enviar(sock, from, msg, box('📝 𝐏𝐑𝐎𝐕𝐀𝐒 𝐃𝐄 𝐄𝐌𝐏𝐑𝐄𝐆𝐎', l), [], { tipo: 'lista', dono: key(sender), ids: lote.map(e => e.id) }, 5 * MIN);
}

export async function escolher(sock, from, msg, sender, u, emp, salvarShizuki) {
  const fala = x => falar(sock, from, msg, x, [sender]);
  const pm = globalThis.__presoMin ? globalThis.__presoMin(u) : 0;
  if (pm) return fala('⛓️ Você está preso! Faltam *' + pm + ' min*.\n💡 !fianca | !fugir');
  if (u.emprego === emp.id) return fala('💼 Você já é *' + emp.nome + '*.');
  const at = ativos.get(key(sender));
  if (at && Date.now() - at < 10 * MIN) return fala('⚠️ Você já tem uma prova rolando! Responda a última pergunta.');
  const espera = Math.ceil(((u.ultimaProva || 0) + 5 * MIN - Date.now()) / MIN);
  if (espera > 0) return fala('⏰ A banca só te recebe de novo em *' + espera + ' min*.');
  const need = intMin(emp), tem = u.intelecto || 0;
  if (tem < need) return fala(box('🧠 𝐈𝐍𝐓𝐄𝐋𝐄𝐂𝐓𝐎 𝐈𝐍𝐒𝐔𝐅𝐈𝐂𝐈𝐄𝐍𝐓𝐄', [emp.emoji + ' *' + emp.nome + '* exige *' + need + '*', '🧠 Você tem *' + tem + '*', barra(tem), '', '💡 Cada *!trabalhar* soma +1.', 'Pegue uma vaga mais simples e evolua.']));
  if (emp.id === 'policial') {
    if (u.gangue) return fala('🚓 A corporação não aceita quem é de facção. Use *!sairgangue*.');
    if (procuradoAtual(u) >= 20) return fala('🚓 A corporação recusou: você tem ficha na polícia (*' + procuradoAtual(u) + '%*).');
  }
  if (!emp.notaMinima) {
    u.emprego = emp.id; u.cargoDesde = Date.now(); salvarShizuki(sender, u);
    return fala(box('🎉 𝐂𝐎𝐍𝐓𝐑𝐀𝐓𝐀𝐃𝐎', [emp.emoji + ' Você agora é *' + emp.nome + '*!', '💵 Salário: ' + R(emp.salarioMin) + ' - ' + R(emp.salarioMax), '', '💡 Use *!trabalhar* pra começar.']));
  }
  if (!(BANCO[emp.id] || []).length) return fala('⚠️ Essa vaga ainda não tem banco de perguntas.');
  const S = { tipo: 'q', dono: key(sender), emp, perguntas: montar(emp), i: 0, acertos: 0, erros: 0, hist: [] };
  ativos.set(S.dono, Date.now());
  await perguntar(sock, from, msg, sender, S, '🎯 Acerte no mínimo *' + needDe(emp) + ' de ' + TOTAL + '*. Boa sorte!');
}

export async function tratarProva(sock, msg, from, sender, text, stanzaId, { shizukiUser, salvarShizuki, acharEmprego }) {
  if (!stanzaId) return false;
  const e = estados.get(stanzaId);
  if (!e || key(sender) !== e.dono) return false;
  const t = String(text || '').trim();
  if (!/^[123]$/.test(t)) return false;
  const i = Number(t) - 1;
  const fala = (x, m = [sender]) => falar(sock, from, msg, x, m);
  try {
    const u = shizukiUser(sender);
    if (e.tipo === 'lista' && !e.ids[i]) { await fala('⚠️ Essa opção não existe nessa página.'); return true; }
    estados.delete(stanzaId);
    if (Date.now() > e.exp) {
      ativos.delete(e.dono);
      if (e.tipo === 'q') { u.ultimaProva = Date.now(); salvarShizuki(sender, u); }
      await fala('⌛ Demorou demais. O processo foi encerrado.');
      return true;
    }
    if (e.tipo === 'lista') {
      const emp = acharEmprego(e.ids[i]);
      if (!emp) { await fala('⚠️ Vaga não encontrada.'); return true; }
      await escolher(sock, from, msg, sender, u, emp, salvarShizuki);
      return true;
    }
    const q = e.perguntas[e.i], ok = i === q.certa;
    e.hist = [...e.hist, ok ? '🟩' : '🟥'];
    if (ok) e.acertos++; else e.erros++;
    const aviso = ok ? '✅ *Acertou!*' : '❌ *Errou!* Era: ' + q.alts[q.certa];
    e.i++;
    if (e.erros < TOTAL - needDe(e.emp) + 1 && e.i < TOTAL) { await perguntar(sock, from, msg, sender, e, aviso); return true; }
    ativos.delete(e.dono);
    const emp = e.emp, bar = e.hist.join('') + '⬜'.repeat(TOTAL - e.hist.length);
    if (e.acertos >= needDe(e.emp)) {
      u.emprego = emp.id; u.cargoDesde = Date.now(); u.ultimaProva = 0; salvarShizuki(sender, u);
      await fala(box('🎉 𝐀𝐏𝐑𝐎𝐕𝐀𝐃𝐎!', [aviso, bar, '', emp.emoji + ' Cargo: *' + emp.nome + '*', '✅ Acertos: *' + e.acertos + '/' + TOTAL + '*', '💵 Salário: ' + R(emp.salarioMin) + ' - ' + R(emp.salarioMax), '', '💡 Use *!trabalhar* pra começar.']));
    } else {
      u.ultimaProva = Date.now(); salvarShizuki(sender, u);
      await fala(box('😢 𝐑𝐄𝐏𝐑𝐎𝐕𝐀𝐃𝐎', [aviso, bar, '', emp.emoji + ' Cargo: *' + emp.nome + '*', '❌ Acertos: *' + e.acertos + '/' + TOTAL + '* (mínimo ' + needDe(emp) + ')', '', '⏰ Tente de novo em *5 min*.', '💡 Trabalhe pra evoluir o intelecto.']));
    }
  } catch (err) {
    console.log('[prova]', err.stack);
    await fala('⚠️ Erro na prova: ' + err.message);
  }
  return true;
}
