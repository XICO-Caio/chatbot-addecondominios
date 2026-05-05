require('dotenv').config();

const express = require('express');
const twilio = require('twilio');

// Importar classes do projeto
const ConversationFlowLoader = require('./src/utils/ConversationFlowLoader');
const ProfileManager = require('./src/managers/ProfileManager');
const SessionManager = require('./src/managers/SessionManager');
const KeywordDetector = require('./src/utils/KeywordDetector');
const ResponseGenerator = require('./src/services/ResponseGenerator');
const AIService = require('./src/services/AIService');
const JiraService = require('./src/services/JiraService');
const QuestionHandler = require('./src/handlers/QuestionHandler');
const BotController = require('./src/controllers/BotController');
const ChatGPTService = require('./src/services/ChatGPTService');
const HealthMonitor = require('./src/utils/HealthMonitor');

// ============================================
// INICIALIZAÇÃO
// ============================================

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Carregar configuração
const flowLoader = new ConversationFlowLoader();
const conversationFlow = flowLoader.load();

// Inicializar serviços
// Modo de teste: permite rodar sem credenciais Twilio válidas
let twilioClient = null;
try {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_ACCOUNT_SID.startsWith('AC')) {
    twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    console.log('✅ Twilio inicializado');
  } else {
    console.warn('⚠️ Twilio em modo simulado (use a interface de testes em /test-ui)');
    // Cliente mock para testes locais
    twilioClient = {
      messages: {
        create: async () => ({ sid: 'TEST_MESSAGE_SID' })
      }
    };
  }
} catch (error) {
  console.warn('⚠️ Twilio não disponível:', error.message);
  twilioClient = {
    messages: {
      create: async () => ({ sid: 'TEST_MESSAGE_SID' })
    }
  };
}

let chatGPT = null;
try {
  chatGPT = new ChatGPTService();
  console.log('✅ ChatGPT inicializado');
} catch (error) {
  console.warn('⚠️ ChatGPT não disponível:', error.message);
}

// Inicializar monitor de saúde
const healthMonitor = new HealthMonitor();

const aiService = new AIService(chatGPT, healthMonitor);
const jiraService = new JiraService(
  process.env.JIRA_EMAIL,
  process.env.JIRA_API_TOKEN,
  'SW',
  healthMonitor
);

// Inicializar managers e handlers
const sessionManager = new SessionManager();
const profileManager = new ProfileManager(conversationFlow);
const keywordDetector = new KeywordDetector(conversationFlow);
const responseGenerator = new ResponseGenerator(conversationFlow);
const questionHandler = new QuestionHandler(
  profileManager,
  keywordDetector,
  responseGenerator,
  aiService
);

// Inicializar controller principal
const botController = new BotController({
  sessionManager,
  profileManager,
  questionHandler,
  keywordDetector,
  responseGenerator,
  jiraService,
  twilioClient,
  attendantNumber: process.env.ATTENDANT_WHATSAPP_NUMBER || 'whatsapp:+5511943867389',
  handoffTemplateSid: process.env.TWILIO_HANDOFF_TEMPLATE_SID || 'HX620cf91cf47af30187361cb6b10d9752',
  twilioWhatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER
});

// ============================================
// ROTAS
// ============================================

/**
 * Rota principal do webhook do Twilio
 */
app.post('/whatsapp', async (req, res) => {
  let twiml;
  try {
    const startTime = Date.now();
    console.log('Recebido POST /whatsapp:', req.body);
    
    // Verifica se req.body existe antes de acessar propriedades
    if (!req.body) {
      console.error('❌ req.body está undefined');
      const errorTwiml = new twilio.twiml.MessagingResponse();
      errorTwiml.message('⚠️ Erro ao processar mensagem. Tente novamente.');
      res.writeHead(200, { 'Content-Type': 'text/xml' });
      res.end(errorTwiml.toString());
      return;
    }
    
    const from = req.body.From || 'unknown';
    const incomingMsg = req.body.Body ? req.body.Body.trim() : '';
    
    // Verifica limite de 500 caracteres ANTES de qualquer processamento
    const MAX_MESSAGE_LENGTH = 500;
    if (incomingMsg && incomingMsg.length > MAX_MESSAGE_LENGTH) {
      console.log(`📏 Mensagem muito longa rejeitada de ${from}: ${incomingMsg.length} caracteres`);
      
      const twiml = new twilio.twiml.MessagingResponse();
      twiml.message(`⚠️ Sua mensagem é muito longa!\n\nLimite: ${MAX_MESSAGE_LENGTH} caracteres\nSua mensagem: ${incomingMsg.length} caracteres\n\nPor favor, envie uma mensagem mais curta.`);
      
      res.writeHead(200, { 'Content-Type': 'text/xml' });
      res.end(twiml.toString());
      return;
    }
    
    // Verifica rate limiting ANTES de qualquer processamento
    const rateLimitCheck = sessionManager.checkRateLimit(from);
    
    if (!rateLimitCheck.allowed) {
      console.log(`🚫 Mensagem bloqueada por rate limit: ${from} - ${rateLimitCheck.reason}`);
      
      const twiml = new twilio.twiml.MessagingResponse();
      
      // Se foi desbloqueado mas precisa resetar sessão
      if (rateLimitCheck.resetSession) {
        sessionManager.resetSession(from, []);
        const session = sessionManager.getSession(from);
        // Marca firstInteraction como false pois já estamos mostrando a mensagem de boas-vindas
        sessionManager.updateSession(from, { 
          firstInteraction: false,
          lastQuestion: 'Qual é o seu nome?'
        });
        const welcomeMsg = rateLimitCheck.message + '\n\n━━━━━━━━━━━━━━━━━━━━\n\n' + 
                          conversationFlow.messages.welcome;
        twiml.message(welcomeMsg);
      } else {
        // Usuário ainda bloqueado - NÃO atualiza lastActivity
        twiml.message(rateLimitCheck.message);
      }
      
      res.writeHead(200, { 'Content-Type': 'text/xml' });
      res.end(twiml.toString());
      return;
    }
    
    // Verifica se a mensagem contém mídia (imagem, GIF, áudio, vídeo, sticker)
    const hasMedia = req.body.NumMedia && parseInt(req.body.NumMedia) > 0;
    
    let responseMsg;
    
    if (hasMedia) {
      // Ignora mensagens com mídia e repete a última pergunta ou mensagem de contexto
      console.log(`📎 Mídia recebida de ${from} - ignorando e repetindo pergunta`);
      
      const session = sessionManager.getSession(from, false); // Não atualiza lastActivity para mídia
      
      if (session && session.lastQuestion) {
        // Se há uma pergunta anterior, repete ela
        responseMsg = `Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂\n\nPor favor, responda com texto:\n\n${session.lastQuestion}`;
      } else if (session && session.menu) {
        // Se não há pergunta mas há contexto de menu, orienta genericamente
        responseMsg = 'Desculpe, não consigo processar imagens, GIFs ou figurinhas. 🙂\n\nPor favor, envie sua resposta em texto.\n\nDigite MENU para voltar ao início.';
      } else {
        // Se não há contexto algum, envia mensagem genérica
        responseMsg = 'Olá! Não consigo processar imagens, GIFs ou figurinhas. 🙂\n\nPor favor, envie uma mensagem de texto para começarmos.';
      }
    } else {
      // Processar mensagem através do controller
      responseMsg = await botController.processMessage(from, incomingMsg);
    }
    
    // Criar resposta TwiML
    const twiml = new twilio.twiml.MessagingResponse();
    
    // Apenas adiciona mensagem se houver resposta
    if (responseMsg) {
      twiml.message(responseMsg);
    }
    
    // Registra sucesso no monitor
    const responseTime = Date.now() - startTime;
    healthMonitor.recordSuccess(responseTime);
    
    res.writeHead(200, { 'Content-Type': 'text/xml' });
    res.end(twiml.toString());
    
  } catch (error) {
    console.error('❌❌❌ Erro crítico ao processar mensagem:', error);
    console.error('Stack:', error.stack);
    console.error('Request body:', req.body);
    
    // Registra falha no monitor
    healthMonitor.recordFailure(error);
    
    // SEMPRE criar uma resposta TwiML válida, mesmo em caso de erro
    const errorTwiml = new twilio.twiml.MessagingResponse();
    
    // Verifica se pode ser relacionado ao tamanho da mensagem
    const messageLength = req.body && req.body.Body ? req.body.Body.trim().length : 0;
    if (messageLength > 500) {
      errorTwiml.message(`⚠️ Sua mensagem é muito longa!\n\nLimite: 500 caracteres\nSua mensagem: ${messageLength} caracteres\n\nPor favor, envie uma mensagem mais curta.`);
    } else {
      errorTwiml.message('⚠️ Desculpe, ocorreu um erro temporário. Por favor, aguarde alguns segundos e tente novamente ou digite MENU.');
    }
    
    res.writeHead(200, { 'Content-Type': 'text/xml' });
    res.end(errorTwiml.toString());
  }
});

/**
 * Rota de health check
 */
app.get('/health', (req, res) => {
  const stats = sessionManager.getStats();
  const rateLimitStats = sessionManager.getRateLimitStats();
  const healthCheck = healthMonitor.checkHealth();
  
  res.json({
    status: healthCheck.healthy ? 'ok' : 'degraded',
    version: conversationFlow.version,
    timestamp: new Date().toISOString(),
    services: {
      chatGPT: aiService.isAvailable(),
      jira: !!process.env.JIRA_API_TOKEN,
      twilio: !!process.env.TWILIO_AUTH_TOKEN
    },
    sessions: stats,
    rateLimit: rateLimitStats,
    health: healthCheck
  });
});

/**
 * Rota para recarregar configuração (útil para desenvolvimento)
 */
app.post('/reload-config', (req, res) => {
  try {
    flowLoader.reload();
    res.json({
      success: true,
      message: 'Configuração recarregada com sucesso',
      version: flowLoader.getFlow().version
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Rota raiz
 */
app.get('/', (req, res) => {
  res.send(`
    <h1>🤖 Fala, Xico!</h1>
    <p>Versão: ${conversationFlow.version}</p>
    <p>Status: ✅ Online</p>
    <p>Arquitetura: SOLID (Orientada a Objetos)</p>
    <ul>
      <li><a href="/health">Health Check</a></li>
      <li><a href="/test-ui">🧪 Interface de Testes</a></li>
    </ul>
  `);
});

/**
 * Interface de testes local (sem WhatsApp)
 */
app.get('/test-ui', (req, res) => {
  res.sendFile(__dirname + '/public/test-ui.html');
});

/**
 * API de testes - simula mensagem do WhatsApp
 */
app.post('/api/test-message', async (req, res) => {
  try {
    console.log('📨 [TEST-API] Requisição recebida:', req.body);
    
    const { from, message } = req.body;
    
    if (!from || !message) {
      console.error('❌ [TEST-API] Campos faltando:', { from: !!from, message: !!message });
      return res.status(400).json({
        success: false,
        error: 'Campos "from" e "message" são obrigatórios'
      });
    }

    console.log(`📤 [TEST-API] Processando: ${from} -> "${message}"`);
    
    // Processa a mensagem usando o controller
    const responseText = await botController.processMessage(from, message);

    console.log(`📥 [TEST-API] Resposta gerada:`, responseText ? responseText.substring(0, 100) : 'null');

    res.json({
      success: true,
      request: {
        from,
        message
      },
      response: {
        text: responseText || 'Sem resposta'
      }
    });
  } catch (error) {
    console.error('❌ [TEST-API] Erro na API de teste:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * API de reset de sessão para testes
 */
app.post('/api/test-reset-session', (req, res) => {
  try {
    const { from } = req.body;
    
    if (!from) {
      return res.status(400).json({
        success: false,
        error: 'Campo "from" é obrigatório'
      });
    }

    sessionManager.resetSession(from, []);
    
    res.json({
      success: true,
      message: 'Sessão resetada com sucesso',
      from
    });
  } catch (error) {
    console.error('Erro ao resetar sessão:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// SERVIDOR
// ============================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🤖 Fala, Xico!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📡 Servidor rodando na porta ${PORT}`);
  console.log(`🔧 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📋 Versão do fluxo: ${conversationFlow.version}`);
  console.log(`🏗️  Arquitetura: SOLID (Orientada a Objetos)`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`\n🌐 URLs disponíveis:`);
  console.log(`   Interface de Testes: http://localhost:${PORT}/test-ui`);
  console.log(`   Health Check:        http://localhost:${PORT}/health`);
  console.log(`   Webhook Twilio:      http://localhost:${PORT}/whatsapp`);
  console.log('\n🚀 Bot pronto para receber mensagens!\n');
});

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  console.error('❌❌❌ Erro não capturado - CRÍTICO:', error);
  console.error('Stack trace:', error.stack);
  // Não encerra o processo, permite que o bot continue funcionando
  // Em produção, pode querer logar para serviço de monitoramento
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌❌❌ Promise rejeitada não tratada - CRÍTICO');
  console.error('Razão:', reason);
  console.error('Promise:', promise);
  // Não encerra o processo, permite que o bot continue funcionando
});

module.exports = app;
