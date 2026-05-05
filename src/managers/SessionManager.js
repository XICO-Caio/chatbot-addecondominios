/**
 * SessionManager
 * 
 * Responsabilidade: Gerenciar sessões de usuários
 * SOLID: Single Responsibility - Apenas gerencia estado de sessões
 */
class SessionManager {
  constructor() {
    this.sessions = {};
    this.activeHandoffs = {};
    this.SESSION_TIMEOUT = 5 * 60 * 1000; // 5 minutos em milissegundos
    this.messageTimestamps = {}; // Controle de timestamps de mensagens por usuário
    this.RATE_LIMIT_WINDOW = 3000; // Janela de 3 segundos
    this.MAX_MESSAGES_PER_WINDOW = 3; // Máximo 3 mensagens em 3 segundos
    this.BLOCK_DURATION = 60000; // Bloqueia por 1 minuto (60 segundos)
    this.blockedUsers = {}; // Usuários temporariamente bloqueados
    
    // Inicia job de limpeza periódica a cada 2 minutos
    this.cleanupInterval = setInterval(() => {
      this.cleanExpiredSessions();
      this.cleanOldBlockedUsers();
    }, 2 * 60 * 1000);
  }

  /**
   * Limpa usuários bloqueados que já foram desbloqueados
   */
  cleanOldBlockedUsers() {
    const now = Date.now();
    let cleaned = 0;
    
    Object.keys(this.blockedUsers).forEach(userId => {
      if (now > this.blockedUsers[userId]) {
        delete this.blockedUsers[userId];
        delete this.messageTimestamps[userId];
        cleaned++;
      }
    });

    if (cleaned > 0) {
      console.log(`🧹 Limpeza: ${cleaned} usuários bloqueados removidos`);
    }
  }

  /**
   * Cria ou recupera uma sessão
   * @param {string} userId
   * @param {boolean} updateActivity - Se deve atualizar lastActivity (default true)
   * @returns {Object}
   */
  getSession(userId, updateActivity = true) {
    if (!this.sessions[userId]) {
      this.sessions[userId] = this.createNewSession();
    }
    // Atualiza timestamp de última atividade apenas se permitido
    if (updateActivity) {
      this.sessions[userId].lastActivity = Date.now();
    }
    return this.sessions[userId];
  }

  /**
   * Cria uma nova sessão
   * @returns {Object}
   */
  createNewSession() {
    return {
      menu: 'welcome',
      profile: null,
      category: null,
      clientName: null,
      firstInteraction: true,
      lastQuestion: null,
      lastAnswer: null,
      pendingQuestion: null,
      lastActivity: Date.now()
    };
  }

  /**
   * Atualiza dados da sessão
   * @param {string} userId
   * @param {Object} updates
   */
  updateSession(userId, updates) {
    const session = this.getSession(userId);
    Object.assign(session, updates);
  }

  /**
   * Remove uma sessão
   * @param {string} userId
   */
  deleteSession(userId) {
    delete this.sessions[userId];
    // Limpa também os controles de rate limiting
    this.clearRateLimit(userId);
  }

  /**
   * Reinicia uma sessão mantendo alguns dados
   * @param {string} userId
   * @param {Array<string>} keepFields - Campos a manter
   */
  resetSession(userId, keepFields = ['clientName']) {
    const session = this.getSession(userId, false);
    const preserved = {};
    
    keepFields.forEach(field => {
      if (session[field] !== undefined) {
        preserved[field] = session[field];
      }
    });
    
    this.sessions[userId] = { ...this.createNewSession(), ...preserved };
    // Limpa rate limiting ao resetar sessão
    this.clearRateLimit(userId);
  }

  /**
   * Verifica se usuário tem sessão ativa
   * @param {string} userId
   * @returns {boolean}
   */
  hasSession(userId) {
    return !!this.sessions[userId];
  }

  /**
   * Registra transferência para atendente
   * @param {string} attendantNumber
   * @param {string} clientNumber
   */
  registerHandoff(attendantNumber, clientNumber) {
    this.activeHandoffs[attendantNumber] = clientNumber;
  }

  /**
   * Remove transferência
   * @param {string} attendantNumber
   */
  removeHandoff(attendantNumber) {
    delete this.activeHandoffs[attendantNumber];
  }

  /**
   * Verifica se cliente está em atendimento humano
   * @param {string} clientNumber
   * @returns {string|null} - Número do atendente ou null
   */
  getAttendantForClient(clientNumber) {
    return Object.keys(this.activeHandoffs).find(
      key => this.activeHandoffs[key] === clientNumber
    ) || null;
  }

  /**
   * Lista todas as sessões ativas
   * @returns {Array<string>}
   */
  getActiveSessions() {
    return Object.keys(this.sessions);
  }

  /**
   * Obtém estatísticas das sessões
   * @returns {Object}
   */
  getStats() {
    const sessions = Object.values(this.sessions);
    return {
      total: sessions.length,
      byProfile: {
        cliente: sessions.filter(s => s.profile === 'cliente').length,
        entregador: sessions.filter(s => s.profile === 'entregador').length,
        lojista: sessions.filter(s => s.profile === 'lojista').length
      },
      activeHandoffs: Object.keys(this.activeHandoffs).length
    };
  }

  /**
   * Verifica se sessão expirou por inatividade
   * @param {string} userId
   * @returns {boolean}
   */
  isSessionExpired(userId) {
    const session = this.sessions[userId];
    if (!session) return false;
    
    const now = Date.now();
    const timeSinceLastActivity = now - (session.lastActivity || now);
    
    return timeSinceLastActivity > this.SESSION_TIMEOUT;
  }

  /**
   * Limpa sessões expiradas
   * @returns {Array<string>} - IDs das sessões removidas
   */
  cleanExpiredSessions() {
    const expiredSessions = [];
    
    Object.keys(this.sessions).forEach(userId => {
      if (this.isSessionExpired(userId)) {
        expiredSessions.push(userId);
        delete this.sessions[userId];
        console.log(`🕐 Sessão expirada e removida: ${userId}`);
      }
    });
    
    return expiredSessions;
  }

  /**
   * Verifica se usuário está enviando mensagens muito rapidamente (rate limiting)
   * @param {string} userId
   * @returns {Object} - { allowed: boolean, reason: string, waitTime: number }
   */
  checkRateLimit(userId) {
    const now = Date.now();

    // Verifica se usuário está bloqueado temporariamente
    if (this.blockedUsers[userId]) {
      const blockExpiry = this.blockedUsers[userId];
      if (now < blockExpiry) {
        const waitTime = Math.ceil((blockExpiry - now) / 1000);
        return {
          allowed: false,
          reason: 'blocked',
          waitTime: waitTime,
          resetSession: false,
          message: `⏸️ Você está temporariamente bloqueado por enviar mensagens muito rápido.\n\n⏱️ Aguarde ${waitTime} segundo(s) para continuar.\n\n💡 Envie UMA mensagem por vez!`
        };
      } else {
        // Desbloqueio automático - reseta sessão e volta ao menu
        console.log(`✅ Desbloqueio automático para ${userId} - resetando sessão`);
        delete this.blockedUsers[userId];
        delete this.messageTimestamps[userId];
        return {
          allowed: false,
          reason: 'unblocked_reset',
          resetSession: true,
          message: `✅ Bloqueio removido!\n\nVocê ficou bloqueado e inativo por muito tempo.\n\nVamos recomeçar do início! 🔄`
        };
      }
    }

    // Inicializa array de timestamps se não existir
    if (!this.messageTimestamps[userId]) {
      this.messageTimestamps[userId] = [];
    }

    // Remove timestamps fora da janela de tempo
    this.messageTimestamps[userId] = this.messageTimestamps[userId].filter(
      timestamp => now - timestamp < this.RATE_LIMIT_WINDOW
    );

    // Verifica se excedeu o limite
    if (this.messageTimestamps[userId].length >= this.MAX_MESSAGES_PER_WINDOW) {
      // Bloqueia por 1 minuto
      this.blockedUsers[userId] = now + this.BLOCK_DURATION;
      console.log(`⚠️ Rate limit excedido para ${userId} - bloqueado por ${this.BLOCK_DURATION / 1000}s`);
      
      return {
        allowed: false,
        reason: 'rate_limit_exceeded',
        waitTime: Math.ceil(this.BLOCK_DURATION / 1000),
        message: `🚫 BLOQUEADO POR 1 MINUTO\n\nVocê enviou mensagens muito rápido!\n\n⏱️ Aguarde 60 segundos para usar o bot novamente.\n\n💡 Depois, envie apenas UMA mensagem por vez.`
      };
    }

    // Registra timestamp da mensagem atual
    this.messageTimestamps[userId].push(now);

    return {
      allowed: true,
      reason: 'ok'
    };
  }

  /**
   * Limpa controles de rate limiting para um usuário
   * @param {string} userId
   */
  clearRateLimit(userId) {
    delete this.messageTimestamps[userId];
    delete this.blockedUsers[userId];
  }

  /**
   * Obtém estatísticas de rate limiting
   * @returns {Object}
   */
  getRateLimitStats() {
    return {
      activeTimestamps: Object.keys(this.messageTimestamps).length,
      blockedUsers: Object.keys(this.blockedUsers).length,
      blockedUsersList: Object.keys(this.blockedUsers)
    };
  }

  /**
   * Destrói o SessionManager e limpa todos os recursos
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.sessions = {};
    this.activeHandoffs = {};
    this.messageTimestamps = {};
    this.blockedUsers = {};
    console.log('🛝 SessionManager destruído e recursos liberados');
  }
}

module.exports = SessionManager;
