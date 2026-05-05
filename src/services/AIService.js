/**
 * AIService
 * 
 * Responsabilidade: Interface para serviços de IA (ChatGPT)
 * SOLID: Dependency Inversion - Depende de abstração, não implementação concreta
 */
class AIService {
  constructor(chatGPTService = null, healthMonitor = null) {
    this.chatGPT = chatGPTService;
    this.healthMonitor = healthMonitor;
  }

  /**
   * Verifica se IA está disponível
   * @returns {boolean}
   */
  isAvailable() {
    return !!this.chatGPT;
  }

  /**
   * Testa a disponibilidade e conectividade da IA
   * @returns {Promise<{available: boolean, message: string, details?: any}>}
   */
  async testConnection() {
    const result = {
      available: false,
      message: '',
      details: {}
    };

    // Verifica se o serviço está configurado
    if (!this.chatGPT) {
      result.message = '❌ IA NÃO CONFIGURADA\n\nO serviço de IA não está inicializado.';
      result.details.configured = false;
      return result;
    }

    result.details.configured = true;

    // Testa conectividade real
    try {
      const testMessage = 'teste';
      const testResponse = await this.chatGPT.generateResponse(
        testMessage,
        'test-user',
        'Responda apenas com: OK'
      );

      if (testResponse && testResponse.trim().length > 0) {
        result.available = true;
        result.message = '✅ IA DISPONÍVEL\n\nO serviço de IA está funcionando corretamente.';
        result.details.response = testResponse;
        result.details.responseLength = testResponse.length;
      } else {
        result.message = '⚠️ IA INDISPONÍVEL\n\nO serviço respondeu, mas com resposta vazia.';
        result.details.emptyResponse = true;
      }
    } catch (error) {
      result.message = `❌ IA COM ERRO\n\nErro ao conectar: ${error.message}`;
      result.details.error = error.message;
      result.details.errorType = error.constructor.name;
    }

    return result;
  }

  /**
   * Gera resposta com IA
   * @param {string} message
   * @param {string} userId
   * @param {string} systemPrompt
   * @returns {Promise<string|null>}
   */
  async generateResponse(message, userId, systemPrompt) {
    if (!this.isAvailable()) {
      console.log('⚠️ ChatGPT não disponível');
      if (this.healthMonitor) this.healthMonitor.recordAICall(false);
      return null;
    }

    try {
      const response = await this.chatGPT.generateResponse(
        message,
        userId,
        systemPrompt
      );

      if (response && response.trim().length > 0) {
        if (this.healthMonitor) this.healthMonitor.recordAICall(true);
        return response;
      }
      
      console.warn('⚠️ IA retornou resposta vazia');
      if (this.healthMonitor) this.healthMonitor.recordAICall(false);
      return null;
    } catch (error) {
      console.error('❌ Erro ao gerar resposta com IA:', error.message);
      if (this.healthMonitor) this.healthMonitor.recordAICall(false);
      return null;
    }
  }

  /**
   * Gera resposta expandida (follow-up)
   * @param {string} originalQuestion
   * @param {string} followUpMessage
   * @param {string} userId
   * @param {string} systemPrompt
   * @returns {Promise<string|null>}
   */
  async generateExpandedResponse(originalQuestion, followUpMessage, userId, systemPrompt) {
    const expandedMessage = `${originalQuestion}. Cliente pediu esclarecimento/mais detalhes dizendo: "${followUpMessage}". Por favor, explique de forma mais detalhada, com exemplos se possível.`;
    
    return this.generateResponse(expandedMessage, userId, systemPrompt);
  }
}

module.exports = AIService;
