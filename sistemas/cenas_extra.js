const R2 = ['Deu tudo certo!', 'Resolvido com classe.', 'O chefe notou o capricho.'];
const R1 = ['Funcionou, mas dava pra melhor.', 'Passou raspando.', 'Resolveu o básico.'];
const R0 = ['Deu ruim...', 'Virou dor de cabeça.', 'O chefe não gostou nada.'];
const pk = a => a[Math.floor(Math.random() * a.length)];
const op = ([e, t, p]) => [e, t, p, pk(p === 2 ? R2 : p === 1 ? R1 : R0)];
const J = (t, cenas) => ({ t, e: cenas.map(([c, o]) => ({ c, o: o.map(op) })) });

export const JOBS2 = {
  reciclador: J('♻️ 𝐂𝐎𝐋𝐄𝐓𝐀', [
    ['📦 Um fardo de papelão molhado pesa o dobro.', [['📦', 'Separar e deixar secar antes de pesar', 2], ['⚖️', 'Pesar assim mesmo', 1], ['🗑️', 'Jogar tudo fora', 0]]],
    ['🍾 Vidro quebrado no meio dos recicláveis.', [['🧤', 'Usar luvas e uma caixa separada', 2], ['👀', 'Fingir que não viu', 1], ['✋', 'Tirar com a mão nua', 0]]],
    ['🚚 Um caminhão chega com carga fora do horário.', [['📋', 'Conferir e registrar a entrada', 2], ['🙄', 'Recusar a carga', 1], ['🚛', 'Descarregar sem registrar', 0]]],
    ['🥫 Latas misturadas com lixo orgânico.', [['🧲', 'Triar com ímã e peneira', 2], ['🤏', 'Catar uma por uma devagar', 1], ['🙈', 'Mandar tudo pro aterro', 0]]],
    ['🌇 Fim do dia: sobra de material na esteira.', [['🧹', 'Limpar e organizar os fardos', 2], ['🚪', 'Deixar pro próximo turno', 1], ['🏃', 'Ir embora sem avisar', 0]]]
  ]),
  gari: J('🧹 𝐑𝐎𝐓𝐀', [
    ['🌙 Madrugada: rua cheia de lixo depois do show.', [['🚛', 'Planejar o trajeto e dividir a equipe', 2], ['🧹', 'Varrer tudo sozinho', 1], ['😮‍💨', 'Reclamar e adiar', 0]]],
    ['🐕 Um cachorro de rua revira os sacos.', [['🍖', 'Afastar com calma e recolher', 2], ['🙂', 'Deixar pra lá', 1], ['📣', 'Gritar com o bicho', 0]]],
    ['🍾 Garrafa quebrada na calçada.', [['🧤', 'Recolher com a pá e avisar a equipe', 2], ['🚧', 'Sinalizar e voltar depois', 1], ['👟', 'Empurrar pro canto', 0]]],
    ['🏠 Morador reclama do barulho do caminhão.', [['🙏', 'Explicar com educação', 2], ['🤷', 'Seguir o trabalho', 1], ['😠', 'Discutir na calçada', 0]]],
    ['🌧️ Chuva forte no meio da rota.', [['☔', 'Abrigar o equipamento e esperar', 2], ['🌧️', 'Continuar encharcado', 1], ['🏃', 'Abandonar a rota', 0]]]
  ]),
  atendente: J('🛎️ 𝐁𝐀𝐋𝐂𝐀̃𝐎', [
    ['👥 Fila grande e um cliente tenta furar.', [['🙋', 'Pedir com educação que aguarde na fila', 2], ['🙈', 'Atender pra evitar briga', 1], ['😤', 'Brigar com ele', 0]]],
    ['💻 O sistema cai com o cliente na sua frente.', [['📝', 'Anotar tudo e prometer retorno', 2], ['⏳', 'Pedir pro cliente esperar', 1], ['🚪', 'Dizer que não pode fazer nada', 0]]],
    ['💸 Cliente pede um desconto que você não pode dar.', [['🤝', 'Explicar a política e oferecer alternativa', 2], ['🙅', 'Negar seco', 1], ['💰', 'Dar o desconto por conta própria', 0]]],
    ['☕ Colega pede pra cobrir o intervalo dele.', [['🗓️', 'Combinar com o gerente', 2], ['🤝', 'Cobrir sem avisar', 1], ['🙅', 'Recusar sem motivo', 0]]],
    ['😡 Cliente furioso grita por uma troca fora do prazo.', [['🧘', 'Manter a calma e chamar o gerente', 2], ['🔁', 'Trocar sem checar nada', 1], ['😤', 'Gritar de volta', 0]]]
  ]),
  motorista: J('🚗 𝐂𝐎𝐑𝐑𝐈𝐃𝐀', [
    ['🚦 Trânsito parado e passageiro com pressa.', [['🗺️', 'Buscar rota alternativa avisando', 2], ['😮‍💨', 'Esperar no trânsito', 1], ['🚗', 'Furar o sinal', 0]]],
    ['🛞 O pneu furou no meio do caminho.', [['🛞', 'Encostar em local seguro e trocar', 2], ['📞', 'Chamar o guincho', 1], ['🚧', 'Rodar assim mesmo', 0]]],
    ['🤢 Passageiro passa mal no banco de trás.', [['🚑', 'Parar, ajudar e ligar pro socorro', 2], ['🏃', 'Acelerar até o destino', 1], ['📻', 'Aumentar o rádio', 0]]],
    ['🌧️ Chuva forte e visibilidade ruim.', [['🐢', 'Reduzir a velocidade e ligar os faróis', 2], ['🅿️', 'Parar até melhorar', 1], ['😎', 'Manter a velocidade', 0]]],
    ['🎒 Esqueceram uma mochila no banco.', [['📲', 'Contatar o passageiro e devolver', 2], ['📥', 'Deixar na central', 1], ['🎒', 'Ficar com ela', 0]]]
  ]),
  cozinheiro: J('🍳 𝐂𝐎𝐙𝐈𝐍𝐇𝐀', [
    ['🔔 Pedido grande chega na hora do pico.', [['📋', 'Organizar por ordem e dividir tarefas', 2], ['🍳', 'Fazer tudo ao mesmo tempo', 1], ['🙈', 'Ignorar o pedido novo', 0]]],
    ['🔥 O óleo começa a pegar fogo.', [['🧯', 'Abafar com a tampa e desligar o gás', 2], ['📣', 'Gritar por ajuda e esperar', 1], ['💧', 'Jogar água', 0]]],
    ['🥩 Você nota um ingrediente vencido.', [['🗑️', 'Descartar e avisar o chefe', 2], ['🤏', 'Cheirar e decidir', 1], ['🙈', 'Usar mesmo assim', 0]]],
    ['🍽️ O cliente reclama da carne mal passada.', [['🔥', 'Pedir desculpa e refazer', 2], ['🍽️', 'Servir de novo igual', 1], ['😒', 'Dizer que está certa', 0]]],
    ['🧽 Fim do turno e a cozinha está bagunçada.', [['🧽', 'Limpar e organizar tudo', 2], ['🚪', 'Deixar pro próximo', 1], ['🏃', 'Ir embora', 0]]]
  ]),
  veterinario: J('🐾 𝐂𝐋𝐈́𝐍𝐈𝐂𝐀', [
    ['🐕 Um cachorro chega com vômito e apatia.', [['🩺', 'Examinar e pedir exames', 2], ['⏳', 'Mandar voltar amanhã', 1], ['💊', 'Dar remédio sem examinar', 0]]],
    ['🐈 Um gato arisco não deixa ninguém tocar.', [['🧣', 'Envolver numa toalha e acalmar', 2], ['🧤', 'Forçar com luvas grossas', 1], ['😖', 'Desistir da consulta', 0]]],
    ['💰 O tutor quer um tratamento caro e desnecessário.', [['🗣️', 'Explicar as opções com honestidade', 2], ['🤷', 'Deixar ele decidir sozinho', 1], ['💸', 'Vender o tratamento', 0]]],
    ['🚨 Emergência: cão atropelado chega sangrando.', [['🚨', 'Estabilizar e levar pra cirurgia', 2], ['📞', 'Ligar pro dono antes', 1], ['🕒', 'Esperar o outro veterinário', 0]]],
    ['💉 Filhote precisa de vacina e chora muito.', [['🍖', 'Distrair com petisco e aplicar', 2], ['💉', 'Aplicar rápido sem avisar', 1], ['🙅', 'Adiar a vacina', 0]]]
  ]),
  advogado: J('⚖️ 𝐅𝐎́𝐑𝐔𝐌', [
    ['📑 O cliente chega com um contrato cheio de brechas.', [['📑', 'Ler tudo e apontar os riscos', 2], ['🙄', 'Ler por cima', 1], ['✍️', 'Mandar assinar', 0]]],
    ['🗓️ A audiência é amanhã e falta uma prova.', [['🔎', 'Buscar a prova e pedir prazo se preciso', 2], ['🙏', 'Torcer pra dar certo', 1], ['🤥', 'Inventar um documento', 0]]],
    ['🏆 O cliente exige que você garanta a vitória.', [['⚖️', 'Explicar que ninguém garante resultado', 2], ['🤐', 'Ficar em silêncio', 1], ['😎', 'Prometer a vitória', 0]]],
    ['🔨 O juiz faz uma pergunta inesperada.', [['🧠', 'Responder com calma e base legal', 2], ['😰', 'Gaguejar e improvisar', 1], ['🙈', 'Dizer que não sabe', 0]]],
    ['🕶️ Um colega oferece um atalho ilegal.', [['🚫', 'Recusar e seguir a lei', 2], ['🤔', 'Pensar a respeito', 1], ['💰', 'Aceitar', 0]]]
  ]),
  programador: J('💻 𝐒𝐏𝐑𝐈𝐍𝐓', [
    ['🚨 Um bug em produção derruba o site.', [['🛠️', 'Reverter o deploy e investigar', 2], ['🔧', 'Corrigir direto em produção', 1], ['🙈', 'Esperar alguém notar', 0]]],
    ['⏰ Prazo apertado e código bagunçado.', [['🧹', 'Priorizar o essencial e documentar', 2], ['🍝', 'Empilhar gambiarra', 1], ['😴', 'Deixar pra amanhã', 0]]],
    ['📅 Reunião longa e sem pauta.', [['📋', 'Propor pauta e resumir em ata', 2], ['🤐', 'Ficar quieto', 1], ['📱', 'Ficar no celular', 0]]],
    ['🧾 O cliente pede uma função fora do escopo.', [['🤝', 'Negociar prazo e valor', 2], ['🙌', 'Aceitar de graça', 1], ['🚫', 'Recusar seco', 0]]],
    ['🔍 A revisão de código acha um erro seu.', [['🧠', 'Agradecer e corrigir', 2], ['🙈', 'Ignorar o comentário', 1], ['😤', 'Discutir', 0]]]
  ])
};
