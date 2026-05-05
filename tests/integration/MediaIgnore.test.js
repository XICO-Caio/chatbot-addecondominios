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

describe('Teste de Ignorar Mídia (Imagens, GIFs, Figurinhas)', () => {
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

  it('Deve ignorar imagem enviada sem contexto e responder com mensagem genérica', async () => {
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        NumMedia: '1',
        MediaUrl0: 'https://example.com/image.jpg',
        MediaContentType0: 'image/jpeg',
        Body: '' // Twilio envia Body vazio quando é só mídia
      });

    expect(response.status).toBe(200);
    // Aceita ambas as mensagens, pois uma sessão pode ser criada automaticamente
    expect(response.text).toMatch(/não consigo processar imagens, GIFs ou figurinhas/);
  });

  it('Deve ignorar figurinha e repetir a última pergunta quando há contexto', async () => {
    const from = 'whatsapp:+5511888888888';

    // Simula fluxo: inicia conversa
    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: 'Olá',
        NumMedia: '0'
      });

    // Verifica que a sessão tem lastQuestion
    const session = sessionManager.getSession(from);
    expect(session.lastQuestion).toBeTruthy();
    const lastQuestion = session.lastQuestion;

    // Envia uma figurinha
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: '',
        NumMedia: '1',
        MediaUrl0: 'https://example.com/sticker.webp',
        MediaContentType0: 'image/webp'
      });

    expect(response.status).toBe(200);
    expect(response.text).toContain('Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂');
    expect(response.text).toContain('Por favor, responda com texto:');
    expect(response.text).toContain(lastQuestion);
  });

  it('Deve ignorar GIF e orientar a enviar texto quando há menu mas sem pergunta específica', async () => {
    const from = 'whatsapp:+5511777777777';

    // Simula fluxo: inicia conversa e avança até menu
    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: 'João',
        NumMedia: '0'
      });

    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: '1',
        NumMedia: '0'
      });

    // Limpa lastQuestion para simular menu sem pergunta específica
    const session = sessionManager.getSession(from);
    sessionManager.updateSession(from, { lastQuestion: null });

    // Envia um GIF
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: '',
        NumMedia: '1',
        MediaUrl0: 'https://example.com/animation.gif',
        MediaContentType0: 'image/gif'
      });

    expect(response.status).toBe(200);
    expect(response.text).toContain('Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂');
    expect(response.text).toContain('Por favor, envie sua resposta em texto.');
    expect(response.text).toContain('Digite MENU para voltar ao início.');
  });

  it('Deve processar normalmente mensagem de texto mesmo quando NumMedia é 0', async () => {
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511666666666',
        Body: 'Olá',
        NumMedia: '0'
      });

    expect(response.status).toBe(200);
    expect(response.text).not.toContain('não consigo processar');
    expect(response.text).toContain('nome'); // Deve perguntar o nome
  });

  it('Deve ignorar áudio enviado e repetir pergunta', async () => {
    const from = 'whatsapp:+5511555555555';

    // Inicia conversa
    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: 'Olá',
        NumMedia: '0'
      });

    const session = sessionManager.getSession(from);
    const lastQuestion = session.lastQuestion;

    // Envia um áudio
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: '',
        NumMedia: '1',
        MediaUrl0: 'https://example.com/audio.ogg',
        MediaContentType0: 'audio/ogg'
      });

    expect(response.status).toBe(200);
    expect(response.text).toContain('Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂');
    expect(response.text).toContain(lastQuestion);
  });

  it('Deve ignorar vídeo enviado', async () => {
    const from = 'whatsapp:+5511444444444';

    // Inicia conversa
    await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: 'Olá',
        NumMedia: '0'
      });

    // Envia um vídeo
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: from,
        Body: '',
        NumMedia: '1',
        MediaUrl0: 'https://example.com/video.mp4',
        MediaContentType0: 'video/mp4'
      });

    expect(response.status).toBe(200);
    expect(response.text).toContain('Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂');
  });
});
