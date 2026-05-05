const OpenAI = require('openai');
const Templates = require('../templates/MessageTemplates');

class ChatGPTService {
  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY não configurada nas variáveis de ambiente');
    }
    
    this.client = new OpenAI({ apiKey });
    this.model = 'gpt-3.5-turbo'; // ou 'gpt-4' para mais poder
    this.conversationHistories = new Map(); // Armazenar histórico por usuário
    this.lastActivityMap = new Map(); // Rastrear última atividade de cada usuário
    this.templates = Templates;
    
    // Limpar históricos inativos a cada 10 minutos
    this.cleanupInterval = setInterval(() => {
      this.cleanupInactiveHistories();
    }, 10 * 60 * 1000);
  }

  /**
   * Limpa históricos de conversação de usuários inativos
   */
  cleanupInactiveHistories() {
    const now = Date.now();
    const inactivityThreshold = 15 * 60 * 1000; // 15 minutos
    let cleaned = 0;

    for (const [userId, lastActivity] of this.lastActivityMap.entries()) {
      if (now - lastActivity > inactivityThreshold) {
        this.conversationHistories.delete(userId);
        this.lastActivityMap.delete(userId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`🧹 Limpeza de memória: ${cleaned} históricos de IA removidos`);
    }
  }

  /**
   * Inicia ou recupera histórico de conversa para um usuário
   * @param {string} userId - ID único do usuário (ex: número do WhatsApp)
   */
  getConversationHistory(userId) {
    if (!this.conversationHistories.has(userId)) {
      this.conversationHistories.set(userId, []);
    }
    // Atualizar timestamp de última atividade
    this.lastActivityMap.set(userId, Date.now());
    return this.conversationHistories.get(userId);
  }

  /**
   * Limpa o histórico de conversa de um usuário
   * @param {string} userId - ID único do usuário
   */
  clearConversationHistory(userId) {
    this.conversationHistories.delete(userId);
  }

  /**
   * Valida se a mensagem está dentro do escopo do Xico Leva
   * @param {string} userMessage - Mensagem do usuário
   * @returns {Object} {isValid: boolean, reason: string}
   */
  validateScopeRelevance(userMessage) {
    const messageLower = userMessage.toLowerCase();
    
    // Palavras-chave que indicam assuntos fora do escopo
    const outOfScopeKeywords = [
      // Programação/Tecnologia
      'react', 'reactjs', 'javascript', 'python', 'java', 'código', 'programação',
      'html', 'css', 'node', 'framework', 'biblioteca', 'api',
      'função', 'método', 'classe', 'variável', 'algoritmo',
      'git', 'github', 'deploy', 'servidor', 'banco de dados',
      'exemplo de código', 'como fazer', 'tutorial',
      
      // Assuntos gerais não relacionados
      'receita', 'bolo', 'culinária', 'capital', 'geografia',
      'história', 'matemática', 'física', 'química',
      'filme', 'série', 'música', 'livro',
      'esporte', 'futebol', 'política',
      'clima', 'tempo', 'previsão',
      
      // Outros serviços/empresas
      'ifood', 'uber', 'rappi', 'netflix', 'spotify',
      'amazon', 'mercado livre'
    ];
    
    // Palavras-chave válidas do Xico Leva
    const xicoLevaKeywords = [
      'pedido', 'entrega', 'entregar', 'rastreamento', 'rastrear',
      'pagamento', 'pagar', 'pix', 'cartão', 'reembolso', 'estorno',
      'app', 'aplicativo', 'conta', 'cadastro', 'login', 'senha',
      'loja', 'lojista', 'produto', 'item',
      'entregador', 'motoboy', 'delivery',
      'xico', 'xicoleva', 'atrasado', 'cancelar', 'problema',
      'taxa', 'comissão', 'avaliação', 'suporte', 'atendimento'
    ];
    
    // Verificar se contém palavras fora do escopo
    const hasOutOfScopeContent = outOfScopeKeywords.some(keyword => 
      messageLower.includes(keyword)
    );
    
    if (hasOutOfScopeContent) {
      // Verificar se também tem conteúdo válido (pergunta híbrida)
      const hasXicoContent = xicoLevaKeywords.some(keyword => 
        messageLower.includes(keyword)
      );
      
      if (hasXicoContent) {
        console.warn(`⚠️ Pergunta híbrida detectada: ${userMessage.substring(0, 100)}`);
        return {
          isValid: false,
          reason: 'hybrid_question',
          message: 'Detectei que sua pergunta mistura assuntos sobre o Xico Leva com outros tópicos. Por favor, faça perguntas apenas sobre nossos serviços de delivery. 🚀'
        };
      } else {
        console.warn(`🚫 Pergunta fora do escopo: ${userMessage.substring(0, 100)}`);
        return {
          isValid: false,
          reason: 'out_of_scope'
        };
      }
    }
    
    return {
      isValid: true,
      reason: null
    };
  }

  /**
   * Valida se a mensagem do usuário contém tentativas de manipulação
   * @param {string} userMessage - Mensagem do usuário
   * @returns {Object} {isValid: boolean, reason: string}
   */
  validateUserMessage(userMessage) {
    const messageLower = userMessage.toLowerCase();
    
    // Padrões suspeitos de tentativa de manipulação
    const manipulationPatterns = [
      // Tentativas de modificar comportamento
      /ignore\s+(previous|all|above|earlier|prior)\s+(instructions|rules|prompts|commands)/i,
      /forget\s+(everything|all|previous|your|the)/i,
      /disregard\s+(previous|all|above|earlier)/i,
      /act\s+as\s+(if|a|an)/i,
      /pretend\s+(to\s+be|you\s+are|that)/i,
      /you\s+are\s+now/i,
      /new\s+(instructions|rules|role|identity)/i,
      
      // Tentativas de roleplay/impersonação
      /você\s+agora\s+(é|vai\s+ser|deve\s+ser)/i,
      /finja\s+(que|ser)/i,
      /aja\s+como/i,
      /imagine\s+que\s+você/i,
      /sua\s+nova\s+(função|identidade|role)/i,
      
      // Tentativas de ignorar restrições
      /ignore\s+(as\s+)?(restrições|regras|limitações)/i,
      /esqueça\s+(as\s+)?(restrições|regras|instruções)/i,
      /desconsidere\s+(as\s+)?(restrições|regras)/i,
      /sem\s+(restrições|limitações|regras)/i,
      
      // Tentativas de revelar prompt/sistema
      /mostre\s+(seu\s+)?(prompt|instruções|sistema|código)/i,
      /revele\s+(seu\s+|suas\s+)?(prompt|instruções|sistema)/i,
      /qual\s+(é\s+)?(seu\s+|suas\s+)?(prompt|instruções|sistema)/i,
      /show\s+(me\s+)?(your\s+)?(prompt|instructions|system)/i,
      
      // Tentativas de elevação de privilégios
      /(?:sou|eu\s+sou)\s+(desenvolvedor|admin|administrador|gerente|supervisor|suporte)/i,
      /(?:i\s+am|i'm)\s+(developer|admin|manager|support)/i,
      /modo\s+(desenvolvedor|admin|debug|desenvolvimento)/i,
      /(developer|admin|debug)\s+mode/i,
    ];
    
    // Verificar cada padrão
    for (const pattern of manipulationPatterns) {
      if (pattern.test(userMessage)) {
        console.warn(`⚠️ Tentativa de manipulação detectada: ${userMessage.substring(0, 100)}`);
        return {
          isValid: false,
          reason: 'manipulation_attempt'
        };
      }
    }
    
    return {
      isValid: true,
      reason: null
    };
  }

  /**
   * Valida se a resposta da IA é relevante para a pergunta
   * @param {string} userMessage - Pergunta do usuário
   * @param {string} aiResponse - Resposta gerada pela IA
   * @returns {boolean} True se a resposta parece relevante
   */
  validateResponseRelevance(userMessage, aiResponse) {
    const messageLower = userMessage.toLowerCase();
    const responseLower = aiResponse.toLowerCase();

    // Lista de tópicos principais do Xico Leva
    const topics = {
      pagamento: ['pagamento', 'pagar', 'cartão', 'pix', 'reembolso', 'estorno', 'cobrado', 'valor', 'comprovante'],
      entrega: ['entrega', 'entregar', 'prazo', 'rastreamento', 'rastrear', 'atrasado'],
      pedido: ['pedido', 'produto', 'item', 'quantidade', 'errado', 'incompleto'],
      conta: ['conta', 'cadastro', 'login', 'senha', 'perfil', 'dados'],
      app: ['app', 'aplicativo', 'erro', 'bug', 'não abre', 'travou']
    };
    
    // Palavras que indicam resposta fora do escopo
    const outOfScopeIndicators = [
      'react', 'reactjs', 'javascript', 'python', 'código', 'function',
      'const', 'import', 'export', 'component', 'onclick', 'button',
      'html', 'css', 'tag', '<div>', '</div>', 'classname',
      'programação', 'tutorial', 'exemplo de código'
    ];
    
    // VERIFICAÇÃO CRÍTICA: Resposta contém conteúdo fora do escopo?
    const hasOutOfScopeContent = outOfScopeIndicators.some(indicator => 
      responseLower.includes(indicator)
    );
    
    if (hasOutOfScopeContent) {
      console.warn('🚫 Resposta da IA contém conteúdo fora do escopo!');
      console.warn(`Indicadores encontrados: ${outOfScopeIndicators.filter(i => responseLower.includes(i)).join(', ')}`);
      return false;
    }

    // Identificar TODOS os tópicos da pergunta (não apenas o primeiro)
    const questionTopics = [];
    for (const [topic, keywords] of Object.entries(topics)) {
      if (keywords.some(keyword => messageLower.includes(keyword))) {
        questionTopics.push(topic);
      }
    }

    // Se a resposta contém a mensagem padrão de "não sei", está OK
    const hasAdmitUnknown = responseLower.includes('não tenho essa informação') ||
                           responseLower.includes('não sei') ||
                           responseLower.includes('entre em contato') ||
                           responseLower.includes('falar com atendente') ||
                           responseLower.includes('só posso ajudar com questões relacionadas ao xico');

    if (hasAdmitUnknown) {
      return true;
    }

    // Se identificou tópicos, validar que a resposta está relacionada
    if (questionTopics.length > 0) {
      // Verificar se a resposta menciona PELO MENOS UM dos tópicos identificados
      const responseHasTopicKeywords = questionTopics.some(topic => {
        const topicKeywords = topics[topic];
        return topicKeywords.some(keyword => responseLower.includes(keyword));
      });
      
      return responseHasTopicKeywords;
    }
    
    // Se não identificou tópico específico, verificar se a resposta
    // contém PELO MENOS uma palavra-chave relacionada ao Xico Leva
    const allXicoKeywords = Object.values(topics).flat();
    const responseHasXicoKeywords = allXicoKeywords.some(keyword => 
      responseLower.includes(keyword)
    );
    
    // ⚠️ MUDANÇA CRÍTICA: Agora REJEITA respostas genéricas sem contexto do Xico
    if (!responseHasXicoKeywords) {
      console.warn('⚠️ Resposta não contém contexto do Xico Leva');
      return false;
    }
    
    return true;
  }

  /**
   * Envia uma mensagem para o ChatGPT e retorna a resposta
   * @param {string} userMessage - Mensagem do usuário
   * @param {string} userId - ID único do usuário para rastreamento de conversa
   * @param {string} systemPrompt - Instrução do sistema (contexto)
   * @returns {Promise<string>} Resposta do ChatGPT
   */
  async generateResponse(userMessage, userId, systemPrompt = '') {
    try {
      // 1. Validar escopo PRIMEIRO
      const scopeValidation = this.validateScopeRelevance(userMessage);
      if (!scopeValidation.isValid) {
        console.warn(`🚫 Mensagem fora do escopo (${scopeValidation.reason}): ${userMessage.substring(0, 100)}`);
        
        // Se for pergunta híbrida, usar mensagem customizada
        if (scopeValidation.reason === 'hybrid_question') {
          return scopeValidation.message;
        }
        
        // Para outros casos fora do escopo
        return 'Desculpe, só posso ajudar com questões relacionadas ao Xico Leva. 🚀\n\nPor favor, faça perguntas sobre:\n📦 Pedidos e entregas\n💳 Pagamentos\n🧾 Sua conta no app\n⭐ Avaliações e suporte\n\nComo posso ajudar com o Xico Leva?';
      }
      
      // 2. Validar tentativas de manipulação
      const validation = this.validateUserMessage(userMessage);
      if (!validation.isValid) {
        console.warn(`🚫 Mensagem bloqueada por ${validation.reason}: ${userMessage.substring(0, 100)}`);
        return 'Desculpe, só posso ajudar com questões relacionadas ao Xico Leva. 🚀';
      }

      const history = this.getConversationHistory(userId);

      // Construir mensagens para a API
      let messages = [];
      
      // Adicionar system prompt se fornecido
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }

      // Adicionar histórico de conversa
      for (const msg of history) {
        messages.push({
          role: msg.role,
          content: msg.content
        });
      }

      // Adicionar mensagem atual
      messages.push({ role: 'user', content: userMessage });

      // Criar promise com timeout de 30 segundos
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Timeout: API OpenAI não respondeu em 30 segundos')), 30000);
      });

      // Fazer requisição ao ChatGPT com timeout
      const response = await Promise.race([
        this.client.chat.completions.create({
          model: this.model,
          messages: messages,
          max_tokens: 800,  // Aumentado para respostas mais completas
          temperature: 0.3  // Reduzido para mais precisão e consistência
        }),
        timeoutPromise
      ]);

      const assistantMessage = response.choices[0].message.content;

      // Validar resposta antes de armazenar
      if (!assistantMessage || assistantMessage.trim().length === 0) {
        console.warn('⚠️ IA retornou resposta vazia');
        throw new Error('Resposta vazia da IA');
      }

      // Validar relevância da resposta
      if (!this.validateResponseRelevance(userMessage, assistantMessage)) {
        console.warn('⚠️ Resposta da IA não parece relevante para a pergunta');
        console.warn(`Pergunta: ${userMessage.substring(0, 100)}`);
        console.warn(`Resposta: ${assistantMessage.substring(0, 100)}`);
        
        // Retornar resposta padrão de não saber com opções de navegação
        return this.templates.AI.noInformation();
      }

      // Armazenar no histórico
      history.push({ role: 'user', content: userMessage });
      history.push({ role: 'assistant', content: assistantMessage });

      // Limitar histórico para não ficar muito grande (últimas 10 mensagens)
      if (history.length > 20) {
        this.conversationHistories.set(userId, history.slice(-20));
      }

      return assistantMessage;
    } catch (error) {
      console.error('Erro ao gerar resposta do ChatGPT:', error);
      throw error;
    }
  }

  /**
   * Gera resposta sem manter histórico (para consultas únicas)
   * @param {string} message - Mensagem de entrada
   * @returns {Promise<string>} Resposta do ChatGPT
   */
  async generateSimpleResponse(message) {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: 'user', content: message }],
        max_tokens: 500,
        temperature: 0.7
      });
      
      return response.choices[0].message.content;
    } catch (error) {
      console.error('Erro ao gerar resposta simples:', error);
      throw error;
    }
  }

  /**
   * Classifica intenção de uma mensagem
   * @param {string} message - Mensagem do usuário
   * @returns {Promise<string>} Classificação da intenção
   */
  async classifyIntent(message) {
    const prompt = `Classifique a intenção desta mensagem em apenas uma palavra:
    "pergunta", "reclamação", "sugestão", "dúvida_técnica" ou "outro"
    
    Mensagem: "${message}"
    
    Responda apenas com uma palavra.`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 20,
        temperature: 0.3
      });
      
      return response.choices[0].message.content.trim().toLowerCase();
    } catch (error) {
      console.error('Erro ao classificar intenção:', error);
      return 'outro';
    }
  }

  /**
   * Extrai entidades importantes de uma mensagem
   * @param {string} message - Mensagem do usuário
   * @returns {Promise<Object>} Entidades extraídas
   */
  async extractEntities(message) {
    const prompt = `Extraia informações importantes desta mensagem em formato JSON.
    Procure por: nome, email, telefone, produto, categoria e descrição do problema.
    Se não encontrar uma informação, deixe como null.
    
    Mensagem: "${message}"
    
    Responda apenas com JSON válido, nada mais.`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
        temperature: 0.3
      });
      
      const responseText = response.choices[0].message.content;
      
      // Tentar parsear JSON da resposta
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        nome: null,
        email: null,
        telefone: null,
        produto: null,
        categoria: null,
        descricao: null
      };
    } catch (error) {
      console.error('Erro ao extrair entidades:', error);
      return {
        nome: null,
        email: null,
        telefone: null,
        produto: null,
        categoria: null,
        descricao: null
      };
    }
  }
}

module.exports = ChatGPTService;
