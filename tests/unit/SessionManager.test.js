/**
 * Testes Unitários - SessionManager
 * 
 * Valida gerenciamento de sessões de usuários
 */

const SessionManager = require('../../src/managers/SessionManager');

describe('SessionManager', () => {
  let sessionManager;

  beforeEach(() => {
    sessionManager = new SessionManager();
  });

  describe('getSession', () => {
    test('deve criar nova sessão para usuário novo', () => {
      const userId = 'whatsapp:+5511999999999';
      const session = sessionManager.getSession(userId);

      expect(session).toBeDefined();
      expect(session.menu).toBe('welcome');
      expect(session.profile).toBeNull();
      expect(session.clientName).toBeNull();
      expect(session.firstInteraction).toBe(true);
    });

    test('deve retornar sessão existente para usuário conhecido', () => {
      const userId = 'whatsapp:+5511999999999';
      const session1 = sessionManager.getSession(userId);
      session1.clientName = 'João';
      
      const session2 = sessionManager.getSession(userId);
      
      expect(session2.clientName).toBe('João');
      expect(session1).toBe(session2); // Mesma referência
    });
  });

  describe('updateSession', () => {
    test('deve atualizar campos da sessão', () => {
      const userId = 'whatsapp:+5511999999999';
      sessionManager.updateSession(userId, {
        clientName: 'Maria',
        profile: 'cliente',
        menu: 'categories'
      });

      const session = sessionManager.getSession(userId);
      expect(session.clientName).toBe('Maria');
      expect(session.profile).toBe('cliente');
      expect(session.menu).toBe('categories');
    });
  });

  describe('resetSession', () => {
    test('deve resetar sessão mantendo campos especificados', () => {
      const userId = 'whatsapp:+5511999999999';
      sessionManager.updateSession(userId, {
        clientName: 'Pedro',
        profile: 'entregador',
        category: 2,
        menu: 'questions'
      });

      sessionManager.resetSession(userId, ['clientName']);

      const session = sessionManager.getSession(userId);
      expect(session.clientName).toBe('Pedro');
      expect(session.profile).toBeNull();
      expect(session.category).toBeNull();
      expect(session.menu).toBe('welcome');
    });
  });

  describe('deleteSession', () => {
    test('deve deletar sessão completamente', () => {
      const userId = 'whatsapp:+5511999999999';
      sessionManager.getSession(userId);
      
      sessionManager.deleteSession(userId);
      
      expect(sessionManager.hasSession(userId)).toBe(false);
    });
  });

  describe('handoffs', () => {
    test('deve registrar handoff corretamente', () => {
      const attendant = 'whatsapp:+5511943867389';
      const client = 'whatsapp:+5511999999999';
      
      sessionManager.registerHandoff(attendant, client);
      
      const result = sessionManager.getAttendantForClient(client);
      expect(result).toBe(attendant);
    });

    test('deve remover handoff', () => {
      const attendant = 'whatsapp:+5511943867389';
      const client = 'whatsapp:+5511999999999';
      
      sessionManager.registerHandoff(attendant, client);
      sessionManager.removeHandoff(attendant);
      
      const result = sessionManager.getAttendantForClient(client);
      expect(result).toBeNull();
    });

    test('deve retornar null para cliente sem atendente', () => {
      const client = 'whatsapp:+5511999999999';
      const result = sessionManager.getAttendantForClient(client);
      expect(result).toBeNull();
    });
  });

  describe('getStats', () => {
    test('deve retornar estatísticas corretas', () => {
      sessionManager.updateSession('user1', { profile: 'cliente' });
      sessionManager.updateSession('user2', { profile: 'cliente' });
      sessionManager.updateSession('user3', { profile: 'entregador' });
      sessionManager.registerHandoff('attendant1', 'user1');

      const stats = sessionManager.getStats();
      
      expect(stats.total).toBe(3);
      expect(stats.byProfile.cliente).toBe(2);
      expect(stats.byProfile.entregador).toBe(1);
      expect(stats.byProfile.lojista).toBe(0);
      expect(stats.activeHandoffs).toBe(1);
    });
  });
});
