/**
 * KeywordDetector
 * 
 * Responsabilidade: Detectar intenções e categorias baseado em keywords
 * SOLID: Single Responsibility - Apenas detecta keywords
 */
class KeywordDetector {
  constructor(conversationFlow) {
    this.flow = conversationFlow;
  }

  /**
   * Detecta categoria baseado em keywords da mensagem
   * @param {string} message
   * @param {string} profileId
   * @returns {number|null}
   */
  detectCategory(message, profileId) {
    const msg = message.toLowerCase().trim();
    const profile = this.flow.profiles[profileId];
    
    if (!profile) return null;

    for (let category of profile.categories) {
      if (category.keywords && category.keywords.length > 0) {
        const pattern = new RegExp(`\\b(${category.keywords.join('|')})\\b`, 'i');
        if (pattern.test(msg)) {
          return category.id;
        }
      }
    }
    
    return null;
  }

  /**
   * Verifica se é pergunta sobre delivery/prazo
   * @param {string} message
   * @returns {string|null} - Tipo de pergunta (prazo/rastrear/motivo/rotas/receitas)
   */
  detectDeliveryQuestion(message) {
    const msg = message.toLowerCase().trim();
    const keywords = this.flow.keywords?.delivery;
    
    if (!keywords) return null;

    // Ordem importa - verificar frases compostas primeiro, depois palavras individuais
    // Verificar "onde está" antes de "entrega" para evitar falso positivo
    const phrasesToCheck = [
      { type: 'rastrear', phrases: ['onde está', 'onde fica', 'onde ficou', 'meu pedido', 'localização'] },
      { type: 'motivo', phrases: ['por que', 'porquê', 'demora tanto', 'por qual razão'] },
      { type: 'rotas', phrases: ['melhor caminho', 'mais rápido', 'mais entregas'] },
      { type: 'receitas', phrases: [] },
      { type: 'prazo', phrases: ['quanto tempo', 'quanto demora', 'que demora'] }
    ];

    // Primeiro: verifica frases compostas
    for (const { type, phrases } of phrasesToCheck) {
      for (const phrase of phrases) {
        if (msg.includes(phrase)) {
          return type;
        }
      }
    }

    // Segundo: verifica keywords individuais
    if (this.matchKeywords(msg, keywords.rastrear)) return 'rastrear';
    if (this.matchKeywords(msg, keywords.motivo)) return 'motivo';
    if (this.matchKeywords(msg, keywords.rotas)) return 'rotas';
    if (this.matchKeywords(msg, keywords.receitas)) return 'receitas';
    if (this.matchKeywords(msg, keywords.prazo)) return 'prazo';
    
    return null;
  }

  /**
   * Verifica se mensagem contém keywords
   * @param {string} message
   * @param {Array<string>} keywords
   * @returns {boolean}
   */
  matchKeywords(message, keywords) {
    if (!keywords || keywords.length === 0) return false;
    const pattern = new RegExp(`\\b(${keywords.join('|')})\\b`, 'i');
    return pattern.test(message);
  }

  /**
   * Verifica se é pergunta livre (não é comando/número)
   * @param {string} message
   * @returns {boolean}
   */
  isFreestyleQuestion(message) {
    const trimmed = message.trim();
    
    // Não é número puro
    if (/^\d+$/.test(trimmed)) return false;
    
    // Não é comando especial
    if (/^(menu|voltar|sair|ajuda|0)$/i.test(trimmed)) return false;
    
    // Tem pelo menos 3 caracteres
    if (trimmed.length < 3) return false;
    
    // Verifica se é provavelmente uma pergunta
    const startsWithQuestionWord = /^(como|qual|quanto|onde|quando|por que|o que|você|posso|pode|tem|há|existe|preciso|gostaria|quero|dá|funciona)/i.test(trimmed);
    const hasQuestionMark = trimmed.includes('?');
    const isLongMessage = trimmed.length > 15;
    const containsKeywords = /(entrega|pedido|pagamento|problema|erro|dúvida|sugestão|reclamação|rastreamento|cancelar|rastrear|taxa|frete|horário|status|funcionamento|como funciona)/i.test(trimmed);
    
    return startsWithQuestionWord || hasQuestionMark || (isLongMessage && containsKeywords);
  }

  /**
   * Verifica se é pergunta de follow-up/acompanhamento
   * @param {string} message
   * @returns {boolean}
   */
  isFollowUpQuestion(message) {
    const msg = message.toLowerCase().trim();
    const followUpPatterns = /(\bme explica|explica melhor|explica mais|qual é a diferença|qual a diferença|como assim|não entendi|ficou confuso|pode ser mais|claro|específico|detalhado|exemplo|como funciona|como|de que forma|qual|quando|por favor|isso|aquilo|esse|tá confuso|não consegui|qual é o|como é|qual seria|e se|e caso|e quanto|quanto|e aí|mas|porém|contudo|tá certo|certeza|tem certeza|pode ser|seria possível|é possível|existe|há|um exemplo|exemplos|passo a passo|passo)\b/i;
    
    return followUpPatterns.test(msg);
  }

  /**
   * Verifica se usuário quer fazer mais perguntas
   * @param {string} message
   * @returns {boolean}
   */
  hasMoreQuestionsIntent(message) {
    const msg = message.toLowerCase().trim();
    const patterns = /(\btenho (mais )?uma (pergunta|dúvida|questão|duvida)|outra (pergunta|dúvida|questão|duvida)|mais uma (pergunta|dúvida|questão|duvida)|preciso (de )?tirar (outra|mais uma)? (dúvida|pergunta|questão|duvida)|queria (fazer|tirar) (mais )?uma (pergunta|dúvida|questão|duvida)|tem (mais )?uma dúvida|tem (mais )?uma pergunta|faz (mais )?uma (pergunta|dúvida|questão|duvida)|pode (ser|ser uma)? (outra|mais uma)? (pergunta|dúvida|questão|duvida)|gostaria de (tirar|fazer) (outra|mais uma)? (pergunta|dúvida|questão|duvida)|tenho dúvida em (outra|mais uma)? (coisa|situação|questão)|e sobre|e quanto)\b/i;
    
    return patterns.test(msg);
  }

  /**
   * Verifica se é pergunta relacionada ao serviço
   * @param {string} message
   * @returns {boolean}
   */
  isServiceRelated(message) {
    const keywords = this.flow.keywords?.service;
    if (!keywords) return true; // Se não houver keywords, assume que é relacionado
    
    return this.matchKeywords(message, keywords);
  }

  /**
   * Verifica se é pergunta não relacionada (off-topic)
   * @param {string} message
   * @returns {boolean}
   */
  isUnrelatedQuestion(message) {
    const keywords = this.flow.keywords?.unrelated;
    if (!keywords) return false;
    
    // Se for relacionado ao serviço, não é off-topic
    if (this.isServiceRelated(message)) return false;
    
    return this.matchKeywords(message, keywords);
  }
}

module.exports = KeywordDetector;
