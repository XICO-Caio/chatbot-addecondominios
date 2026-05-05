/**
 * QuestionHandler
 * 
 * Responsabilidade: Processar e responder perguntas dos usuários
 * SOLID: Single Responsibility - Apenas lida com lógica de perguntas
 */
class QuestionHandler {
  constructor(profileManager, keywordDetector, responseGenerator, aiService) {
    this.profileManager = profileManager;
    this.keywordDetector = keywordDetector;
    this.responseGenerator = responseGenerator;
    this.aiService = aiService;
  }

  /**
   * Processa pergunta sobre delivery
   * @param {string} message
   * @param {string} profileId
   * @returns {string|null}
   */
  handleDeliveryQuestion(message, profileId) {
    const questionType = this.keywordDetector.detectDeliveryQuestion(message);
    if (!questionType) return null;

    return this.responseGenerator.getDeliveryResponse(profileId, questionType);
  }

  /**
   * Busca resposta para pergunta específica
   * @param {string} profileId
   * @param {number} categoryId
   * @param {number} questionNumber
   * @returns {Object|null}
   */
  getQuestionAnswer(profileId, categoryId, questionNumber) {
    const categories = this.profileManager.getFormattedCategories(profileId);
    const category = categories[categoryId - 1];
    
    if (!category || !category.perguntas) return null;
    
    const question = category.perguntas[questionNumber - 1];
    return question || null;
  }

  /**
   * Busca FAQs relevantes baseadas na mensagem
   * @param {string} message
   * @param {string} profileId
   * @returns {Array<Object>}
   */
  getRelevantFAQs(message, profileId) {
    const categories = this.profileManager.getFormattedCategories(profileId);
    const relevantFAQs = [];
    const messageLower = message.toLowerCase();

    // Buscar em todas as categorias
    for (const category of categories) {
      if (!category.perguntas) continue;

      // Verificar se a categoria é relevante
      const categoryKeywords = category.keywords || [];
      const isCategoryRelevant = categoryKeywords.some(keyword => 
        messageLower.includes(keyword.toLowerCase())
      );

      if (isCategoryRelevant) {
        // Adicionar perguntas da categoria relevante
        for (const faq of category.perguntas) {
          relevantFAQs.push({
            category: category.nome,
            question: faq.question,
            answer: faq.answer
          });
        }
      }
    }

    // Limitar a 5 FAQs mais relevantes para não sobrecarregar o contexto
    return relevantFAQs.slice(0, 5);
  }

  /**
   * Cria contexto enriquecido com FAQs para a IA
   * @param {string} basePrompt
   * @param {Array<Object>} relevantFAQs
   * @returns {string}
   */
  buildEnrichedPrompt(basePrompt, relevantFAQs) {
    if (relevantFAQs.length === 0) {
      return basePrompt;
    }

    let faqContext = '\n\n═══════════════════════════════════════════════════════════════\n';
    faqContext += '📚 BASE DE CONHECIMENTO (FAQs RELEVANTES):\n';
    faqContext += '═══════════════════════════════════════════════════════════════\n\n';
    faqContext += 'Use APENAS estas informações como base para suas respostas.\n';
    faqContext += 'Se a pergunta NÃO estiver relacionada a estas FAQs, admita que não sabe.\n\n';

    for (const faq of relevantFAQs) {
      faqContext += `[${faq.category}]\n`;
      faqContext += `P: ${faq.question}\n`;
      faqContext += `R: ${faq.answer}\n\n`;
    }

    faqContext += '═══════════════════════════════════════════════════════════════\n';
    faqContext += '⚠️ IMPORTANTE: Se a pergunta do usuário NÃO puder ser respondida com base\n';
    faqContext += 'nestas FAQs acima, você DEVE admitir que não tem a informação e orientar\n';
    faqContext += 'o usuário a contactar o suporte humano.\n';
    faqContext += '═══════════════════════════════════════════════════════════════\n';

    return basePrompt + faqContext;
  }

  /**
   * Processa pergunta livre com IA
   * @param {string} message
   * @param {string} userId
   * @param {string} profileId
   * @returns {Promise<string|null>}
   */
  async handleFreestyleQuestion(message, userId, profileId) {
    // Primeiro tenta resposta pré-definida
    const deliveryResponse = this.handleDeliveryQuestion(message, profileId);
    if (deliveryResponse) {
      return deliveryResponse;
    }

    // Se não houver resposta pré-definida, usa IA com contexto enriquecido
    if (this.aiService.isAvailable()) {
      const basePrompt = this.profileManager.getSystemPrompt(profileId);
      
      // Buscar FAQs relevantes
      const relevantFAQs = this.getRelevantFAQs(message, profileId);
      
      // Enriquecer o prompt com FAQs
      const enrichedPrompt = this.buildEnrichedPrompt(basePrompt, relevantFAQs);
      
      return await this.aiService.generateResponse(message, userId, enrichedPrompt);
    }

    return null;
  }

  /**
   * Processa pergunta de follow-up
   * @param {string} originalQuestion
   * @param {string} followUpMessage
   * @param {string} userId
   * @param {string} profileId
   * @returns {Promise<string|null>}
   */
  async handleFollowUpQuestion(originalQuestion, followUpMessage, userId, profileId) {
    if (!this.aiService.isAvailable()) {
      return null;
    }

    const systemPrompt = this.profileManager.getSystemPrompt(profileId);
    return await this.aiService.generateExpandedResponse(
      originalQuestion,
      followUpMessage,
      userId,
      systemPrompt
    );
  }

  /**
   * Valida se tem dados suficientes para responder
   * @param {Object} session
   * @returns {Object} - { needsName, needsProfile, message }
   */
  validateSessionData(session) {
    if (!session.clientName) {
      return {
        needsName: true,
        needsProfile: false,
        message: this.responseGenerator.formatMissingDataMessage(true, false)
      };
    }
    
    if (!session.profile) {
      return {
        needsName: false,
        needsProfile: true,
        message: this.responseGenerator.formatMissingDataMessage(false, true, session.clientName)
      };
    }
    
    return {
      needsName: false,
      needsProfile: false,
      message: null
    };
  }

  /**
   * Detecta automaticamente categoria da pergunta
   * @param {string} message
   * @param {string} profileId
   * @returns {number|null}
   */
  detectQuestionCategory(message, profileId) {
    return this.keywordDetector.detectCategory(message, profileId);
  }
}

module.exports = QuestionHandler;
