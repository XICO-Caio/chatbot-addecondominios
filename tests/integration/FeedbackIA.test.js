/**
 * Teste de integração: Fluxo de Feedback da IA
 */
const BotController = require('../../src/controllers/BotController');
const SessionManager = require('../../src/managers/SessionManager');
const ProfileManager = require('../../src/managers/ProfileManager');
const QuestionHandler = require('../../src/handlers/QuestionHandler');
const KeywordDetector = require('../../src/utils/KeywordDetector');
const ResponseGenerator = require('../../src/services/ResponseGenerator');
const JiraService = require('../../src/services/JiraService');
const AIService = require('../../src/services/AIService');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('Teste de Integração: Feedback IA', () => {
  let botController;
  let sessionManager;
  const testUserId = 'whatsapp:+5511999999999';

  beforeEach(() => {
    const loader = new ConversationFlowLoader();
    const flow = loader.load();
    sessionManager = new SessionManager();
    const profileManager = new ProfileManager(flow);
    const keywordDetector = new KeywordDetector(flow);
    const responseGenerator = new ResponseGenerator(flow);
    const aiService = new AIService({
      generateResponse: jest.fn().mockResolvedValue('Resposta da IA simulada.')
    });
    const jiraService = new JiraService(
      'https://test.atlassian.net',
      'test@test.com',
      'test-token',
      'TEST'
    );
    const questionHandler = new QuestionHandler(
      profileManager,
      keywordDetector,
      responseGenerator,
      aiService
    );

    const mockTwilioClient = {
      messages: {
        create: jest.fn().mockResolvedValue({ sid: 'MOCK_SID' })
      }
    };

    botController = new BotController({
      sessionManager,
      profileManager,
      questionHandler,
      keywordDetector,
      responseGenerator,
      jiraService,
      twilioClient: mockTwilioClient,
      attendantNumber: 'whatsapp:+5511888888888',
      handoffTemplateSid: 'TEMPLATE_SID',
      twilioWhatsappNumber: 'whatsapp:+14155238886'
    });
  });

  describe('Validação das opções do menu feedback_ia', () => {
    test('Opção 1: Sim, obrigado! - deve permitir fazer outra pergunta com IA', async () => {
      // Setup: Simula que usuário já respondeu à IA
      sessionManager.updateSession(testUserId, {
        clientName: 'João',
        profile: 'cliente',
        menu: 'feedback_ia',
        aiMode: true,
        lastQuestion: 'Como rastrear pedido?'
      });

      // Opção 1: Sim, obrigado!
      const response = await botController.processMessage(testUserId, '1');

      expect(response.toLowerCase()).toContain('modo ia');
      expect(response).toContain('Faça sua próxima pergunta');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('awaiting_ai_question');
      expect(session.lastQuestion).toBe(null);
    });

    test('Opção 2: Dúvida resolvida - deve manter no modo IA', async () => {
      sessionManager.updateSession(testUserId, {
        clientName: 'João',
        profile: 'cliente',
        menu: 'feedback_ia',
        aiMode: true,
        lastQuestion: 'Como rastrear pedido?'
      });

      // Opção 2: Dúvida resolvida
      const response = await botController.processMessage(testUserId, '2');

      expect(response).toContain('Que bom que conseguimos ajudar');
      expect(response).toContain('Modo IA ainda ativo');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('awaiting_ai_question');
    });

    test('Opção 3: Falar com atendente - deve redirecionar para atendimento humano', async () => {
      sessionManager.updateSession(testUserId, {
        clientName: 'João',
        profile: 'cliente',
        menu: 'feedback_ia',
        aiMode: true,
        lastQuestion: 'Como rastrear pedido?'
      });

      // Opção 3: Falar com atendente
      const response = await botController.processMessage(testUserId, '3');

      expect(response.toLowerCase()).toContain('atendente');
      expect(response).toContain('descreva');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('aguardando_descricao');
      expect(session.aiMode).toBe(false);
    });

    test('Opção 0: Voltar às categorias - deve retornar ao menu de categorias', async () => {
      sessionManager.updateSession(testUserId, {
        clientName: 'João',
        profile: 'cliente',
        menu: 'feedback_ia',
        aiMode: true,
        lastQuestion: 'Como rastrear pedido?'
      });

      // Opção 0: Voltar às categorias
      const response = await botController.processMessage(testUserId, '0');

      expect(response).toContain('Escolha uma categoria');
      expect(response).toContain('📦');
      expect(response).toContain('💳');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('categories');
      expect(session.aiMode).toBe(false);
      expect(session.lastQuestion).toBe(null);
    });

    test('Opção 0 deve voltar às categorias (e não redirecionar para atendente)', async () => {
      sessionManager.updateSession(testUserId, {
        clientName: 'João',
        profile: 'cliente',
        menu: 'feedback_ia',
        aiMode: true,
        lastQuestion: 'Como visualizar pagamentos?'
      });

      // Opção 0: Voltar às categorias
      const response = await botController.processMessage(testUserId, '0');

      // NÃO deve conter mensagens de atendente
      expect(response).not.toContain('atendentes');
      expect(response).not.toContain('aguardando_descricao');

      // DEVE conter menu de categorias
      expect(response).toContain('Escolha uma categoria');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('categories'); // NÃO 'aguardando_descricao'
      expect(session.aiMode).toBe(false);
    });

    test('Palavras-chave "voltar" devem levar às categorias, não ao atendente', async () => {
      sessionManager.updateSession(testUserId, {
        clientName: 'João',
        profile: 'cliente',
        menu: 'feedback_ia',
        aiMode: true,
        lastQuestion: 'Dúvida sobre pagamentos'
      });

      // Digita "voltar"
      const response = await botController.processMessage(testUserId, 'voltar');

      expect(response).not.toContain('atendentes');
      expect(response).toContain('Escolha uma categoria');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('categories');
    });
  });

  describe('Fluxo completo com IA', () => {
    test('Fluxo: Nome -> Perfil -> Pergunta IA -> Voltar categorias (opção 3)', async () => {
      // 1. Primeira interação
      let response = await botController.processMessage(testUserId, 'Olá');
      expect(response).toContain('nome');

      // 2. Informar nome
      response = await botController.processMessage(testUserId, 'João');
      expect(response).toContain('perfil');

      // 3. Escolher perfil Cliente
      response = await botController.processMessage(testUserId, '1');
      expect(response).toContain('categoria');

      // 4. Escolher opção x (Pergunta livre com IA)
      response = await botController.processMessage(testUserId, 'x');
      expect(response.toLowerCase()).toContain('modo ia');

      // 5. Fazer pergunta
      response = await botController.processMessage(testUserId, 'Como visualizar meus pagamentos?');
      expect(response).toContain('Resposta');
      expect(response).toContain('O que deseja fazer?');

      // 6. Escolher opção 0 (Voltar às categorias)
      response = await botController.processMessage(testUserId, '0');
      
      // Valida que voltou às categorias e NÃO foi para atendente
      expect(response).toContain('Escolha uma categoria');
      expect(response).toContain('📦');
      expect(response).not.toContain('atendentes');
      expect(response).not.toContain('descreva em poucas palavras');

      const session = sessionManager.getSession(testUserId);
      expect(session.menu).toBe('categories');
      expect(session.aiMode).toBe(false);
    });
  });
});
