const request = require('supertest');
const express = require('express');
const twilio = require('twilio');
const BotController = require('../../src/controllers/BotController');
const SessionManager = require('../../src/managers/SessionManager');
const ProfileManager = require('../../src/managers/ProfileManager');
const KeywordDetector = require('../../src/utils/KeywordDetector');
const ResponseGenerator = require('../../src/services/ResponseGenerator');
const QuestionHandler = require('../../src/handlers/QuestionHandler');
const AIService = require('../../src/services/AIService');
const JiraService = require('../../src/services/JiraService');
const ConversationFlowLoader = require('../../src/utils/ConversationFlowLoader');

describe('Rate Limiting - Teste de Integração', () => {
  let app;
  let sessionManager;
  let botController;

  beforeEach(() => {
    // Inicializar componentes
    const flowLoader = new ConversationFlowLoader();
    const conversationFlow = flowLoader.load();

    const twilioClient = {
      messages: {
        create: jest.fn().mockResolvedValue({ sid: 'test-sid' })
      }
    };

    const aiService = new AIService(null);
    const jiraService = new JiraService(null, null);

    sessionManager = new SessionManager();
    // Configurações mais rápidas para testes
    sessionManager.RATE_LIMIT_WINDOW = 1000; // 1 segundo
    sessionManager.MAX_MESSAGES_PER_WINDOW = 2; // 2 mensagens
    sessionManager.BLOCK_DURATION = 3000; // 3 segundos para testes mais rápidos

    const profileManager = new ProfileManager(conversationFlow);
    const keywordDetector = new KeywordDetector(conversationFlow);
    const responseGenerator = new ResponseGenerator(conversationFlow);
    const questionHandler = new QuestionHandler(
      profileManager,
      keywordDetector,
      responseGenerator,
      aiService
    );

    botController = new BotController({
      sessionManager,
      profileManager,
      questionHandler,
      keywordDetector,
      responseGenerator,
      jiraService,
      twilioClient,
      attendantNumber: 'whatsapp:+5511999999999',
      handoffTemplateSid: 'HX123',
      twilioWhatsappNumber: 'whatsapp:+14155238886'
    });

    // Configurar Express
    app = express();
    app.use(express.urlencoded({ extended: false }));

    app.post('/whatsapp', async (req, res) => {
      try {
        const from = req.body.From || 'unknown';
        const incomingMsg = req.body.Body ? req.body.Body.trim() : '';
        
        // Verifica rate limiting
        const rateLimitCheck = sessionManager.checkRateLimit(from);
        
        if (!rateLimitCheck.allowed) {
          const twiml = new twilio.twiml.MessagingResponse();
          
          // Se foi desbloqueado mas precisa resetar sessão
          if (rateLimitCheck.resetSession) {
            sessionManager.resetSession(from, []);
            // Marca firstInteraction como false pois já estamos mostrando a mensagem de boas-vindas
            sessionManager.updateSession(from, { 
              firstInteraction: false,
              lastQuestion: 'Qual é o seu nome?'
            });
            const welcomeMsg = rateLimitCheck.message + '\\n\\n━━━━━━━━━━━━━━━━━━━━\\n\\n' + 
                              conversationFlow.messages.welcome;
            twiml.message(welcomeMsg);
          } else {
            twiml.message(rateLimitCheck.message);
          }
          
          res.writeHead(200, { 'Content-Type': 'text/xml' });
          res.end(twiml.toString());
          return;
        }
        
        // Verifica se a mensagem contém mídia
        const hasMedia = req.body.NumMedia && parseInt(req.body.NumMedia) > 0;
        
        let responseMsg;
        
        if (hasMedia) {
          const session = sessionManager.getSession(from);
          
          if (session && session.lastQuestion) {
            responseMsg = `Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂\n\nPor favor, responda com texto:\n\n${session.lastQuestion}`;
          } else if (session && session.menu) {
            responseMsg = 'Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂\n\nPor favor, envie sua resposta em texto.\n\nDigite MENU para voltar ao início.';
          } else {
            responseMsg = 'Olá! Não consigo processar imagens, GIFs ou figurinhas. 🙂\n\nPor favor, envie uma mensagem de texto para começarmos.';
          }
        } else {
          responseMsg = await botController.processMessage(from, incomingMsg);
        }
        
        const twiml = new twilio.twiml.MessagingResponse();
        
        if (responseMsg) {
          twiml.message(responseMsg);
        }
        
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());
        
      } catch (error) {
        const twiml = new twilio.twiml.MessagingResponse();
        twiml.message('Desculpe, ocorreu um erro. Por favor, tente novamente ou digite MENU.');
        
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());
      }
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('Deve permitir mensagens dentro do limite', async () => {
    const from = 'whatsapp:+5511111111111';

    // Primeira mensagem
    const response1 = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: 'Olá',
        NumMedia: '0'
      });

    expect(response1.status).toBe(200);
    expect(response1.text).not.toContain('muito rápido');

    // Segunda mensagem (ainda dentro do limite)
    const response2 = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: 'João',
        NumMedia: '0'
      });

    expect(response2.status).toBe(200);
    expect(response2.text).not.toContain('muito rápido');
  });

  it('Deve bloquear ao exceder limite de mensagens', async () => {
    const from = 'whatsapp:+5511222222222';

    // Envia 2 mensagens (limite)
    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: 'Msg1', NumMedia: '0' });

    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: 'Msg2', NumMedia: '0' });

    // 3ª mensagem deve ser bloqueada
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: 'Msg3', NumMedia: '0' });

    expect(response.status).toBe(200);
    expect(response.text).toContain('BLOQUEADO');
    expect(response.text).toContain('Aguarde');
  });

  it('Deve manter bloqueio durante período definido', async () => {
    const from = 'whatsapp:+5511333333333';

    // Excede limite
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '1', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '2', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '3', NumMedia: '0' });

    // Tenta enviar novamente (ainda bloqueado)
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: '4', NumMedia: '0' });

    expect(response.status).toBe(200);
    expect(response.text).toContain('Aguarde');
    expect(response.text).toContain('bloqueado');
  });

  it('Deve desbloquear após período de bloqueio', async () => {
    const from = 'whatsapp:+5511444444444';

    // Excede limite
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '1', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '2', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '3', NumMedia: '0' });

    // Aguarda período de bloqueio (3 segundos no teste)
    await new Promise(resolve => setTimeout(resolve, 3100));

    // Deve resetar sessão e enviar mensagem de boas-vindas
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: 'Nova mensagem', NumMedia: '0' });

    expect(response.status).toBe(200);
    expect(response.text).toContain('Bloqueio removido');
    expect(response.text).toContain('Bem-vindo');
  }, 10000); // Timeout maior para este teste

  it('Deve rastrear usuários independentemente', async () => {
    const user1 = 'whatsapp:+5511555555555';
    const user2 = 'whatsapp:+5511666666666';

    // User1 excede limite
    await request(app).post('/whatsapp').type('form').send({ From: user1, Body: '1', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: user1, Body: '2', NumMedia: '0' });
    const response1 = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: user1, Body: '3', NumMedia: '0' });

    // User2 deve funcionar normalmente
    const response2 = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: user2, Body: 'Olá', NumMedia: '0' });

    expect(response1.text).toContain('BLOQUEADO');
    expect(response2.text).not.toContain('BLOQUEADO');
  });

  it('Deve permitir mensagens após janela de tempo passar', async () => {
    const from = 'whatsapp:+5511777777777';

    // Envia 2 mensagens
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '1', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '2', NumMedia: '0' });

    // Aguarda janela passar (1 segundo no teste)
    await new Promise(resolve => setTimeout(resolve, 1100));

    // Deve permitir mais 2 mensagens
    const response1 = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: '3', NumMedia: '0' });

    const response2 = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: '4', NumMedia: '0' });

    expect(response1.text).not.toContain('BLOQUEADO');
    expect(response2.text).not.toContain('BLOQUEADO');
  }, 10000); // Timeout maior

  it('Deve mostrar tempo de espera correto na mensagem', async () => {
    const from = 'whatsapp:+5511888888888';

    // Excede limite
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '1', NumMedia: '0' });
    await request(app).post('/whatsapp').type('form').send({ From: from, Body: '2', NumMedia: '0' });
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({ From: from, Body: '3', NumMedia: '0' });

    expect(response.text).toMatch(/\d+ segundo/);
  });
});
