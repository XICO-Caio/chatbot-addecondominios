const twilio = require('twilio');
const LanguageDetector = require('../utils/LanguageDetector');
const Templates = require('../templates/MessageTemplates');

/**
 * BotController
 * 
 * Responsabilidade: Orquestrar o fluxo principal do bot
 * SOLID: Single Responsibility - Coordena componentes mas não implementa lógica
 */
class BotController {
  constructor(dependencies) {
    const {
      sessionManager,
      profileManager,
      questionHandler,
      keywordDetector,
      responseGenerator,
      jiraService,
      twilioClient,
      attendantNumber,
      handoffTemplateSid,
      twilioWhatsappNumber
    } = dependencies;

    this.sessionManager = sessionManager;
    this.profileManager = profileManager;
    this.questionHandler = questionHandler;
    this.keywordDetector = keywordDetector;
    this.responseGenerator = responseGenerator;
    this.jiraService = jiraService;
    this.twilioClient = twilioClient;
    this.attendantNumber = attendantNumber;
    this.handoffTemplateSid = handoffTemplateSid;
    this.twilioWhatsappNumber = twilioWhatsappNumber;
    this.languageDetector = new LanguageDetector();
    this.templates = Templates;
  }

  /**
   * Processa mensagem recebida
   * @param {string} from - Número do remetente
   * @param {string} message - Mensagem recebida
   * @returns {Promise<string>} - Resposta a ser enviada
   */
  async processMessage(from, message) {
    // Sanitiza a mensagem para remover caracteres problemáticos
    const sanitized = this.languageDetector.sanitizeMessage(message);
    let incomingMsg = sanitized.trim();
    
    // Se a mensagem contém apenas números e espaços, remove todos os espaços
    // Exemplo: "1 1" vira "11", mas "opcao 1" permanece "opcao 1"
    if (/^[\d\s]+$/.test(incomingMsg)) {
      incomingMsg = incomingMsg.replace(/\s+/g, '');
    }
    
    // Verifica se é mensagem do atendente
    if (from === this.attendantNumber) {
      return null; // Ignora mensagens do atendente
    }

    // Valida idioma da mensagem (detecta árabe, chinês, etc)
    const languageValidation = this.languageDetector.validateMessage(incomingMsg);
    if (!languageValidation.valid) {
      console.log(`🌍 Idioma não suportado detectado de ${from}: ${languageValidation.detectedScript}`);
      return languageValidation.message;
    }

    // Verifica se está em atendimento humano
    const attendant = this.sessionManager.getAttendantForClient(from);
    if (attendant) {
      return this.handleHumanAttendance(from, incomingMsg, attendant);
    }

    // Verifica se a sessão expirou por inatividade
    if (this.sessionManager.isSessionExpired(from)) {
      this.sessionManager.deleteSession(from);
      const timeoutMessage = this.templates.SYSTEM.sessionTimeout();
      
      console.log(`⏰ Sessão expirada por inatividade: ${from}`);
      return timeoutMessage;
    }

    // Processa mensagem normal
    const session = this.sessionManager.getSession(from);
    return await this.handleNormalFlow(from, incomingMsg, session);
  }

  /**
   * Lida com cliente em atendimento humano
   * @param {string} from
   * @param {string} message
   * @param {string} attendant
   * @returns {string|null}
   */
  handleHumanAttendance(from, message, attendant) {
    // Se digitar SAIR, encerra o atendimento e limpa sessão
    if (/^(sair|encerrar|finalizar|tchau|bye)$/i.test(message)) {
      this.sessionManager.removeHandoff(attendant);
      const session = this.sessionManager.getSession(from);
      const nome = session.clientName || 'você';
      this.sessionManager.deleteSession(from);
      console.log(`👋 Sessão encerrada para ${from}`);
      
      return `Até logo, ${nome}! 👋\n\nObrigado por usar o Fala, Xico!\n\nSua conversa foi encerrada e todos os dados foram limpos.\n\n━━━━━━━━━━━━━━━━━━━━\n\n💬 Para iniciar uma nova conversa, é só enviar uma mensagem!`;
    }
    
    // Se digitar MENU, volta ao bot
    if (/^menu$/i.test(message)) {
      this.sessionManager.removeHandoff(attendant);
      this.sessionManager.resetSession(from);
      
      const session = this.sessionManager.getSession(from);
      const nome = session.clientName || 'você';
      // Atualiza estado para ir direto à seleção de perfil se já tem nome
      this.sessionManager.updateSession(from, { 
        menu: 'main',
        firstInteraction: false,
        lastQuestion: 'Selecione seu perfil: 1. 👤 Cliente, 2. 🚴 Entregador, 3. 🏪 Lojista'
      });
      return this.responseGenerator.getWelcomeMessage(nome);
    }
    
    // Silencia o bot durante atendimento humano
    return null;
  }

  /**
   * Fluxo normal do bot
   * @param {string} from
   * @param {string} message
   * @param {Object} session
   * @returns {Promise<string>}
   */
  async handleNormalFlow(from, message, session) {
    // Comando TESTE IA - verifica disponibilidade da IA
    if (/^xico-dev-teste-ia$/i.test(message)) {
      return await this.handleIATest();
    }

    // Comando TESTE JIRA - verifica configuração do Jira
    if (/^xico-dev-teste-jira$/i.test(message)) {
      return await this.handleJiraTest();
    }

    // Comando SAIR - encerra sessão e limpa dados
    if (/^(sair|encerrar|finalizar|tchau|bye)$/i.test(message)) {
      const nome = session.clientName || 'você';
      this.sessionManager.deleteSession(from);
      console.log(`👋 Sessão encerrada para ${from}`);
      
      return `Até logo, ${nome}! 👋\n\nObrigado por usar o ChatBot Xico Leva.\n\nSua conversa foi encerrada e todos os dados foram limpos.\n\n━━━━━━━━━━━━━━━━━━━━\n\n💬 Para iniciar uma nova conversa, é só enviar uma mensagem!`;
    }

    // Comando MENU
    if (/^menu$/i.test(message) && session.clientName) {
      // Reseta a sessão mas mantém o nome
      this.sessionManager.resetSession(from, ['clientName']);
      const newSession = this.sessionManager.getSession(from);
      // Vai direto para seleção de perfil se já tem nome
      newSession.menu = 'main';
      this.sessionManager.updateSession(from, { menu: 'main' });
      return this.responseGenerator.getWelcomeMessage(newSession.clientName);
    }

    // Detecta intenção de mais perguntas - MAS NÃO intercepta se estiver em menus específicos
    const menusQueEsperamInput = [
      'awaiting_ai_question',
      'awaiting_question', 
      'aguardando_descricao',
      'reformulating_question',
      'feedback',
      'feedback_ia',
      'offering_transfer',
      'questions'
    ];
    
    if (this.keywordDetector.hasMoreQuestionsIntent(message) && 
        session.clientName && 
        session.profile &&
        !menusQueEsperamInput.includes(session.menu)) {
      return this.handleMoreQuestionsIntent(session);
    }

    // Detecta categoria na pergunta - MAS NÃO intercepta se estiver em menus específicos
    if (this.keywordDetector.isFreestyleQuestion(message) &&
        session.clientName &&
        session.profile &&
        session.menu !== 'welcome' &&
        !menusQueEsperamInput.includes(session.menu)) {
      return await this.handleCategoryDetection(from, message, session);
    }

    // Roteamento por menu
    return await this.routeByMenu(from, message, session);
  }

  /**
   * Lida com intenção de fazer mais perguntas
   * @param {Object} session
   * @returns {string}
   */
  handleMoreQuestionsIntent(session) {
    this.sessionManager.updateSession(session.userId, { menu: 'categories' });
    const categories = this.profileManager.getCategories(session.profile);
    return this.responseGenerator.formatCategoriesMenu(session.profile, categories);
  }

  /**
   * Detecta categoria automaticamente
   * @param {string} from
   * @param {string} message
   * @param {Object} session
   * @returns {Promise<string>}
   */
  async handleCategoryDetection(from, message, session) {
    const categoryId = this.questionHandler.detectQuestionCategory(message, session.profile);
    
    if (categoryId) {
      this.sessionManager.updateSession(from, { category: categoryId });
      // Continua processando como pergunta livre
    }

    return '⚠️ Desculpe, não consegui processar sua pergunta.\n\nPara usar a IA, selecione a opção x no menu de categorias.\n\nDigite MENU para voltar ao início.';
  }

  /**
   * Roteia baseado no menu atual
   * @param {string} from
   * @param {string} message
   * @param {Object} session
   * @returns {Promise<string>}
   */
  async routeByMenu(from, message, session) {
    switch (session.menu) {
      case 'welcome':
        return this.handleWelcome(from, message, session);
      
      case 'main':
        return this.handleMainMenu(from, message, session);
      
      case 'categories':
        return await this.handleCategories(from, message, session);
      
      case 'questions':
        return await this.handleQuestions(from, message, session);
      
      case 'feedback':
        return this.handleFeedback(from, message, session);
      
      case 'feedback_ia':
        return await this.handleFeedbackIA(from, message, session);
      
      case 'awaiting_question':
        return await this.handleAwaitingQuestion(from, message, session);
      
      case 'awaiting_ai_question':
        return await this.handleAwaitingAIQuestion(from, message, session);
      
      case 'aguardando_descricao':
        return await this.handleAwaitingDescription(from, message, session);
      
      case 'offering_transfer':
        return await this.handleOfferingTransfer(from, message, session);
      
      case 'reformulating_question':
        return await this.handleReformulatingQuestion(from, message, session);
      
      default:
        return this.responseGenerator.formatInvalidOptionMessage();
    }
  }

  /**
   * Menu de boas-vindas
   */
  handleWelcome(from, message, session) {
    // Se é a primeira interação, mostra mensagem pedindo nome
    if (session.firstInteraction) {
      const welcomeMsg = this.responseGenerator.getWelcomeMessage();
      this.sessionManager.updateSession(from, {
        firstInteraction: false,
        lastQuestion: 'Qual é o seu nome?'
      });
      return welcomeMsg;
    }
    
    // Se já mostrou a mensagem, captura o nome e pede perfil
    const profileMsg = this.responseGenerator.getWelcomeMessage(message);
    this.sessionManager.updateSession(from, {
      clientName: message,
      menu: 'main',
      lastQuestion: 'Selecione seu perfil: 1. 👤 Cliente, 2. 🚴 Entregador, 3. 🏪 Lojista'
    });
    return profileMsg;
  }

  /**
   * Menu principal (seleção de perfil)
   */
  handleMainMenu(from, message, session) {
    const profileMap = {
      '1': 'cliente',
      '2': 'entregador',
      '3': 'lojista'
    };

    // Aceita número ou nome do perfil
    let profileId = profileMap[message];
    
    // Se não for número, tenta detectar pelo nome
    if (!profileId) {
      const msgLower = message.toLowerCase().trim();
      if (msgLower.includes('cliente')) profileId = 'cliente';
      else if (msgLower.includes('entregador')) profileId = 'entregador';
      else if (msgLower.includes('lojista')) profileId = 'lojista';
    }
    
    if (profileId) {
      const categories = this.profileManager.getCategories(profileId);
      const categoriesMsg = this.responseGenerator.formatCategoriesMenu(profileId, categories);
      this.sessionManager.updateSession(from, {
        profile: profileId,
        menu: 'categories',
        lastQuestion: 'Escolha uma categoria ou digite x para perguntar ao Xico'
      });
      
      return categoriesMsg;
    }

    if (this.keywordDetector.isFreestyleQuestion(message)) {
      const msg = `${session.clientName}, qual é seu perfil para responder melhor sua pergunta?\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
      this.sessionManager.updateSession(from, { lastQuestion: 'Selecione seu perfil: 1. 👤 Cliente, 2. 🚴 Entregador, 3. 🏪 Lojista' });
      return msg;
    }

    const msg = `${session.clientName}, por favor escolha um perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
    this.sessionManager.updateSession(from, { lastQuestion: 'Selecione seu perfil: 1. 👤 Cliente, 2. 🚴 Entregador, 3. 🏪 Lojista' });
    return msg;
  }

  /**
   * Menu de categorias
   */
  async handleCategories(from, message, session) {
    let num = parseInt(message);

    // Se não for número, tenta detectar pela categoria ou opção especial
    if (isNaN(num)) {
      const msgLower = message.toLowerCase().trim();
      
      // Tenta detectar categoria por nome
      const categoryId = this.keywordDetector.detectCategory(message, session.profile);
      if (categoryId) {
        num = categoryId;
      }
    }

    // Opção x: Pergunte ao Xico
    if (message.toLowerCase() === 'x') {
      const msg = this.templates.AI.activated();
      this.sessionManager.updateSession(from, { 
        menu: 'awaiting_ai_question',
        aiMode: true,
        lastQuestion: 'Faça sua pergunta (Modo IA ativo)'
      });
      return msg;
    }

    // Seleção de categoria por número
    if (num >= 1 && num <= 4) {
      const categories = this.profileManager.getFormattedCategories(session.profile);
      const category = categories[num - 1];
      this.sessionManager.updateSession(from, {
        menu: 'questions',
        category: num,
        lastQuestion: `Escolha uma pergunta da categoria ${category.nome} ou digite x para pergunta livre com IA`
      });
      
      return this.responseGenerator.formatQuestionsMenu(category);
    }

    return '🤔 Não entendi. Você pode:\n\n✅ Digitar um número de 1 a 4\n✅ Digitar o nome da categoria\n✅ Digitar x ou "pergunta livre"\n✅ MENU para reiniciar';
  }

  /**
   * Menu de perguntas
   */
  async handleQuestions(from, message, session) {
    // Voltar para categorias
    if (message === '0') {
      this.sessionManager.updateSession(from, {
        menu: 'categories',
        category: null
      });
      
      const categories = this.profileManager.getCategories(session.profile);
      return this.responseGenerator.formatCategoriesMenu(session.profile, categories);
    }

    const msgLower = message.toLowerCase().trim();
    
    // Opção especial: Pergunte ao Xico
    if (msgLower.includes('pergunta') || msgLower.includes('livre') || msgLower.includes('outra') || message.toLowerCase() === 'x') {
      this.sessionManager.updateSession(from, { 
        menu: 'awaiting_ai_question',
        aiMode: true 
      });
      return this.templates.AI.activated();
    }
    
    // Tenta detectar pergunta pelo texto ou número
    let questionNumber = null;
    const num = parseInt(message);
    
    if (!isNaN(num) && num > 0) {
      questionNumber = num;
    } else {
      // Tenta encontrar pergunta por palavras-chave
      questionNumber = this.findQuestionByKeywords(message, session.profile, session.category);
    }

    // Se encontrou uma pergunta
    if (questionNumber) {
      const faqItem = this.questionHandler.getQuestionAnswer(
        session.profile,
        session.category,
        questionNumber
      );

      if (faqItem) {
        this.sessionManager.updateSession(from, {
          menu: 'feedback',
          lastQuestion: faqItem.question,
          lastAnswer: faqItem.answer
        });

        return this.responseGenerator.formatAnswerWithFeedback(
          faqItem.question,
          faqItem.answer
        );
      }
    }

    return '🤔 Não entendi. Digite:\n\n✅ Um número de pergunta\n✅ Palavras-chave da pergunta\n✅ x para "Pergunta Livre com IA"\n✅ 0 para voltar às categorias\n✅ MENU para reiniciar';
  }

  /**
   * Menu de feedback
   */
  handleFeedback(from, message, session) {
    const msgLower = message.toLowerCase().trim();
    
    // Comando MENU - volta ao menu principal
    if (/^menu$/i.test(message)) {
      this.sessionManager.resetSession(from, ['clientName']);
      this.sessionManager.updateSession(from, { menu: 'main' });
      return this.responseGenerator.getWelcomeMessage(session.clientName);
    }
    
    // Opção 1: Sim, dúvida solucionada
    if (message === '1' || msgLower.includes('sim') || msgLower.includes('solucion') || msgLower.includes('obrigad')) {
      this.sessionManager.updateSession(from, { menu: 'questions' });
      return '✅ Que bom que conseguimos ajudar!\n\nDigite outro número para ver outra pergunta\nDigite x para perguntar ao Xico\nDigite 0 para voltar às categorias\nDigite MENU para o início';
    }

    // Opção 2: Falar com atendente
    if (message === '2' || msgLower.includes('atendente') || msgLower.includes('falar') || msgLower.includes('humano')) {
      const msg = this.templates.HUMAN_ATTENDANT.requestDescription();
      this.sessionManager.updateSession(from, { 
        menu: 'aguardando_descricao',
        lastQuestion: 'Descreva o motivo do seu contato'
      });
      return msg;
    }

    // Opção 0: Voltar às categorias
    if (message === '0' || msgLower.includes('voltar') || msgLower.includes('categorias')) {
      const categories = this.profileManager.getCategories(session.profile);
      this.sessionManager.updateSession(from, { menu: 'categories' });
      return this.responseGenerator.formatCategoriesMenu(session.profile, categories);
    }

    return 'Por favor, escolha:\n\n1. ✅ Sim, dúvida solucionada\n2. 📞 Falar com atendente\n0. 🔙 Voltar às categorias\n\n💡 Ou digite MENU para o início';
  }

  /**
   * Menu de feedback da IA
   */
  async handleFeedbackIA(from, message, session) {
    const msgLower = message.toLowerCase().trim();
    
    // Opção 1: Fazer outra pergunta com IA
    if (message === '1' || msgLower.includes('fazer outra') || msgLower.includes('outra pergunta')) {
      this.sessionManager.updateSession(from, { 
        menu: 'awaiting_ai_question',
        lastQuestion: null 
      });
      return this.templates.AI.nextQuestion();
    }

    // Opção 2: Dúvida resolvida
    if (message === '2' || msgLower.includes('resolvid') || msgLower.includes('solucion')) {
      this.sessionManager.updateSession(from, { 
        menu: 'awaiting_ai_question',
        lastQuestion: null 
      });
      return this.templates.AI.resolved();
    }

    // Opção 3: Falar com atendente
    if (message === '3' || msgLower.includes('atendente') || msgLower.includes('falar') || msgLower.includes('humano')) {
      const msg = this.templates.HUMAN_ATTENDANT.requestDescription();
      this.sessionManager.updateSession(from, { 
        menu: 'aguardando_descricao',
        aiMode: false,
        lastQuestion: 'Descreva o motivo do seu contato'
      });
      return msg;
    }

    // Opção 0: Voltar às categorias
    if (message === '0' || msgLower.includes('categor') || msgLower.includes('voltar')) {
      this.sessionManager.updateSession(from, { 
        menu: 'categories',
        aiMode: false,
        lastQuestion: null 
      });
      const categories = this.profileManager.getCategories(session.profile);
      return this.responseGenerator.formatCategoriesMenu(session.profile, categories);
    }

    // Comando MENU
    if (msgLower === 'menu') {
      this.sessionManager.updateSession(from, { 
        menu: 'main',
        aiMode: false,
        lastQuestion: null 
      });
      return this.responseGenerator.getWelcomeMessage(session.clientName);
    }

    // Follow-up - SOMENTE se a IA ainda estiver ativa
    if (session.aiMode && this.keywordDetector.isFollowUpQuestion(message) && session.lastQuestion) {
      const detailedResponse = await this.questionHandler.handleFollowUpQuestion(
        session.lastQuestion,
        message,
        from,
        session.profile
      );

      if (detailedResponse) {
        // Mantém no feedback_ia mas não desativa aiMode ainda
        return `📚 Explicação mais detalhada:\n\n${detailedResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nO que deseja fazer?\n\n1. 🔄 Fazer outra pergunta com IA\n2. ✅ Dúvida resolvida\n3. 📞 Falar com atendente\n0. 🔙 Voltar às categorias`;
      }

      this.sessionManager.updateSession(from, {
        menu: 'offering_transfer',
        pendingQuestion: message,
        aiMode: false
      });

      return `Entendi que você quer mais detalhes sobre: "${session.lastQuestion}"\n\nParece ser um assunto que nosso atendente pode explicar melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n0. 🔙 Voltar às categorias`;
    }

    return 'Por favor, escolha uma opção:\n\n1. 🔄 Fazer outra pergunta com IA\n2. ✅ Dúvida resolvida\n3. 📞 Falar com atendente\n0. 🔙 Voltar às categorias\n\n💡 Escolha uma opção (1, 2, 3 ou 0)';
  }

  /**
   * Aguardando próxima pergunta
   */
  async handleAwaitingQuestion(from, message, session) {
    let num = parseInt(message);
    const msgLower = message.toLowerCase().trim();

    // Se não for número, tenta detectar pela categoria ou nome
    if (isNaN(num)) {
      const categoryId = this.keywordDetector.detectCategory(message, session.profile);
      if (categoryId) {
        num = categoryId;
      }
    }

    // Seleção de categoria por número (1-4)
    if (num >= 1 && num <= 4) {
      this.sessionManager.updateSession(from, {
        menu: 'questions',
        category: num
      });

      const categories = this.profileManager.getFormattedCategories(session.profile);
      const category = categories[num - 1];
      
      return this.responseGenerator.formatQuestionsMenu(category);
    }

    // Pergunta livre SEM IA (usuário não selecionou opção x)
    if (this.keywordDetector.isFreestyleQuestion(message)) {
      return '⚠️ Para usar a IA, você precisa selecionar a opção x no menu de categorias.\n\nDigite MENU para voltar ao início.';
    }

    return '❌ Desculpe, não consegui identificar sua escolha.\n\nPor favor:\n\n✅ Digite um número de 1 a 4 para escolher uma categoria\n✅ Digite o nome da categoria\n✅ Faça uma pergunta livre';
  }

  /**
   * Aguardando pergunta para a IA (opção x selecionada)
   */
  async handleAwaitingAIQuestion(from, message, session) {
    const userQuestion = message.trim();
    
    // Comando 0: Voltar às categorias
    if (userQuestion === '0') {
      this.sessionManager.updateSession(from, {
        menu: 'categories',
        aiMode: false
      });
      const categories = this.profileManager.getCategories(session.profile);
      return this.responseGenerator.formatCategoriesMenu(session.profile, categories);
    }
    
    // Comando MENU: Voltar ao menu principal
    if (userQuestion.toLowerCase() === 'menu') {
      this.sessionManager.updateSession(from, {
        menu: 'main',
        aiMode: false
      });
      return this.responseGenerator.getWelcomeMessage(session.clientName);
    }

    // Primeiro tenta resposta pré-definida
    const deliveryResponse = this.questionHandler.handleDeliveryQuestion(userQuestion, session.profile);
    
    if (deliveryResponse) {
      this.sessionManager.updateSession(from, { 
        menu: 'feedback_ia',
        lastQuestion: userQuestion
      });
      return `${deliveryResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nO que deseja fazer?\n\n1. 🔄 Fazer outra pergunta com IA\n2. ✅ Dúvida resolvida\n3. 📞 Falar com atendente\n0. 🔙 Voltar às categorias`;
    }

    // Usa IA para responder - COM TRATAMENTO DE ERRO
    let aiResponse;
    try {
      aiResponse = await this.questionHandler.handleFreestyleQuestion(
        userQuestion,
        from,
        session.profile
      );
    } catch (aiError) {
      console.error('❌ Erro ao processar pergunta com IA:', aiError);
      aiResponse = null;
    }

    if (aiResponse) {
      this.sessionManager.updateSession(from, { 
        menu: 'feedback_ia',
        lastQuestion: userQuestion
      });
      return this.responseGenerator.formatAIResponse(aiResponse);
    }

    // Se IA falhou, oferece atendente
    this.sessionManager.updateSession(from, {
      menu: 'offering_transfer',
      pendingQuestion: userQuestion,
      aiMode: false
    });

    return `Entendi que você perguntou: "${userQuestion}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n0. 🔙 Voltar às categorias`;
  }

  /**
   * Aguardando descrição para criar ticket
   */
  async handleAwaitingDescription(from, message, session) {
    const descricaoCliente = message.trim();

    // Monta nomes legíveis
    const perfilNomes = {
      'cliente': '👤 Cliente',
      'entregador': '🚴 Entregador',
      'lojista': '🏪 Lojista'
    };

    const categoriaNomes = {
      'cliente': ['📦 Pedido', '💳 Pagamento', '🧾 Conta / App', '⭐ Avaliação e suporte'],
      'entregador': ['🚚 Entrega', '💰 Ganhos e pagamentos', '📲 App do entregador', '⚠️ Segurança'],
      'lojista': ['🧾 Pedidos', '🛵 Entregadores', '💰 Financeiro', '📲 App / Sistema']
    };

    const profileName = perfilNomes[session.profile] || session.profile;
    const categoryName = session.category && categoriaNomes[session.profile] 
      ? categoriaNomes[session.profile][session.category - 1] 
      : 'N/A';

    // Extrai número do cliente
    const clientNumber = from.replace('whatsapp:', '');

    // Cria ticket no Jira com tratamento de erro robusto
    let ticketResult;
    try {
      console.log(`🎫 Criando ticket no Jira para ${clientNumber}...`);
      ticketResult = await this.jiraService.createTicket({
        clientNumber: clientNumber,
        clientName: session.clientName || 'Cliente',
        profile: profileName,
        category: categoryName,
        question: session.lastQuestion || session.pendingQuestion || 'N/A',
        description: descricaoCliente
      });
    } catch (jiraError) {
      console.error('❌ Exceção ao criar ticket no Jira:', jiraError);
      ticketResult = {
        success: false,
        error: jiraError.message || 'Erro desconhecido ao criar ticket'
      };
    }

    if (ticketResult.success) {
      // Monta informação completa para o template
      const ticketInfo = `${profileName} | ${categoryName} | ${session.lastQuestion || session.pendingQuestion || 'N/A'} | ${descricaoCliente} | Ticket Jira: ${ticketResult.ticketKey}`;
      
      // Cria link do WhatsApp com mensagem pré-preenchida
      const mensagemAtendente = `Olá, ${session.clientName || 'Cliente'}!\n\nDarei continuidade ao seu atendimento referente ao protocolo ${ticketResult.ticketKey}.\n\nObrigado por aguardar.`;
      const whatsappLinkAtendente = `https://wa.me/${clientNumber.replace(/\D/g, '')}?text=${encodeURIComponent(mensagemAtendente)}`;

      // Registra handoff
      this.sessionManager.registerHandoff(this.attendantNumber, from);
      console.log(`Handoff registrado: atendente -> ${from}`);

      // Envia template de handoff para o atendente usando API Twilio
      try {
        await this.twilioClient.messages.create({
          from: this.twilioWhatsappNumber,
          to: this.attendantNumber,
          contentSid: this.handoffTemplateSid,
          contentVariables: JSON.stringify({
            "1": whatsappLinkAtendente,
            "2": ticketInfo
          })
        });
        console.log('✅ Template de handoff enviado ao atendente');
      } catch (err) {
        console.error('❌ Erro ao enviar template de handoff:', err.message);
        // Fallback: envia mensagem simples
        await this.notifyAttendant(from, session.clientName, ticketResult.ticketKey);
      }

      // Responde ao cliente
      return '✅ Seu pedido foi encaminhado para nossa equipe de atendimento!\n\n' +
             `📞 Você receberá uma mensagem do número:\n${this.attendantNumber.replace('whatsapp:', '')}\n\n` +
             '👉 Este é o número do nosso atendente que cuidará do seu caso.\n\n' +
             'Aguarde o contato em breve!\n\n' +
             '💬 Se preferir voltar ao menu automático, digite MENU';
    }

    // Se falhou em criar ticket
    console.error('❌ Falha na criação do ticket no Jira');
    console.error('   Erro:', ticketResult.error);
    
    const tempKey = `TEMP-${Date.now()}`;
    this.sessionManager.registerHandoff(this.attendantNumber, from);
    await this.notifyAttendant(from, session.clientName, tempKey, ticketResult.error);
    
    return `⚠️ Não foi possível criar o ticket no sistema, mas vou te transferir para o atendente.\n\nSeu protocolo temporário: ${tempKey}\n\n💬 Aguarde o contato do nosso atendente!`;
  }

  /**
   * Oferecendo transferência
   */
  async handleOfferingTransfer(from, message, session) {
    const msgLower = message.toLowerCase().trim();
    
    // Opção 1: Sim, falar com atendente
    if (message === '1' || msgLower.includes('sim') || msgLower.includes('atendente') || msgLower.includes('falar')) {
      this.sessionManager.updateSession(from, { menu: 'aguardando_descricao' });
      return `Ótimo! Estamos redirecionando para um de nossos atendentes.\n\nAntes de conectar com o atendente, me ajude descrevendo melhor sua pergunta:\n\n"${session.pendingQuestion}"\n\nPode adicionar mais detalhes?`;
    }

    // Opção 2: Reformular pergunta
    if (message === '2' || msgLower.includes('reformul') || msgLower.includes('tentar') || msgLower.includes('outra')) {
      this.sessionManager.updateSession(from, { menu: 'reformulating_question' });
      return '✅ Sem problemas!\n\nReformule sua pergunta e eu tento responder:';
    }

    // Opção 0: Voltar às categorias
    if (message === '0' || msgLower === 'menu' || msgLower.includes('categor') || msgLower.includes('voltar')) {
      this.sessionManager.updateSession(from, {
        menu: 'categories',
        category: null,
        lastQuestion: null,
        lastAnswer: null,
        pendingQuestion: null,
        aiMode: false
      });
      const categories = this.profileManager.getCategories(session.profile);
      return this.responseGenerator.formatCategoriesMenu(session.profile, categories);
    }

    return 'Por favor, escolha:\n\n1. \u2705 Sim, falar com atendente\n2. \ud83d\udd19 Reformular pergunta\n0. \ud83d\udd19 Voltar \u00e0s categorias';
  }

  /**
   * Reformulando pergunta
   */
  async handleReformulatingQuestion(from, message, session) {
    const reformulatedQuestion = message.trim();
    console.log(`📝 Pergunta reformulada: "${reformulatedQuestion}"`);
    
    // Limpar pergunta pendente anterior
    this.sessionManager.updateSession(from, { pendingQuestion: null });
    
    // 1️⃣ Tentar resposta pré-definida
    let responseText = this.questionHandler.handleDeliveryQuestion(reformulatedQuestion, session.profile);
    
    if (responseText) {
      console.log(`✅ Resposta pré-definida encontrada para pergunta reformulada`);
      this.sessionManager.updateSession(from, { 
        menu: 'feedback_ia',
        lastQuestion: reformulatedQuestion 
      });
      return `${responseText}\n\n━━━━━━━━━━━━━━━━━━━━\n\nO que deseja fazer?\n\n1. 🔄 Fazer outra pergunta com IA\n2. ✅ Dúvida resolvida\n3. 📞 Falar com atendente\n0. 🔙 Voltar às categorias`;
    }
    
    // 2️⃣ Tentar com IA
    const aiResponse = await this.questionHandler.handleFreestyleQuestion(
      reformulatedQuestion,
      from,
      session.profile
    );
    
    if (aiResponse) {
      console.log(`✅ IA conseguiu responder pergunta reformulada`);
      this.sessionManager.updateSession(from, { 
        menu: 'feedback_ia',
        lastQuestion: reformulatedQuestion 
      });
      return `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nO que deseja fazer?\n\n1. 🔄 Fazer outra pergunta com IA\n2. ✅ Dúvida resolvida\n3. 📞 Falar com atendente\n0. 🔙 Voltar às categorias`;
    }
    
    // 3️⃣ IA falhou novamente, oferecer atendente
    console.log(`❌ IA falhou novamente com pergunta reformulada`);
    this.sessionManager.updateSession(from, {
      pendingQuestion: reformulatedQuestion,
      menu: 'offering_transfer'
    });
    return `Entendi sua pergunta reformulada:\n\n"${reformulatedQuestion}"\n\nAinda parece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Tentar reformular novamente\n0. 🔙 Voltar às categorias`;
  }

  /**
   * Testa disponibilidade da IA
   * @returns {Promise<string>}
   */
  async handleIATest() {
    console.log('🔍 Testando disponibilidade da IA...');
    
    const aiService = this.questionHandler.aiService;
    
    if (!aiService) {
      return '❌ ERRO DE CONFIGURAÇÃO\n\nServiço de IA não encontrado no sistema.';
    }

    const testResult = await aiService.testConnection();
    
    let responseMessage = `━━━━━━━━━━━━━━━━━━━━\n🧪 TESTE DE IA\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    responseMessage += `${testResult.message}\n\n`;
    
    if (testResult.details.configured !== undefined) {
      responseMessage += `📋 Configurada: ${testResult.details.configured ? '✅' : '❌'}\n`;
    }
    
    if (testResult.available) {
      responseMessage += `🔌 Conectividade: ✅\n`;
      responseMessage += `📝 Teste de resposta: ✅\n`;
    } else {
      responseMessage += `🔌 Conectividade: ❌\n`;
    }
    
    responseMessage += `\n⏰ ${new Date().toLocaleString('pt-BR')}\n`;
    responseMessage += `━━━━━━━━━━━━━━━━━━━━`;
    
    console.log('✅ Teste de IA concluído:', testResult);
    
    return responseMessage;
  }

  /**
   * Testa configuração do Jira
   * @returns {Promise<string>}
   */
  async handleJiraTest() {
    console.log('🔍 Testando configuração do Jira...');
    
    let responseMessage = `━━━━━━━━━━━━━━━━━━━━\n🧪 TESTE DO JIRA\n━━━━━━━━━━━━━━━━━━━━\n\n`;
    
    // Verificar se o serviço existe
    if (!this.jiraService) {
      responseMessage += '❌ Serviço do Jira não encontrado\n';
      return responseMessage;
    }
    
    // Verificar credenciais
    const hasEmail = !!this.jiraService.jiraEmail;
    const hasToken = !!this.jiraService.jiraToken;
    const hasProjectKey = !!this.jiraService.projectKey;
    
    responseMessage += `📧 Email configurado: ${hasEmail ? '✅' : '❌'}\n`;
    responseMessage += `🔑 Token configurado: ${hasToken ? '✅' : '❌'}\n`;
    responseMessage += `📁 Project Key: ${hasProjectKey ? '✅ (' + this.jiraService.projectKey + ')' : '❌'}\n`;
    responseMessage += `🌐 URL: ${this.jiraService.jiraUrl}\n\n`;
    
    if (!hasEmail || !hasToken) {
      responseMessage += '⚠️ AÇÃO NECESSÁRIA:\n';
      responseMessage += 'Configure as variáveis no arquivo .env:\n';
      responseMessage += '- JIRA_EMAIL\n';
      responseMessage += '- JIRA_API_TOKEN\n\n';
    } else {
      responseMessage += '📝 Tentando criar ticket de teste...\n\n';
      
      // Tentar criar ticket de teste
      const testResult = await this.jiraService.createTicket({
        clientNumber: 'whatsapp:+5511999999999',
        clientName: 'Teste Sistema',
        profile: '🧪 Teste',
        category: '🔧 Diagnóstico',
        question: 'Teste de conexão do sistema',
        description: 'Este é um ticket de teste automático criado pelo comando xico-dev-teste-jira'
      });
      
      if (testResult.success) {
        responseMessage += '✅ CONEXÃO BEM-SUCEDIDA!\n';
        responseMessage += `🎫 Ticket criado: ${testResult.ticketKey}\n`;
        responseMessage += `🔗 URL: ${testResult.ticketUrl}\n`;
      } else {
        responseMessage += '❌ FALHA NA CONEXÃO\n\n';
        responseMessage += `Erro: ${testResult.error}\n`;
      }
    }
    
    responseMessage += `\n⏰ ${new Date().toLocaleString('pt-BR')}\n`;
    responseMessage += `━━━━━━━━━━━━━━━━━━━━`;
    
    console.log('✅ Teste do Jira concluído');
    
    return responseMessage;
  }

  /**
   * Encontra pergunta por palavras-chave
   * @param {string} message
   * @param {string} profileId
   * @param {number} categoryId
   * @returns {number|null}
   */
  findQuestionByKeywords(message, profileId, categoryId) {
    const msgLower = message.toLowerCase().trim();
    const categories = this.profileManager.getFormattedCategories(profileId);
    const category = categories[categoryId - 1];
    
    if (!category || !category.perguntas) return null;
    
    // Procura por correspondência nas perguntas
    for (let i = 0; i < category.perguntas.length; i++) {
      const question = category.perguntas[i];
      const questionLower = question.pergunta.toLowerCase();
      
      // Extrai palavras-chave principais da pergunta (palavras com 4+ caracteres)
      const keywords = questionLower.split(/\s+/).filter(word => word.length >= 4);
      
      // Verifica se a mensagem contém palavras-chave da pergunta
      for (const keyword of keywords) {
        if (msgLower.includes(keyword)) {
          return i + 1; // Retorna número da pergunta (1-based)
        }
      }
    }
    
    return null;
  }

  /**
   * Notifica atendente sobre novo ticket
   */
  async notifyAttendant(clientNumber, clientName, ticketKey, errorMessage = null) {
    try {
      let body = `🔔 NOVO ATENDIMENTO\n\n👤 Cliente: ${clientName}\n📱 Número: ${clientNumber}\n🎫 Protocolo: ${ticketKey}\n\n⏰ ${new Date().toLocaleString('pt-BR')}`;
      
      if (errorMessage) {
        body += `\n\n⚠️ ERRO: Ticket não criado no Jira\n${errorMessage.substring(0, 100)}`;
      }
      
      await this.twilioClient.messages.create({
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: this.attendantNumber,
        body: body
      });
      console.log('✅ Atendente notificado');
    } catch (error) {
      console.error('❌ Erro ao notificar atendente:', error.message);
    }
  }
}

module.exports = BotController;
