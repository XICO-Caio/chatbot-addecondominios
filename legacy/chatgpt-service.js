const OpenAI = require('openai');

class ChatGPTService {
  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY não configurada nas variáveis de ambiente');
    }
    
    this.client = new OpenAI({ apiKey });
    this.model = 'gpt-3.5-turbo'; // ou 'gpt-4' para mais poder
    this.conversationHistories = new Map(); // Armazenar histórico por usuário
  }

  /**
   * Inicia ou recupera histórico de conversa para um usuário
   * @param {string} userId - ID único do usuário (ex: número do WhatsApp)
   */
  getConversationHistory(userId) {
    if (!this.conversationHistories.has(userId)) {
      this.conversationHistories.set(userId, []);
    }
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
   * Envia uma mensagem para o ChatGPT e retorna a resposta
   * @param {string} userMessage - Mensagem do usuário
   * @param {string} userId - ID único do usuário para rastreamento de conversa
   * @param {string} systemPrompt - Instrução do sistema (contexto)
   * @returns {Promise<string>} Resposta do ChatGPT
   */
  async generateResponse(userMessage, userId, systemPrompt = '') {
    try {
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

      // Fazer requisição ao ChatGPT
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: messages,
        max_tokens: 800,  // Aumentado para respostas mais completas
        temperature: 0.3  // Reduzido para mais precisão e consistência
      });

      const assistantMessage = response.choices[0].message.content;

      // Validar resposta antes de armazenar
      if (!assistantMessage || assistantMessage.trim().length === 0) {
        console.warn('⚠️ IA retornou resposta vazia');
        throw new Error('Resposta vazia da IA');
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
