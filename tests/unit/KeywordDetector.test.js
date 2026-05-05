/**
 * Testes Unitários - KeywordDetector
 * 
 * Valida detecção de keywords e categorias
 */

const KeywordDetector = require('../../src/utils/KeywordDetector');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('KeywordDetector', () => {
  let keywordDetector;
  let conversationFlow;

  beforeEach(() => {
    const flowLoader = new ConversationFlowLoader();
    conversationFlow = flowLoader.load();
    keywordDetector = new KeywordDetector(conversationFlow);
  });

  describe('isFreestyleQuestion', () => {
    test('deve detectar pergunta com palavra-chave', () => {
      expect(keywordDetector.isFreestyleQuestion('Como funciona o pagamento?')).toBe(true);
      expect(keywordDetector.isFreestyleQuestion('Qual é o prazo de entrega?')).toBe(true);
      expect(keywordDetector.isFreestyleQuestion('Onde está meu pedido?')).toBe(true);
    });

    test('deve detectar pergunta com ?', () => {
      expect(keywordDetector.isFreestyleQuestion('Você aceita PIX?')).toBe(true);
    });

    test('deve detectar mensagem longa com keywords', () => {
      expect(keywordDetector.isFreestyleQuestion('preciso cancelar meu pedido urgente')).toBe(true);
    });

    test('não deve detectar número como pergunta', () => {
      expect(keywordDetector.isFreestyleQuestion('1')).toBe(false);
      expect(keywordDetector.isFreestyleQuestion('42')).toBe(false);
    });

    test('não deve detectar comando como pergunta', () => {
      expect(keywordDetector.isFreestyleQuestion('menu')).toBe(false);
      expect(keywordDetector.isFreestyleQuestion('MENU')).toBe(false);
      expect(keywordDetector.isFreestyleQuestion('sair')).toBe(false);
    });

    test('não deve detectar mensagem muito curta', () => {
      expect(keywordDetector.isFreestyleQuestion('oi')).toBe(false);
    });
  });

  describe('hasMoreQuestionsIntent', () => {
    test('deve detectar intenção de mais perguntas', () => {
      expect(keywordDetector.hasMoreQuestionsIntent('tenho mais uma pergunta')).toBe(true);
      expect(keywordDetector.hasMoreQuestionsIntent('outra dúvida')).toBe(true);
      expect(keywordDetector.hasMoreQuestionsIntent('preciso tirar mais uma dúvida')).toBe(true);
    });

    test('não deve detectar em mensagens normais', () => {
      expect(keywordDetector.hasMoreQuestionsIntent('olá')).toBe(false);
      expect(keywordDetector.hasMoreQuestionsIntent('obrigado')).toBe(false);
    });
  });

  describe('detectCategory', () => {
    test('deve detectar categoria por keywords - cliente', () => {
      const categoria1 = keywordDetector.detectCategory('rastrear meu pedido', 'cliente');
      expect(categoria1).toBe(1); // Categoria Pedido

      const categoria2 = keywordDetector.detectCategory('forma de pagamento', 'cliente');
      expect(categoria2).toBe(2); // Categoria Pagamento
    });

    test('deve detectar categoria por keywords - entregador', () => {
      const categoria1 = keywordDetector.detectCategory('prazo de entrega', 'entregador');
      expect(categoria1).toBe(1); // Categoria Entrega

      const categoria2 = keywordDetector.detectCategory('como ganhar mais', 'entregador');
      expect(categoria2).toBe(2); // Categoria Ganhos
    });

    test('deve retornar null para mensagem sem categoria', () => {
      const result = keywordDetector.detectCategory('teste aleatório', 'cliente');
      expect(result).toBeNull();
    });

    test('deve retornar null para perfil inválido', () => {
      const result = keywordDetector.detectCategory('rastrear pedido', 'invalido');
      expect(result).toBeNull();
    });
  });

  describe('detectDeliveryQuestion', () => {
    test('deve detectar pergunta sobre prazo', () => {
      expect(keywordDetector.detectDeliveryQuestion('quanto tempo demora a entrega')).toBe('prazo');
      expect(keywordDetector.detectDeliveryQuestion('qual é o prazo')).toBe('prazo');
    });

    test('deve detectar pergunta sobre rastreamento', () => {
      expect(keywordDetector.detectDeliveryQuestion('rastrear meu pedido')).toBe('rastrear');
      expect(keywordDetector.detectDeliveryQuestion('onde está minha entrega')).toBe('rastrear');
    });

    test('deve detectar pergunta sobre motivo de atraso', () => {
      expect(keywordDetector.detectDeliveryQuestion('por que demora tanto')).toBe('motivo');
    });

    test('deve retornar null para pergunta não relacionada', () => {
      expect(keywordDetector.detectDeliveryQuestion('qual seu nome')).toBeNull();
    });
  });
});
