const Templates = require('../templates/MessageTemplates');

/**
 * ResponseGenerator
 * 
 * Responsabilidade: Gerar respostas formatadas
 * SOLID: Single Responsibility - Apenas gera e formata respostas
 */
class ResponseGenerator {
  constructor(conversationFlow) {
    this.flow = conversationFlow;
    this.templates = Templates;
  }

  /**
   * Obtém resposta de delivery formatada
   * @param {string} profileId
   * @param {string} type - prazo/rastrear/motivo/rotas/receitas
   * @returns {string|null}
   */
  getDeliveryResponse(profileId, type) {
    const response = this.flow.deliveryResponses?.[profileId]?.[type];
    if (!response) return null;
    
    return `${response.title}\n\n${response.content.join('\n')}`;
  }

  /**
   * Formata mensagem de boas-vindas
   * @param {string} name
   * @returns {string}
   */
  getWelcomeMessage(name = null) {
    if (name) {
      return this.templates.WELCOME.selectProfile(name);
    }
    return this.templates.WELCOME.askName();
  }

  /**
   * Formata lista de categorias para um perfil
   * @param {string} profileId
   * @param {Array} categories
   * @returns {string}
   */
  formatCategoriesMenu(profileId, categories) {
    const profile = this.flow.profiles[profileId];
    const emoji = profile?.emoji || '';
    const name = profile?.name || profileId;
    
    const categoryList = this.templates.formatCategoryList(categories);
    
    return this.templates.MENU.categories(emoji, name, categoryList);
  }

  /**
   * Formata lista de perguntas de uma categoria
   * @param {Object} category
   * @returns {string}
   */
  formatQuestionsMenu(category) {
    const questionsList = this.templates.formatQuestionList(category.perguntas);
    
    return this.templates.MENU.questions(category.nome, questionsList);
  }

  /**
   * Formata resposta com feedback FAQ
   * @param {string} question
   * @param {string} answer
   * @returns {string}
   */
  formatAnswerWithFeedback(question, answer) {
    return this.templates.FEEDBACK.faq(question, answer);
  }

  /**
   * Formata resposta de IA com opções
   * @param {string} aiResponse
   * @returns {string}
   */
  formatAIResponse(aiResponse) {
    // Se a resposta já contém as opções de navegação (resposta padrão de "não sei"),
    // retorna direto sem duplicar
    if (aiResponse.includes('O que deseja fazer?') && 
        aiResponse.includes('Falar com atendente') &&
        aiResponse.includes('Fazer outra pergunta')) {
      return `🤖 *IA Resposta:*\n\n${aiResponse}`;
    }

    return this.templates.FEEDBACK.aiResponse(aiResponse);
  }

  /**
   * Formata mensagem de transferência para atendente
   * @param {string} ticketKey
   * @returns {string}
   */
  formatTransferMessage(ticketKey) {
    return this.templates.HUMAN_ATTENDANT.transferring(ticketKey);
  }

  /**
   * Formata mensagem de agradecimento
   * @returns {string}
   */
  formatThankYouMessage() {
    return this.templates.SYSTEM.thankYou();
  }

  /**
   * Formata mensagem de erro/opção inválida
   * @returns {string}
   */
  formatInvalidOptionMessage() {
    return this.templates.SYSTEM.invalidOption();
  }

  /**
   * Formata mensagem pedindo mais perguntas
   * @param {string} profileId
   * @param {Array} categories
   * @returns {string}
   */
  formatMoreQuestionsMessage(profileId, categories) {
    const categoryOptions = categories.map((cat, idx) => 
      `${idx + 1}. ${cat.emoji} ${cat.name}`
    ).join('\n');
    
    const msg = this.flow.messages?.moreQuestions?.replace('{categories}', categoryOptions) ||
                `🤔 Qual é sua próxima pergunta?\n\n${categoryOptions}\n\n💬 Ou faça sua pergunta livremente!`;
    
    return msg;
  }

  /**
   * Formata mensagem de dados faltantes
   * @param {boolean} needsName
   * @param {boolean} needsProfile
   * @param {string} name
   * @returns {string}
   */
  formatMissingDataMessage(needsName, needsProfile, name = null) {
    if (needsName) {
      return 'Antes de responder sua pergunta, preciso saber seu nome.\n\nQual é o seu nome?';
    }
    
    if (needsProfile) {
      return `Ótimo, ${name}! 😊\n\nAgora, qual é seu perfil?\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
    }
    
    return null;
  }
}

module.exports = ResponseGenerator;
