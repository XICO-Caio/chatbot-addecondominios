/**
 * MessageTemplates
 * 
 * Centraliza todos os templates de mensagens do chatbot
 * Facilita manutenção, tradução e padronização visual
 * 
 * Padrão visual:
 * - Emojis modernos e consistentes
 * - Separadores visuais (━━━)
 * - Espaçamento adequado
 * - Hierarquia clara de informações
 */

// Separadores visuais
const DIVIDER = '━━━━━━━━━━━━━━━━━━━━';
const DIVIDER_LIGHT = '─────────────────────';

/**
 * Templates de Boas-Vindas
 */
const WELCOME = {
  askName: () => `
👋 Olá! Bem-vindo ao *Fala, Xico!*

Sou o assistente virtual da *XicoLeva* 🚀

Para começar, qual é o seu nome?
  `.trim(),

  selectProfile: (name) => `
Olá, *${name}*! 😊

É um prazer ter você aqui! 

${DIVIDER}

Por favor, selecione seu perfil:

👤 *1.* Cliente
🚴 *2.* Entregador  
🏪 *3.* Lojista

💡 _Digite o número correspondente_
  `.trim()
};

/**
 * Templates de Menu
 */
const MENU = {
  categories: (profileEmoji, profileName, categoriesList) => `
${profileEmoji} *${profileName.toUpperCase()}*

${DIVIDER}

Escolha uma categoria:

${categoriesList}

🤖 *x.* Pergunte ao Xico (IA)

${DIVIDER_LIGHT}
💡 _Digite o número ou digite MENU para voltar_
  `.trim(),

  questions: (categoryName, questionsList) => `
📋 *${categoryName}*

${DIVIDER}

${questionsList}

${DIVIDER_LIGHT}

🤖 *x.* Pergunte ao Xico (IA)
*0.* Voltar às categorias

💡 _Digite o número da pergunta_
  `.trim()
};

/**
 * Templates de Feedback
 */
const FEEDBACK = {
  faq: (question, answer) => `
❓ *${question}*

${DIVIDER}

✅ ${answer}

${DIVIDER}

Isso respondeu sua dúvida?

*1.* Sim, dúvida solucionada
*2.* Falar com atendente
*0.* Voltar às categorias

💡 _Escolha uma opção (1, 2 ou 0)_
  `.trim(),

  aiResponse: (response) => `
🤖 *IA Resposta:*

${DIVIDER}

${response}

${DIVIDER}

O que deseja fazer?

🔄 *1.* Fazer outra pergunta com IA
✅ *2.* Dúvida resolvida
📞 *3.* Falar com atendente
🔙 *0.* Voltar às categorias

💡 _Escolha uma opção (1, 2, 3 ou 0)_
  `.trim()
};

/**
 * Templates de IA
 */
const AI = {
  activated: () => `
🤖 *Modo IA Ativado!*

${DIVIDER}

Faça sua pergunta e a IA irá responder:

💬 Digite sua pergunta livremente

${DIVIDER_LIGHT}

Ou digite:
  🔙 *0* - Voltar às categorias
  🏠 *MENU* - Menu principal
  👋 *SAIR* - Encerrar atendimento
  `.trim(),

  nextQuestion: () => `
🤖 *Modo IA Ativo!*

${DIVIDER}

Faça sua próxima pergunta:

💬 Digite sua pergunta livremente

${DIVIDER_LIGHT}

Ou digite:
  🔙 *0* - Voltar às categorias
  🏠 *MENU* - Menu principal
  👋 *SAIR* - Encerrar atendimento
  `.trim(),

  resolved: () => `
✅ *Que bom que conseguimos ajudar!*

${DIVIDER}

🤖 Modo IA ainda ativo!

Faça outra pergunta ou:

  🔙 *0* - Voltar às categorias
  🏠 *MENU* - Menu principal
  👋 *SAIR* - Encerrar atendimento
  `.trim(),

  noInformation: () => `
Desculpe, não tenho essa informação específica na minha base de conhecimento. 🤔

${DIVIDER}

O que deseja fazer?

📞 *1.* Falar com atendente humano
🤖 *2.* Fazer outra pergunta com IA
🔙 *3.* Voltar às categorias

💡 _Escolha uma opção (1, 2, 3) ou digite MENU_
  `.trim()
};

/**
 * Templates de Atendimento Humano
 */
const HUMAN_ATTENDANT = {
  requestDescription: () => `
👥 *Redirecionando para Atendente*

${DIVIDER}

Para que possamos atendê-lo melhor, por favor descreva em poucas palavras o motivo do seu contato:

💬 _Digite sua mensagem_
  `.trim(),

  transferring: (ticketKey) => `
✅ *Transferindo para Atendente Humano*

${DIVIDER}

📋 Seu protocolo: *${ticketKey}*

⏳ Por favor, aguarde...

Um de nossos atendentes entrará em contato em breve!
  `.trim(),

  connected: (attendantName) => `
✅ *Conectado com Atendente*

${DIVIDER}

Você está falando com: *${attendantName || 'Atendente'}*

💬 Pode conversar normalmente!

${DIVIDER_LIGHT}
💡 _Digite SAIR para encerrar o atendimento_
  `.trim(),

  disconnected: (userName) => `
👋 *Atendimento Encerrado*

${DIVIDER}

Obrigado por entrar em contato, *${userName}*! 😊

Se precisar de mais alguma coisa, é só enviar uma mensagem!

💡 _Digite MENU para recomeçar_
  `.trim()
};

/**
 * Templates de Sistema
 */
const SYSTEM = {
  invalidOption: () => `
⚠️ *Opção Inválida*

Por favor, escolha uma das opções disponíveis.

💡 _Digite MENU para voltar ao início_
  `.trim(),

  sessionTimeout: () => `
⏰ *Sessão Encerrada por Inatividade*

${DIVIDER}

Ficamos sem mensagens suas por mais de 5 minutos.

${DIVIDER}

💬 Para iniciar um novo atendimento, é só enviar uma mensagem!
  `.trim(),

  unsupportedLanguage: (detectedScript) => `
🌍 *Idioma Não Suportado*

${DIVIDER}

Desculpe, nosso atendimento é realizado apenas em *Português Brasileiro* 🇧🇷

_Idioma detectado: ${detectedScript}_

${DIVIDER}

💡 Por favor, envie sua mensagem em português.
  `.trim(),

  rateLimitExceeded: () => `
⚠️ *Muitas Mensagens*

${DIVIDER}

Por favor, aguarde alguns segundos antes de enviar outra mensagem.

Isso nos ajuda a manter o serviço de qualidade para todos! 😊
  `.trim(),

  error: () => `
❌ *Ops! Algo deu errado*

${DIVIDER}

Desculpe, ocorreu um erro ao processar sua mensagem.

Por favor, tente novamente em alguns instantes.

💡 _Digite MENU para voltar ao início_
  `.trim(),

  thankYou: () => `
🎉 *Obrigado pelo Contato!*

${DIVIDER}

Se precisar de mais alguma coisa, é só chamar! 😊

💡 _Digite MENU para voltar ao início_
  `.trim()
};

/**
 * Templates de Ofertas
 */
const OFFERS = {
  transfer: (question) => `
🤔 Entendi sua pergunta:

_"${question}"_

${DIVIDER}

Parece ser um assunto que nosso atendente pode resolver melhor! 😊

Quer ser transferido para falar com um especialista?

✅ *1.* Sim, quero falar com atendente
🔄 *2.* Reformular pergunta
🔙 *0.* Voltar às categorias

💡 _Escolha uma opção_
  `.trim(),

  reformulate: () => `
🔄 *Reformular Pergunta*

${DIVIDER}

Por favor, tente fazer sua pergunta de outra forma:

💬 _Digite sua pergunta novamente_

${DIVIDER_LIGHT}
💡 _Ou digite 0 para voltar às categorias_
  `.trim()
};

/**
 * Templates de Delivery (Respostas Pré-definidas)
 */
const DELIVERY = {
  prazos: (profileId) => {
    const prazos = {
      cliente: `
⏰ *PRAZO DE ENTREGA*

${DIVIDER}

📍 *São Paulo (Capital):* 30-60 minutos
📍 *Grande São Paulo:* 60-120 minutos  
📍 *Interior SP:* 2-4 horas

${DIVIDER_LIGHT}

Estes prazos são estimados a partir do momento que:
  ✅ Seu pedido é confirmado
  ✅ A loja aceita o pedido
  ✅ O entregador já está saindo para entrega

🔍 _Você pode acompanhar em tempo real no app!_
      `.trim()
    };
    return prazos[profileId] || prazos.cliente;
  },

  rastrear: (profileId) => {
    const respostas = {
      cliente: `
📍 *RASTREAR PEDIDO*

${DIVIDER}

Para acompanhar seu pedido:

1️⃣ Abra o app Xico Leva
2️⃣ Acesse *"Meus Pedidos"*
3️⃣ Selecione o pedido ativo
4️⃣ Veja o mapa em tempo real! 🗺️

${DIVIDER_LIGHT}

Você verá:
  📍 Localização do entregador
  ⏱️ Previsão de chegada
  ✅ Status da entrega
      `.trim()
    };
    return respostas[profileId] || respostas.cliente;
  }
};

/**
 * Função auxiliar para formatar lista de categorias
 */
function formatCategoryList(categories) {
  return categories
    .map((cat, idx) => `${cat.emoji} *${idx + 1}.* ${cat.name}`)
    .join('\n');
}

/**
 * Função auxiliar para formatar lista de perguntas
 */
function formatQuestionList(questions) {
  return questions
    .map((q, idx) => `*${idx + 1}.* ${q.question}`)
    .join('\n\n');
}

module.exports = {
  WELCOME,
  MENU,
  FEEDBACK,
  AI,
  HUMAN_ATTENDANT,
  SYSTEM,
  OFFERS,
  DELIVERY,
  DIVIDER,
  DIVIDER_LIGHT,
  
  // Helpers
  formatCategoryList,
  formatQuestionList
};
