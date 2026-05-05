/**
 * Testes Unitários - ProfileManager
 * 
 * Valida gerenciamento de perfis e categorias
 */

const ProfileManager = require('../../src/managers/ProfileManager');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('ProfileManager', () => {
  let profileManager;
  let conversationFlow;

  beforeEach(() => {
    const flowLoader = new ConversationFlowLoader();
    conversationFlow = flowLoader.load();
    profileManager = new ProfileManager(conversationFlow);
  });

  describe('getProfile', () => {
    test('deve retornar perfil de cliente', () => {
      const profile = profileManager.getProfile('cliente');
      
      expect(profile).toBeDefined();
      expect(profile.name).toBe('Cliente');
      expect(profile.emoji).toBe('👤');
      expect(profile.categories).toBeDefined();
      expect(profile.categories.length).toBeGreaterThan(0);
    });

    test('deve retornar perfil de entregador', () => {
      const profile = profileManager.getProfile('entregador');
      
      expect(profile).toBeDefined();
      expect(profile.name).toBe('Entregador');
      expect(profile.emoji).toBe('🚴');
    });

    test('deve retornar perfil de lojista', () => {
      const profile = profileManager.getProfile('lojista');
      
      expect(profile).toBeDefined();
      expect(profile.name).toBe('Lojista');
      expect(profile.emoji).toBe('🏪');
    });

    test('deve retornar null para perfil inválido', () => {
      const profile = profileManager.getProfile('invalido');
      expect(profile).toBeNull();
    });
  });

  describe('getCategories', () => {
    test('deve retornar categorias do cliente', () => {
      const categories = profileManager.getCategories('cliente');
      
      expect(categories).toBeDefined();
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBe(4);
      expect(categories[0]).toHaveProperty('id');
      expect(categories[0]).toHaveProperty('name');
      expect(categories[0]).toHaveProperty('emoji');
    });

    test('deve retornar array vazio para perfil inválido', () => {
      const categories = profileManager.getCategories('invalido');
      expect(categories).toEqual([]);
    });
  });

  describe('getFormattedCategories', () => {
    test('deve retornar categorias formatadas com perguntas', () => {
      const formatted = profileManager.getFormattedCategories('cliente');
      
      expect(formatted).toBeDefined();
      expect(formatted.length).toBe(4);
      expect(formatted[0]).toHaveProperty('nome');
      expect(formatted[0]).toHaveProperty('perguntas');
      expect(Array.isArray(formatted[0].perguntas)).toBe(true);
    });

    test('perguntas devem ter formato correto', () => {
      const formatted = profileManager.getFormattedCategories('cliente');
      const firstQuestion = formatted[0].perguntas[0];
      
      expect(firstQuestion).toHaveProperty('key');
      expect(firstQuestion).toHaveProperty('question');
      expect(firstQuestion).toHaveProperty('answer');
    });
  });

  describe('getSystemPrompt', () => {
    test('deve retornar system prompt para cliente', () => {
      const prompt = profileManager.getSystemPrompt('cliente');
      
      expect(prompt).toBeDefined();
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(0);
    });

    test('deve retornar prompt padrão para perfil inválido', () => {
      const prompt = profileManager.getSystemPrompt('invalido');
      
      expect(prompt).toBeDefined();
      expect(typeof prompt).toBe('string');
    });
  });

  describe('getQuestions', () => {
    test('deve retornar todas as perguntas de um perfil', () => {
      const questions = profileManager.getQuestions('cliente');
      
      expect(questions).toBeDefined();
      expect(Array.isArray(questions)).toBe(true);
      expect(questions.length).toBeGreaterThan(0);
      expect(questions[0]).toHaveProperty('key');
      expect(questions[0]).toHaveProperty('question');
      expect(questions[0]).toHaveProperty('answer');
    });
  });

  describe('integração com ConversationFlow', () => {
    test('todos os perfis devem ter categorias', () => {
      const profiles = ['cliente', 'entregador', 'lojista'];
      
      profiles.forEach(profileId => {
        const categories = profileManager.getCategories(profileId);
        expect(categories.length).toBeGreaterThan(0);
      });
    });

    test('todas as categorias devem ter perguntas', () => {
      const profiles = ['cliente', 'entregador', 'lojista'];
      
      profiles.forEach(profileId => {
        const formatted = profileManager.getFormattedCategories(profileId);
        formatted.forEach(category => {
          expect(category.perguntas.length).toBeGreaterThan(0);
        });
      });
    });
  });
});
