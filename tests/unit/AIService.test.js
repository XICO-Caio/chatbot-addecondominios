const AIService = require('../../src/services/AIService');

describe('AIService', () => {
  describe('testConnection', () => {
    it('deve retornar IA não configurada quando chatGPT é null', async () => {
      const aiService = new AIService(null);
      
      const result = await aiService.testConnection();
      
      expect(result.available).toBe(false);
      expect(result.message).toContain('NÃO CONFIGURADA');
      expect(result.details.configured).toBe(false);
    });

    it('deve retornar IA disponível quando chatGPT responde corretamente', async () => {
      const mockChatGPT = {
        generateResponse: jest.fn().mockResolvedValue('OK')
      };
      
      const aiService = new AIService(mockChatGPT);
      
      const result = await aiService.testConnection();
      
      expect(result.available).toBe(true);
      expect(result.message).toContain('DISPONÍVEL');
      expect(result.details.configured).toBe(true);
      expect(result.details.response).toBe('OK');
      expect(mockChatGPT.generateResponse).toHaveBeenCalledWith(
        'teste',
        'test-user',
        'Responda apenas com: OK'
      );
    });

    it('deve retornar IA indisponível quando chatGPT retorna resposta vazia', async () => {
      const mockChatGPT = {
        generateResponse: jest.fn().mockResolvedValue('')
      };
      
      const aiService = new AIService(mockChatGPT);
      
      const result = await aiService.testConnection();
      
      expect(result.available).toBe(false);
      expect(result.message).toContain('INDISPONÍVEL');
      expect(result.details.configured).toBe(true);
      expect(result.details.emptyResponse).toBe(true);
    });

    it('deve retornar erro quando chatGPT lança exceção', async () => {
      const mockChatGPT = {
        generateResponse: jest.fn().mockRejectedValue(new Error('Network error'))
      };
      
      const aiService = new AIService(mockChatGPT);
      
      const result = await aiService.testConnection();
      
      expect(result.available).toBe(false);
      expect(result.message).toContain('COM ERRO');
      expect(result.message).toContain('Network error');
      expect(result.details.configured).toBe(true);
      expect(result.details.error).toBe('Network error');
      expect(result.details.errorType).toBe('Error');
    });
  });

  describe('isAvailable', () => {
    it('deve retornar false quando chatGPT é null', () => {
      const aiService = new AIService(null);
      expect(aiService.isAvailable()).toBe(false);
    });

    it('deve retornar true quando chatGPT está configurado', () => {
      const mockChatGPT = { generateResponse: jest.fn() };
      const aiService = new AIService(mockChatGPT);
      expect(aiService.isAvailable()).toBe(true);
    });
  });
});
