import fs from 'fs';
const f = 'sistemas/prova.js';
let s = fs.readFileSync(f, 'utf8');
if (s.includes('const BANCO = { atendente')) { console.log('JA APLICADO'); process.exit(0); }
const i1 = s.indexOf('// [pergunta, certa, errada1, errada2]');
const i2 = s.indexOf('async function enviar(');
if (i1 < 0 || i2 < 0 || i2 < i1) { console.log('ANCORA NAO ACHADA'); process.exit(1); }
const novo = `// [pergunta, certa, errada1, errada2]  (uma lista por vaga)
const BANCO = { atendente: [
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

`;
s = s.slice(0, i1) + novo + s.slice(i2);
fs.writeFileSync(f, s);
console.log('PATCH OK');
