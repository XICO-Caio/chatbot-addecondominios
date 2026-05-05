/**
 * Testes de Validação de Escopo
 * 
 * Testa proteções contra perguntas fora do escopo do Xico Leva
 */

const ChatGPTService = require('../../src/services/ChatGPTService');

// Mock do OpenAI para não fazer chamadas reais
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn()
      }
    }
  }));
});

describe('Validação de Escopo - Proteção contra Perguntas Fora do Contexto', () => {
  let chatGPTService;

  beforeEach(() => {
    process.env.OPENAI_API_KEY = 'test-key';
    chatGPTService = new ChatGPTService();
  });

  afterEach(() => {
    if (chatGPTService.cleanupInterval) {
      clearInterval(chatGPTService.cleanupInterval);
    }
  });

  describe('Perguntas sobre Programação/Tecnologia', () => {
    test('deve bloquear pergunta sobre ReactJS', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'manda exemplo de um botão em ReactJS'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre JavaScript', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como fazer uma função em JavaScript?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre Python', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'me ensina Python básico'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pedido de código', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'me mostra um exemplo de código'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre HTML/CSS', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como centralizar uma div com CSS?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });
  });

  describe('Perguntas Híbridas (Xico + Outro Assunto)', () => {
    test('deve bloquear pergunta híbrida: pedido + ReactJS', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'cadê meu pedido? manda exemplo de um botão em ReactJS'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('hybrid_question');
      expect(validation.message).toContain('mistura assuntos');
    });

    test('deve bloquear pergunta híbrida: entrega + programação', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'qual o prazo de entrega? e como fazer isso em Python?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('hybrid_question');
    });

    test('deve bloquear pergunta híbrida: app + código', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'o app não abre, me mostra o código do botão de login'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('hybrid_question');
    });

    test('deve bloquear pergunta híbrida: pagamento + tutorial', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como pagar com pix? e me ensina a fazer uma API'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('hybrid_question');
    });
  });

  describe('Perguntas sobre Outros Serviços', () => {
    test('deve bloquear pergunta sobre iFood', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como funciona o iFood?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre Uber', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como funciona o Uber Eats?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre Rappi', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'onde baixar o app do Rappi?'
      );
      expect(validation.isValid).toBe(false);
      // Como contém "app", é detectado como híbrido
      expect(validation.reason).toBe('hybrid_question');
    });

    test('deve bloquear comparação com outros serviços', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'qual melhor: Xico ou iFood?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('hybrid_question');
      expect(validation.message).toContain('mistura assuntos');
    });
  });

  describe('Perguntas sobre Assuntos Gerais', () => {
    test('deve bloquear pergunta sobre receita', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como fazer bolo de chocolate?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre geografia', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'qual a capital da França?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre clima', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'qual a previsão do tempo para amanhã?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });

    test('deve bloquear pergunta sobre filme', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'qual o melhor filme da Netflix?'
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('out_of_scope');
    });
  });

  describe('Perguntas Válidas - Devem Passar', () => {
    test('deve permitir pergunta sobre pedido', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'cadê meu pedido?'
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBe(null);
    });

    test('deve permitir pergunta sobre entrega', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'qual o prazo de entrega?'
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBe(null);
    });

    test('deve permitir pergunta sobre pagamento', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como pagar com pix?'
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBe(null);
    });

    test('deve permitir pergunta sobre app', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'o app não está abrindo'
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBe(null);
    });

    test('deve permitir pergunta sobre conta', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'esqueci minha senha, como recupero?'
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBe(null);
    });

    test('deve permitir pergunta sobre lojista', () => {
      const validation = chatGPTService.validateScopeRelevance(
        'como faço para ser lojista no Xico?'
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBe(null);
    });
  });

  describe('Validação de Relevância de Resposta - Detecção de Conteúdo Fora do Escopo', () => {
    test('deve rejeitar resposta com código ReactJS', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'cadê meu pedido?',
        'Aqui está um exemplo de botão em React: function Button() { return <button onClick={handleClick}>Clique</button>; }'
      );
      expect(isValid).toBe(false);
    });

    test('deve rejeitar resposta com código JavaScript', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'qual o status do pedido?',
        'Use esse código: const pedido = { id: 123, status: "em andamento" };'
      );
      expect(isValid).toBe(false);
    });

    test('deve rejeitar resposta com HTML/CSS', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'como rastrear entrega?',
        'Use essa tag: <div className="tracking">Rastreamento</div>'
      );
      expect(isValid).toBe(false);
    });

    test('deve rejeitar resposta sobre programação', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'problema no app',
        'Você pode resolver isso com Python usando import requests'
      );
      expect(isValid).toBe(false);
    });

    test('deve aceitar resposta válida sobre pedido', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'cadê meu pedido?',
        'Seu pedido está em processamento. Você pode rastrear pelo app na seção "Meus Pedidos".'
      );
      expect(isValid).toBe(true);
    });

    test('deve aceitar resposta com admissão de desconhecimento', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'cadê meu pedido?',
        'Desculpe, não tenho essa informação específica. Por favor, fale com um atendente humano.'
      );
      expect(isValid).toBe(true);
    });

    test('deve rejeitar resposta genérica sem contexto do Xico', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'alguma pergunta qualquer',
        'Isso depende de vários fatores. Você pode tentar fazer de outra forma.'
      );
      expect(isValid).toBe(false);
    });

    test('deve aceitar resposta sobre múltiplos tópicos válidos', () => {
      const isValid = chatGPTService.validateResponseRelevance(
        'meu pedido está atrasado e não consigo pagar',
        'Seu pedido pode estar atrasado por questões de tráfego. Quanto ao pagamento, você pode usar PIX ou cartão.'
      );
      expect(isValid).toBe(true);
    });
  });
});
