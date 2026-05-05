/**
 * Testes Unitários - QuestionHandler
 * 
 * Valida processamento de perguntas
 */

const QuestionHandler = require('../../src/handlers/QuestionHandler');
const ProfileManager = require('../../src/managers/ProfileManager');
const KeywordDetector = require('../../src/utils/KeywordDetector');
const ResponseGenerator = require('../../src/services/ResponseGenerator');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('QuestionHandler', () => {
  let questionHandler;
  let profileManager;
  let keywordDetector;
  let responseGenerator;
  let conversationFlow;

  beforeEach(() => {
    const flowLoader = new ConversationFlowLoader();
    conversationFlow = flowLoader.load();
    
    profileManager = new ProfileManager(conversationFlow);
    keywordDetector = new KeywordDetector(conversationFlow);
    responseGenerator = new ResponseGenerator(conversationFlow);
    
    const mockAiService = {
      isAvailable: () => false,
      generateResponse: jest.fn()
    };
    
    questionHandler = new QuestionHandler(
      profileManager,
      keywordDetector,
      responseGenerator,
      mockAiService
    );
  });

  describe('handleDeliveryQuestion', () => {
    test('deve retornar resposta sobre prazo de entrega', () => {
      const response = questionHandler.handleDeliveryQuestion(
        'quanto tempo demora a entrega',
        'cliente'
      );
      
      expect(response).toBeDefined();
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });

    test('deve retornar resposta sobre rastreamento', () => {
      const response = questionHandler.handleDeliveryQuestion(
        'como rastrear meu pedido',
        'cliente'
      );
      
      expect(response).toBeDefined();
      expect(response).toContain('rastrear');
    });

    test('deve retornar null para pergunta não relacionada', () => {
      const response = questionHandler.handleDeliveryQuestion(
        'qual seu nome',
        'cliente'
      );
      
      expect(response).toBeNull();
    });
  });

  describe('getQuestionAnswer', () => {
    test('deve retornar resposta de pergunta específica', () => {
      const answer = questionHandler.getQuestionAnswer('cliente', 1, 1);
      
      expect(answer).toBeDefined();
      expect(answer).toHaveProperty('question');
      expect(answer).toHaveProperty('answer');
    });

    test('deve retornar null para categoria inválida', () => {
      const answer = questionHandler.getQuestionAnswer('cliente', 99, 1);
      expect(answer).toBeNull();
    });

    test('deve retornar null para número de pergunta inválido', () => {
      const answer = questionHandler.getQuestionAnswer('cliente', 1, 999);
      expect(answer).toBeNull();
    });
  });

  describe('detectQuestionCategory', () => {
    test('deve detectar categoria de pergunta - cliente', () => {
      const category = questionHandler.detectQuestionCategory(
        'como rastrear meu pedido',
        'cliente'
      );
      
      expect(category).toBe(1); // Categoria Pedido
    });

    test('deve retornar null para pergunta sem categoria clara', () => {
      const category = questionHandler.detectQuestionCategory(
        'teste aleatório',
        'cliente'
      );
      
      expect(category).toBeNull();
    });
  });

  describe('validateSessionData', () => {
    test('deve identificar falta de nome', () => {
      const session = {
        clientName: null,
        profile: 'cliente'
      };
      
      const result = questionHandler.validateSessionData(session);
      
      expect(result.needsName).toBe(true);
      expect(result.needsProfile).toBe(false);
      expect(result.message).toBeDefined();
    });

    test('deve identificar falta de perfil', () => {
      const session = {
        clientName: 'João',
        profile: null
      };
      
      const result = questionHandler.validateSessionData(session);
      
      expect(result.needsName).toBe(false);
      expect(result.needsProfile).toBe(true);
      expect(result.message).toBeDefined();
    });

    test('deve retornar null quando tem todos os dados', () => {
      const session = {
        clientName: 'João',
        profile: 'cliente'
      };
      
      const result = questionHandler.validateSessionData(session);
      
      expect(result.needsName).toBe(false);
      expect(result.needsProfile).toBe(false);
      expect(result.message).toBeNull();
    });
  });
});
