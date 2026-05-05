const SessionManager = require('../../src/managers/SessionManager');

describe('Rate Limiting', () => {
  let sessionManager;

  beforeEach(() => {
    sessionManager = new SessionManager();
  });

  describe('checkRateLimit', () => {
    it('Deve permitir primeira mensagem', () => {
      const userId = 'user1';
      const result = sessionManager.checkRateLimit(userId);

      expect(result.allowed).toBe(true);
      expect(result.reason).toBe('ok');
    });

    it('Deve permitir mensagens dentro do limite', () => {
      const userId = 'user2';

      // Envia 3 mensagens (limite)
      const result1 = sessionManager.checkRateLimit(userId);
      const result2 = sessionManager.checkRateLimit(userId);
      const result3 = sessionManager.checkRateLimit(userId);

      expect(result1.allowed).toBe(true);
      expect(result2.allowed).toBe(true);
      expect(result3.allowed).toBe(true);
    });

    it('Deve bloquear após exceder limite de mensagens', () => {
      const userId = 'user3';

      // Envia 3 mensagens (limite)
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);

      // 4ª mensagem deve ser bloqueada
      const result = sessionManager.checkRateLimit(userId);

      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('rate_limit_exceeded');
      expect(result.waitTime).toBe(60); // 60 segundos
      expect(result.message).toContain('BLOQUEADO POR 1 MINUTO');
    });

    it('Deve manter bloqueio durante período de bloqueio', () => {
      const userId = 'user4';

      // Excede limite
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId); // Bloqueia

      // Tenta enviar novamente durante bloqueio
      const result = sessionManager.checkRateLimit(userId);

      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('blocked');
      expect(result.message).toContain('Aguarde');
      expect(result.message).toContain('bloqueado');
    });

    it('Deve desbloquear após período de bloqueio', async () => {
      const userId = 'user5';

      // Configura limite menor para teste rápido
      sessionManager.BLOCK_DURATION = 100; // 100ms

      // Excede limite
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId); // Bloqueia

      // Aguarda período de bloqueio
      await new Promise(resolve => setTimeout(resolve, 150));

      // Deve informar desbloqueio e resetar sessão
      const result = sessionManager.checkRateLimit(userId);

      expect(result.allowed).toBe(false);
      expect(result.reason).toBe('unblocked_reset');
      expect(result.resetSession).toBe(true);
      expect(result.message).toContain('Bloqueio removido');
    });

    it('Deve limpar timestamps antigos da janela', async () => {
      const userId = 'user6';

      // Configura janela menor para teste
      sessionManager.RATE_LIMIT_WINDOW = 200; // 200ms

      // Envia 2 mensagens
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);

      // Aguarda janela de tempo passar
      await new Promise(resolve => setTimeout(resolve, 250));

      // Deve permitir 3 novas mensagens (timestamps antigos foram limpos)
      const result1 = sessionManager.checkRateLimit(userId);
      const result2 = sessionManager.checkRateLimit(userId);
      const result3 = sessionManager.checkRateLimit(userId);

      expect(result1.allowed).toBe(true);
      expect(result2.allowed).toBe(true);
      expect(result3.allowed).toBe(true);
    });

    it('Deve rastrear múltiplos usuários independentemente', () => {
      const user1 = 'user7';
      const user2 = 'user8';

      // User1 excede limite
      sessionManager.checkRateLimit(user1);
      sessionManager.checkRateLimit(user1);
      sessionManager.checkRateLimit(user1);
      const result1 = sessionManager.checkRateLimit(user1);

      // User2 deve poder enviar normalmente
      const result2 = sessionManager.checkRateLimit(user2);

      expect(result1.allowed).toBe(false);
      expect(result2.allowed).toBe(true);
    });
  });

  describe('clearRateLimit', () => {
    it('Deve limpar controles de rate limiting para um usuário', () => {
      const userId = 'user9';

      // Excede limite
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId);
      sessionManager.checkRateLimit(userId); // Bloqueia

      // Limpa rate limit
      sessionManager.clearRateLimit(userId);

      // Deve permitir novamente
      const result = sessionManager.checkRateLimit(userId);

      expect(result.allowed).toBe(true);
    });
  });

  describe('getRateLimitStats', () => {
    it('Deve retornar estatísticas corretas', () => {
      const user1 = 'user10';
      const user2 = 'user11';

      // User1 envia mensagens
      sessionManager.checkRateLimit(user1);
      sessionManager.checkRateLimit(user1);

      // User2 excede limite (bloqueia)
      sessionManager.checkRateLimit(user2);
      sessionManager.checkRateLimit(user2);
      sessionManager.checkRateLimit(user2);
      sessionManager.checkRateLimit(user2);

      const stats = sessionManager.getRateLimitStats();

      expect(stats.activeTimestamps).toBe(2); // 2 usuários com timestamps
      expect(stats.blockedUsers).toBe(1); // 1 bloqueado
      expect(stats.blockedUsersList).toContain(user2);
    });

    it('Deve retornar zero quando não há atividade', () => {
      const stats = sessionManager.getRateLimitStats();

      expect(stats.activeTimestamps).toBe(0);
      expect(stats.blockedUsers).toBe(0);
      expect(stats.blockedUsersList).toEqual([]);
    });
  });

  describe('Configurações de Rate Limit', () => {
    it('Deve ter configurações corretas por padrão', () => {
      expect(sessionManager.RATE_LIMIT_WINDOW).toBe(3000); // 3 segundos
      expect(sessionManager.MAX_MESSAGES_PER_WINDOW).toBe(3); // 3 mensagens
      expect(sessionManager.BLOCK_DURATION).toBe(60000); // 60 segundos (1 minuto)
    });
  });
});
