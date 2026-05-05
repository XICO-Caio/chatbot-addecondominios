/**
 * Testes Unitários - ResponseGenerator
 * 
 * Valida geração de respostas formatadas
 */

const ResponseGenerator = require('../../src/services/ResponseGenerator');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('ResponseGenerator', () => {
  let responseGenerator;
  let conversationFlow;

  beforeEach(() => {
    const flowLoader = new ConversationFlowLoader();
    conversationFlow = flowLoader.load();
    responseGenerator = new ResponseGenerator(conversationFlow);
  });

  describe('getDeliveryResponse', () => {
    test('deve retornar resposta sobre prazo - cliente', () => {
      const response = responseGenerator.getDeliveryResponse('cliente', 'prazo');
      
      expect(response).toBeDefined();
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });

    test('deve retornar resposta sobre rastreamento - cliente', () => {
      const response = responseGenerator.getDeliveryResponse('cliente', 'rastrear');
      
      expect(response).toBeDefined();
      expect(response).toContain('rastrear');
    });

    test('deve retornar null para tipo inválido', () => {
      const response = responseGenerator.getDeliveryResponse('cliente', 'invalido');
      expect(response).toBeNull();
    });

    test('deve retornar null para perfil inválido', () => {
      const response = responseGenerator.getDeliveryResponse('invalido', 'prazo');
      expect(response).toBeNull();
    });
  });

  describe('getWelcomeMessage', () => {
    test('deve retornar mensagem de boas-vindas com nome', () => {
      const message = responseGenerator.getWelcomeMessage('João');
      
      expect(message).toBeDefined();
      expect(message).toContain('João');
      expect(message).toContain('perfil');
    });

    test('deve retornar mensagem de boas-vindas sem nome', () => {
      const message = responseGenerator.getWelcomeMessage();
      
      expect(message).toBeDefined();
      expect(message).toContain('nome');
    });
  });

  describe('formatCategoriesMenu', () => {
    test('deve formatar menu de categorias - cliente', () => {
      const categories = [
        { id: 1, name: 'Pedido', emoji: '📦' },
        { id: 2, name: 'Pagamento', emoji: '💳' }
      ];
      
      const menu = responseGenerator.formatCategoriesMenu('cliente', categories);
      
      expect(menu).toBeDefined();
      expect(menu).toContain('CLIENTE');
      expect(menu).toContain('📦');
      expect(menu).toContain('💳');
      expect(menu).toContain('1.');
      expect(menu).toContain('2.');
    });
  });

  describe('formatQuestionsMenu', () => {
    test('deve formatar menu de perguntas', () => {
      const category = {
        nome: '📦 PEDIDO',
        perguntas: [
          { question: 'Como rastrear?', answer: 'Resposta 1' },
          { question: 'Como cancelar?', answer: 'Resposta 2' }
        ]
      };
      
      const menu = responseGenerator.formatQuestionsMenu(category);
      
      expect(menu).toBeDefined();
      expect(menu).toContain('📦');
      expect(menu).toContain('Como rastrear?');
      expect(menu).toContain('Como cancelar?');
      expect(menu).toContain('1.');
      expect(menu).toContain('2.');
    });
  });

  describe('formatAnswerWithFeedback', () => {
    test('deve formatar resposta com opções de feedback', () => {
      const formatted = responseGenerator.formatAnswerWithFeedback(
        'Como rastrear?',
        'Use o app XicoLeva'
      );
      
      expect(formatted).toBeDefined();
      expect(formatted).toContain('Como rastrear?');
      expect(formatted).toContain('Use o app XicoLeva');
      expect(formatted).toContain('1.');
      expect(formatted).toContain('2.');
    });
  });

  describe('formatAIResponse', () => {
    test('deve formatar resposta da IA com opções', () => {
      const formatted = responseGenerator.formatAIResponse('Resposta gerada pela IA');
      
      expect(formatted).toBeDefined();
      expect(formatted).toContain('Resposta gerada pela IA');
      expect(formatted).toContain('1.');
      expect(formatted).toContain('2.');
    });
  });

  describe('formatTransferMessage', () => {
    test('deve formatar mensagem de transferência', () => {
      const message = responseGenerator.formatTransferMessage('SW-123');
      
      expect(message).toBeDefined();
      expect(message).toContain('SW-123');
      expect(message).toContain('atendente');
    });
  });

  describe('formatThankYouMessage', () => {
    test('deve retornar mensagem de agradecimento', () => {
      const message = responseGenerator.formatThankYouMessage();
      
      expect(message).toBeDefined();
      expect(message).toContain('Obrigado');
      expect(message).toContain('MENU');
    });
  });

  describe('formatInvalidOptionMessage', () => {
    test('deve retornar mensagem de opção inválida', () => {
      const message = responseGenerator.formatInvalidOptionMessage();
      
      expect(message).toBeDefined();
      expect(message.length).toBeGreaterThan(0);
    });
  });

  describe('formatMoreQuestionsMessage', () => {
    test('deve formatar mensagem de mais perguntas', () => {
      const categories = [
        { id: 1, name: 'Pedido', emoji: '📦' },
        { id: 2, name: 'Pagamento', emoji: '💳' }
      ];
      
      const message = responseGenerator.formatMoreQuestionsMessage('cliente', categories);
      
      expect(message).toBeDefined();
      expect(message).toContain('📦');
      expect(message).toContain('💳');
    });
  });

  describe('formatMissingDataMessage', () => {
    test('deve pedir nome quando falta', () => {
      const message = responseGenerator.formatMissingDataMessage(true, false);
      
      expect(message).toBeDefined();
      expect(message).toContain('nome');
    });

    test('deve pedir perfil quando falta', () => {
      const message = responseGenerator.formatMissingDataMessage(false, true, 'João');
      
      expect(message).toBeDefined();
      expect(message).toContain('João');
      expect(message).toContain('perfil');
    });
  });
});
