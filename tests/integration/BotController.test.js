/**
 * Testes de Integração - BotController
 * 
 * Valida fluxo completo do chatbot
 */

const BotController = require('../../src/controllers/BotController');
const SessionManager = require('../../src/managers/SessionManager');
const ProfileManager = require('../../src/managers/ProfileManager');
const QuestionHandler = require('../../src/handlers/QuestionHandler');
const KeywordDetector = require('../../src/utils/KeywordDetector');
const ResponseGenerator = require('../../src/services/ResponseGenerator');
const AIService = require('../../src/services/AIService');
const JiraService = require('../../src/services/JiraService');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('BotController - Fluxo Completo', () => {
  let botController;
  let sessionManager;
  let mockTwilioClient;

  beforeEach(() => {
    // Carregar configuração
    const flowLoader = new ConversationFlowLoader();
    const conversationFlow = flowLoader.load();

    // Inicializar managers e services
    sessionManager = new SessionManager();
    const profileManager = new ProfileManager(conversationFlow);
    const keywordDetector = new KeywordDetector(conversationFlow);
    const responseGenerator = new ResponseGenerator(conversationFlow);
    
    const mockChatGPT = { isAvailable: () => false };
    const aiService = new AIService(mockChatGPT);
    const jiraService = new JiraService('test@test.com', 'token');
    
    const questionHandler = new QuestionHandler(
      profileManager,
      keywordDetector,
      responseGenerator,
      aiService
    );

    // Mock Twilio Client
    mockTwilioClient = {
      messages: {
        create: jest.fn().mockResolvedValue({ sid: 'MSG123' })
      }
    };

    // Inicializar controller
    botController = new BotController({
      sessionManager,
      profileManager,
      questionHandler,
      keywordDetector,
      responseGenerator,
      jiraService,
      twilioClient: mockTwilioClient,
      attendantNumber: 'whatsapp:+5511943867389',
      handoffTemplateSid: 'HX123',
      twilioWhatsappNumber: 'whatsapp:+123456'
    });
  });

  describe('Fluxo de primeira interação', () => {
    const userId = 'whatsapp:+5511999999999';

    test('deve pedir nome na primeira mensagem', async () => {
      const response = await botController.processMessage(userId, 'Olá');
      
      expect(response).toBeDefined();
      expect(response).toContain('nome');
    });

    test('deve capturar nome e pedir perfil', async () => {
      await botController.processMessage(userId, 'Primeira msg');
      const response = await botController.processMessage(userId, 'João');
      
      expect(response).toContain('João');
      expect(response).toContain('perfil');
      expect(response).toContain('Cliente');
      expect(response).toContain('Entregador');
      expect(response).toContain('Lojista');
    });

    test('deve mostrar categorias após selecionar perfil', async () => {
      await botController.processMessage(userId, 'Primeira msg');
      await botController.processMessage(userId, 'Maria');
      const response = await botController.processMessage(userId, '1'); // Cliente
      
      expect(response).toContain('CLIENTE');
      expect(response).toContain('Pedido');
      expect(response).toContain('Pagamento');
    });
  });

  describe('Comando MENU', () => {
    test('deve resetar para menu principal', async () => {
      const userId = 'whatsapp:+5511999999999';
      
      // Setup inicial
      await botController.processMessage(userId, 'Primeira msg');
      await botController.processMessage(userId, 'Pedro');
      await botController.processMessage(userId, '1');
      
      // Comando MENU
      const response = await botController.processMessage(userId, 'menu');
      
      expect(response).toContain('Pedro');
      expect(response).toContain('perfil');
    });
  });

  describe('Comando SAIR', () => {
    test('deve encerrar sessão e limpar dados', async () => {
      const userId = 'whatsapp:+5511999999999';
      
      // Setup inicial
      await botController.processMessage(userId, 'Primeira msg');
      await botController.processMessage(userId, 'Carlos');
      
      // Comando SAIR
      const response = await botController.processMessage(userId, 'sair');
      
      expect(response).toContain('Até logo');
      expect(response).toContain('Carlos');
      expect(sessionManager.hasSession(userId)).toBe(false);
    });
  });

  describe('Atendimento humano', () => {
    test('deve ignorar mensagens do atendente', async () => {
      const attendantNumber = 'whatsapp:+5511943867389';
      const response = await botController.processMessage(attendantNumber, 'Teste');
      
      expect(response).toBeNull();
    });

    test('deve silenciar bot durante handoff', async () => {
      const userId = 'whatsapp:+5511999999999';
      const attendantNumber = 'whatsapp:+5511943867389';
      
      // Registrar handoff manualmente
      sessionManager.registerHandoff(attendantNumber, userId);
      
      const response = await botController.processMessage(userId, 'Mensagem durante handoff');
      
      expect(response).toBeNull();
    });

    test('comando MENU deve voltar ao bot durante handoff', async () => {
      const userId = 'whatsapp:+5511999999999';
      const attendantNumber = 'whatsapp:+5511943867389';
      
      // Setup
      await botController.processMessage(userId, 'Primeira msg');
      await botController.processMessage(userId, 'Ana');
      sessionManager.registerHandoff(attendantNumber, userId);
      
      // MENU durante handoff
      const response = await botController.processMessage(userId, 'menu');
      
      expect(response).toContain('Ana');
      expect(response).toContain('perfil');
      expect(sessionManager.getAttendantForClient(userId)).toBeNull();
    });

    test('comando SAIR deve encerrar durante handoff', async () => {
      const userId = 'whatsapp:+5511999999999';
      const attendantNumber = 'whatsapp:+5511943867389';
      
      // Setup
      await botController.processMessage(userId, 'Primeira msg');
      await botController.processMessage(userId, 'Roberto');
      sessionManager.registerHandoff(attendantNumber, userId);
      
      // SAIR durante handoff
      const response = await botController.processMessage(userId, 'sair');
      
      expect(response).toContain('Até logo');
      expect(sessionManager.hasSession(userId)).toBe(false);
      expect(sessionManager.getAttendantForClient(userId)).toBeNull();
    });
  });

  describe('Navegação por categorias e perguntas', () => {
    const userId = 'whatsapp:+5511999999999';

    test('deve mostrar perguntas ao selecionar categoria', async () => {
      // Setup
      await botController.processMessage(userId, 'Primeira msg');
      await botController.processMessage(userId, 'Lucia');
      await botController.processMessage(userId, '1'); // Cliente
      
      // Selecionar categoria
      const response = await botController.processMessage(userId, '1'); // Pedido
      
      expect(response).toBeDefined();
      expect(response).toContain('1.');
    });
  });

  describe('Estatísticas', () => {
    test('deve rastrear sessões corretamente', async () => {
      await botController.processMessage('user1', 'Olá');
      await botController.processMessage('user1', 'João');
      await botController.processMessage('user1', '1');
      
      await botController.processMessage('user2', 'Olá');
      await botController.processMessage('user2', 'Maria');
      await botController.processMessage('user2', '2');
      
      const stats = sessionManager.getStats();
      
      expect(stats.total).toBe(2);
      expect(stats.byProfile.cliente).toBe(1);
      expect(stats.byProfile.entregador).toBe(1);
    });
  });

  describe('Comando de Teste de IA', () => {
    test('deve retornar status da IA quando digitar xico-dev-teste-ia', async () => {
      const response = await botController.processMessage('user1', 'xico-dev-teste-ia');
      
      expect(response).toContain('TESTE DE IA');
      expect(response).toContain('Configurada:');
      expect(response).toContain('Conectividade:');
    });

    test('deve funcionar independente do menu atual', async () => {
      // Inicia conversa normal
      await botController.processMessage('user1', 'Olá');
      await botController.processMessage('user1', 'João');
      await botController.processMessage('user1', '1');
      
      // Testa IA em qualquer momento
      const response = await botController.processMessage('user1', 'xico-dev-teste-ia');
      
      expect(response).toContain('TESTE DE IA');
    });

    test('deve aceitar o comando case insensitive', async () => {
      const response1 = await botController.processMessage('user1', 'XICO-DEV-TESTE-IA');
      const response2 = await botController.processMessage('user2', 'xico-dev-teste-ia');
      const response3 = await botController.processMessage('user3', 'XiCo-DeV-TeStE-Ia');
      
      expect(response1).toContain('TESTE DE IA');
      expect(response2).toContain('TESTE DE IA');
      expect(response3).toContain('TESTE DE IA');
    });
  });
});
