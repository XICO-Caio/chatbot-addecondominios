require('dotenv').config();

const express = require('express');
const twilio = require('twilio');
const { MessagingResponse } = require('twilio').twiml;
const fs = require('fs');
const path = require('path');
const app = express();
const ChatGPTService = require('./chatgpt-service'); // ✨ Integração com ChatGPT

// ============================================
// CARREGAR CONFIGURAÇÃO DA ÁRVORE DE DECISÃO
// ============================================
const conversationFlow = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'conversation-flow.json'), 'utf8')
);
console.log('✅ Árvore de decisão carregada:', conversationFlow.version);

// Cliente Twilio para enviar templates
const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Inicializar ChatGPT
let chatgpt = null;
try {
  chatgpt = new ChatGPTService();
  console.log('✅ ChatGPT inicializado');
} catch (error) {
  console.warn('⚠️ ChatGPT não disponível:', error.message);
}

app.use(express.urlencoded({ extended: false }));

// ============================================
// FUNÇÕES AUXILIARES PARA ÁRVORE DE DECISÃO
// ============================================

/**
 * Obtém resposta de delivery do JSON
 * @param {string} profile - Perfil do usuário
 * @param {string} type - Tipo de resposta (prazo, rastrear, motivo, rotas, receitas)
 * @returns {string|null} Resposta formatada ou null
 */
function getDeliveryResponse(profile, type) {
  const response = conversationFlow.deliveryResponses[profile]?.[type];
  if (!response) return null;
  
  return `${response.title}\n\n${response.content.join('\n')}`;
}

/**
 * Obtém todas as perguntas de um perfil
 * @param {string} profile - ID do perfil
 * @returns {Array} Array de perguntas no formato antigo
 */
function getProfileQuestions(profile) {
  const profileData = conversationFlow.profiles[profile];
  if (!profileData) return [];
  
  const questions = [];
  profileData.categories.forEach(category => {
    category.questions.forEach(q => {
      questions.push({
        key: q.id.toString(),
        question: q.question,
        answer: q.answer
      });
    });
  });
  
  return questions;
}

/**
 * Obtém categorias de um perfil formatadas
 * @param {string} profile - ID do perfil
 * @returns {Array} Array de categorias com perguntas
 */
function getProfileCategories(profile) {
  const profileData = conversationFlow.profiles[profile];
  if (!profileData) return [];
  
  return profileData.categories.map(cat => ({
    nome: `${cat.emoji} ${cat.name.toUpperCase()}`,
    perguntas: cat.questions.map(q => ({
      key: q.id.toString(),
      question: q.question,
      answer: q.answer
    }))
  }));
}

/**
 * Obtém keywords de categoria de um perfil
 * @param {string} profile - ID do perfil
 * @param {number} categoryId - ID da categoria (1-4)
 * @returns {RegExp} Regex com keywords
 */
function getCategoryKeywords(profile, categoryId) {
  const profileData = conversationFlow.profiles[profile];
  if (!profileData) return null;
  
  const category = profileData.categories.find(c => c.id === categoryId);
  if (!category || !category.keywords) return null;
  
  const pattern = category.keywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return new RegExp(`\\b(${pattern})\\b`, 'i');
}

/**
 * Obtém prompt do sistema para um perfil
 * @param {string} profile - ID do perfil
 * @returns {string} System prompt
 */
function getSystemPrompt(profile) {
  return conversationFlow.profiles[profile]?.systemPrompt || conversationFlow.profiles['default']?.systemPrompt || '';
}

// ============================================
// ARRAYS FAQ (gerados dinamicamente do JSON)
// ============================================
const faqOptions = getProfileQuestions('cliente');
const faqEntregador = getProfileQuestions('entregador');
const faqLojista = getProfileQuestions('lojista');

// ============================================
// RESPOSTAS PRÉ-DEFINIDAS PARA PERGUNTAS COMUNS
// ============================================

/**
 * Respostas com autoridade sobre prazos e entregas
 * Sem depender da IA - informação garantida
 */
const deliveryResponses = {
  'cliente': {
    prazo: getDeliveryResponse('cliente', 'prazo'),
    rastrear: getDeliveryResponse('cliente', 'rastrear'),
    motivo: getDeliveryResponse('cliente', 'motivo')
  },
  'entregador': {
    prazo: getDeliveryResponse('entregador', 'prazo'),
    rotas: getDeliveryResponse('entregador', 'rotas')
  },
  'lojista': {
    prazo: getDeliveryResponse('lojista', 'prazo'),
    receitas: getDeliveryResponse('lojista', 'receitas')
  }
};

/**
 * Trata perguntas sobre prazo/entrega com respostas pré-definidas
 * @param {string} message - Mensagem do usuário
 * @param {string} profile - Perfil (cliente/entregador/lojista)
 * @returns {string|null} Resposta pré-definida ou null
 */
function handleDeliveryQuestion(message, profile) {
  const msg = message.toLowerCase().trim();
  
  // Palavras-chave para detecção
  const keywords = {
    prazo: /(\bprazo|tempo|demora|quanto tempo|leva|entrega|minutos|horas|rápido|quanto demora|que demora)\b/,
    rastrear: /(\brastrear|rastreamento|localização|onde está|acompanhar|meu pedido|localizar|onde ficou)\b/,
    motivo: /(\bpor que|porquê|motivo|razão|demora tanto|por qual razão|atrasar|atrasa|lento|lenta)\b/,
    rotas: /(\brota|rotas|caminho|otimizar|melhor caminho|rápido|entregar|mais rápido|mais entregas)\b/,
    receitas: /(\breceita|faturamento|ganhar|renda|dinheiro|lucro|aumentar|venda|faturar|vender)\b/
  };

  // Verificar qual tipo de pergunta é (ordem importa)
  if (keywords.rastrear.test(msg) && profile === 'cliente') {
    return deliveryResponses[profile].rastrear;
  }
  
  if (keywords.motivo.test(msg) && deliveryResponses[profile]?.motivo) {
    return deliveryResponses[profile].motivo;
  }
  
  if (keywords.rotas.test(msg) && profile === 'entregador') {
    return deliveryResponses[profile].rotas;
  }
  
  if (keywords.receitas.test(msg) && (profile === 'entregador' || profile === 'lojista')) {
    return deliveryResponses[profile]?.receitas || null;
  }
  
  if (keywords.prazo.test(msg)) {
    return deliveryResponses[profile]?.prazo || null;
  }
  
  return null;
}

/**
 * Verifica se a pergunta é completamente desconhecida/não relacionada
 * Se for, deve ser oferecido atendente ao invés de tentar IA
 * @param {string} message - Mensagem do usuário
 * @returns {boolean} true se parece ser pergunta desconhecida
 */
function isUnrelatedQuestion(message) {
  const msg = message.toLowerCase().trim();
  
  // Palavras-chave relacionadas aos serviços da XicoLeva
  const serviceKeywords = /(\bpedido|pedidos|entrega|entregador|loja|lojista|cliente|pagamento|pagar|cartão|pix|prazo|rastreamento|rastrear|app|atendimento|suporte|conta|perfil|avaliação|reclamação|cancelar|reembolso|taxi|taxi|uber|ifood|loggi|shein|amazon|mercado|banco|nequi|conta|rota|ganho|comissão|faturamento|receita|vendas|venda|cardápio|produto|promoção|cupom|desconto|taxa|horário|endereço|telefone|email|senha|login|cadastro|categoria)\b/i;
  
  // Se contém keywords dos serviços, é relacionado
  if (serviceKeywords.test(msg)) {
    return false;
  }
  
  // Perguntas totalmente aleatórias (música, clima, piadas, etc)
  const unrelatedPatterns = /(\bmusica|música|clima|tempo|futebol|copa|jogo|piada|joke|poesia|poema|história|filmes?|séries|política|religião|amor|namoro|relacionamento|carro|moto|viagem|hotel|comida|receita|saúde|medicina|doutor|trabalho|emprego|universidade|escola|educação|dinheiro|investimento|criptomoeda|bitcoin|bolsa|stock|quote|preço|curso|aula)\b/i;
  
  return unrelatedPatterns.test(msg);
}

/**
 * Verifica se a pergunta é sobre tópicos tratáveis por IA
 * @param {string} message - Mensagem do usuário
 * @returns {boolean} true se é sobre pedido, pagamento, conta, avaliação ou suporte
 */
function isHandleableQuestion(message) {
  const msg = message.toLowerCase().trim();
  
  // Palavras-chave para tópicos tratáveis por IA
  const keywords = /(\bpedido|pedidos|pagamento|pagar|forma|formas|cancelar|cancelamento|reembolso|refund|conta|app|perfil|senha|login|cadastro|cadastrar|avaliação|avaliar|nota|estrela|reclamação|problema|erro|dúvida|ajuda|suporte|atendimento|cliente|entregador|loja|endereço|horário|taxa|taxa de|comissão|ganho|ganhos|renda|faturamento|receita|estratégia|cardápio|categoria|produto|produtos|promoção|cupom|desconto|código|funciona|funcionamento|aumento|aumentar|vendas|venda|vender)\b/;
  
  return keywords.test(msg);
}

// ============================================
// FUNÇÃO PARA RESPONDER COM IA (PERGUNTAS LIVRES)
// ============================================

/**
 * Cria system prompt enriquecido com contexto de categoria e FAQs relevantes
 * @param {string} profile - Perfil do usuário
 * @param {number} categoryId - ID da categoria (opcional)
 * @returns {string} System prompt enriquecido
 */
function getEnrichedSystemPrompt(profile, categoryId = null) {
  let basePrompt = getSystemPrompt(profile);
  
  // Se tem categoria, adicionar contexto específico
  if (categoryId && profile) {
    const categorias = getProfileCategories(profile);
    if (categorias && categoryId <= categorias.length) {
      const categoria = categorias[categoryId - 1];
      
      // Adicionar informações sobre a categoria e suas FAQs
      basePrompt += `\n\nVocê está respondendo perguntas da categoria: ${categoria.nome}\n`;
      basePrompt += `\nPerguntas frequentes desta categoria:\n`;
      
      categoria.perguntas.forEach((faq, idx) => {
        basePrompt += `${idx + 1}. ${faq.question}\n   Resposta: ${faq.answer}\n`;
      });
      
      basePrompt += `\nUse estas informações como referência para responder de forma consistente e precisa.\n`;
      basePrompt += `Sempre baseie suas respostas nas FAQs acima quando relevante.\n`;
      basePrompt += `Se a pergunta não se relaciona com nenhuma FAQ, responda de forma clara e direta.`;
    }
  }
  
  return basePrompt;
}

/**
 * Tenta responder uma pergunta livre com ChatGPT
 * @param {string} message - Mensagem do usuário
 * @param {string} userId - ID do usuário
 * @param {string} profile - Perfil do usuário (cliente/entregador/lojista)
 * @param {number} categoryId - ID da categoria (opcional, para contexto)
 * @returns {Promise<string|null>} Resposta da IA ou null se ChatGPT não disponível
 */
async function tryAIResponse(message, userId, profile, categoryId = null) {
  if (!chatgpt) {
    console.log('⚠️ ChatGPT não disponível');
    return null;
  }

  try {
    const systemPrompt = getEnrichedSystemPrompt(profile, categoryId);
    const response = await chatgpt.generateResponse(
      message,
      userId,
      systemPrompt
    );

    if (response && response.trim().length > 0) {
      return response;
    }
    
    console.warn('⚠️ IA retornou resposta vazia');
    return null;
  } catch (error) {
    console.error('❌ Erro ao gerar resposta com IA:', error.message);
    return null;
  }
}

/**
 * Verifica se tem dados suficientes para responder com IA
 * Se faltar dados, retorna mensagem pedindo os dados
 * Se tiver dados, retorna null (pode prosseguir)
 * @param {object} session - Sessão do usuário
 * @param {string} userId - ID do usuário
 * @returns {string|null} Mensagem de coleta de dados ou null se pronto
 */
function getMissingDataMessage(session, userId) {
  // Se não tiver nome
  if (!session.clientName) {
    return 'Antes de responder sua pergunta, preciso saber seu nome.\n\nQual é o seu nome?';
  }
  
  // Se não tiver perfil
  if (!session.profile) {
    return `Ótimo, ${session.clientName}! 😊\n\nAgora, qual é seu perfil?\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
  }
  
  // Se tiver tudo, pode prosseguir
  return null;
}


/**
 * Verifica se o cliente está expressando que tem mais perguntas
 * Exemplos: "tenho mais uma pergunta", "outra dúvida", "preciso tirar outra dúvida", etc.
 * @param {string} message - Mensagem a verificar
 * @returns {boolean} true se cliente está pedindo para fazer mais pergunta
 */
function hasMoreQuestionsIntent(message) {
  const msg = message.toLowerCase().trim();
  
  // Padrões de linguagem para indicar que cliente quer fazer mais perguntas
  const patterns = /(\btenho (mais )?uma (pergunta|dúvida|questão|duvida)|outra (pergunta|dúvida|questão|duvida)|mais uma (pergunta|dúvida|questão|duvida)|preciso (de )?tirar (outra|mais uma)? (dúvida|pergunta|questão|duvida)|queria (fazer|tirar) (mais )?uma (pergunta|dúvida|questão|duvida)|tem (mais )?uma dúvida|tem (mais )?uma pergunta|faz (mais )?uma (pergunta|dúvida|questão|duvida)|pode (ser|ser uma)? (outra|mais uma)? (pergunta|dúvida|questão|duvida)|gostaria de (tirar|fazer) (outra|mais uma)? (pergunta|dúvida|questão|duvida)|tenho dúvida em (outra|mais uma)? (coisa|situação|questão)|e sobre|e quanto)\b/i;
  
  return patterns.test(msg);
}

/**
 * Detecta qual categoria o cliente está mencionando
 * @param {string} message - Mensagem a verificar
 * @param {string} profile - Perfil do usuário (cliente/entregador/lojista)
 * @returns {number|null} Número da categoria (1-4) ou null se não detectar
 */
function detectCategoryFromMessage(message, profile) {
  const msg = message.toLowerCase().trim();
  
  const profileData = conversationFlow.profiles[profile];
  if (!profileData) return null;
  
  // Verificar qual categoria corresponde
  for (let category of profileData.categories) {
    if (category.keywords && category.keywords.length > 0) {
      const pattern = new RegExp(`\\b(${category.keywords.join('|')})\\b`, 'i');
      if (pattern.test(msg)) {
        return category.id;
      }
    }
  }
  
  return null;
}

/**
 * Verifica se é uma pergunta de follow-up/acompanhamento sobre a mesma categoria
 * @param {string} message - Mensagem a verificar
 * @returns {boolean} true se é um follow-up (pedido de esclarecimento, mais detalhes, etc)
 */
function isFollowUpQuestion(message) {
  const msg = message.toLowerCase().trim();
  
  // Palavras-chave que indicam follow-up, pedido de esclarecimento ou mais detalhes
  const followUpPatterns = /(\bme explica|explica melhor|explica mais|qual é a diferença|qual a diferença|como assim|não entendi|ficou confuso|pode ser mais|claro|específico|detalhado|exemplo|como funciona|como|de que forma|qual|quando|por favor|isso|aquilo|esse|esse|tá confuso|não consegui|qual é o|como é|qual seria|qual seria a|qual é a|e se|e caso|e quanto|quanto|e aí|mas|porém|contudo|tá certo|certeza|tem certeza|pode ser|seria possível|é possível|existe|há|um exemplo|exemplos|passo a passo|passo)\b/i;
  
  return followUpPatterns.test(msg);
}

/**
 * Verifica se a mensagem é uma pergunta livre (não é número de menu)
 * @param {string} message - Mensagem a verificar
 * @returns {boolean} true se parece ser uma pergunta livre
 */
function isFreestyleQuestion(message) {
  const trimmed = message.trim();
  
  // Não é número puro
  if (/^\d+$/.test(trimmed)) {
    return false;
  }
  
  // Não é comando especial
  if (/^(menu|voltar|sair|ajuda|0)$/i.test(trimmed)) {
    return false;
  }
  
  // Tem pelo menos 3 caracteres (evita abreviações)
  if (trimmed.length < 3) {
    return false;
  }
  
  // Provavelmente é uma pergunta se:
  // 1. Começa com palavras-chave de pergunta
  // 2. Contém ponto de interrogação
  // 3. Tem mais de 15 caracteres (provavelmente é uma frase)
  // 4. Contém certas palavras relacionadas a dúvidas
  
  const startsWithQuestionWord = /^(como|qual|quanto|onde|quando|por que|o que|você|posso|pode|tem|há|existe|preciso|gostaria|quero|dá|funciona)/i.test(trimmed);
  const hasQuestionMark = trimmed.includes('?');
  const isLongMessage = trimmed.length > 15;
  const containsKeywords = /(entrega|pedido|pagamento|problema|erro|dúvida|sugestão|reclamação|rastreamento|cancelar|rastrear|taxa|frete|horário|status|funcionamento|como funciona)/i.test(trimmed);
  
  return startsWithQuestionWord || hasQuestionMark || (isLongMessage && containsKeywords);
}

// ============================================
// FUNÇÃO PARA CRIAR TICKET NO JIRA
// ============================================
async function createJiraTicket({ clientNumber, clientName, profile, category, question, description, ticketKey }) {
    try {
        const jiraAuth = Buffer.from(
            `${process.env.JIRA_EMAIL}:${process.env.JIRA_API_TOKEN}`
        ).toString('base64');

        // Remove caracteres especiais do número para criar URL do WhatsApp
        const whatsappNumber = clientNumber.replace(/\D/g, ''); // Remove tudo que não é dígito
        
        // Cria mensagem automática para o atendente enviar
        const mensagemAutomatica = `Olá, ${clientName}!\n\nDarei continuidade ao seu atendimento referente ao protocolo ${ticketKey || 'em processamento'}.\n\nObrigado por aguardar.`;
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(mensagemAutomatica)}`;

        const issueData = {
            fields: {
                project: {
                    key: 'SW' // Project key do Jira
                },
                summary: `Atendimento - ${clientName} (${profile})`,
                description: {
                    type: 'doc',
                    version: 1,
                    content: [
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '👤 Nome: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: clientName
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '📱 Telefone: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: clientNumber
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '💬 Abrir WhatsApp: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: whatsappUrl,
                                    marks: [{ 
                                        type: 'link',
                                        attrs: {
                                            href: whatsappUrl
                                        }
                                    }]
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '👤 Perfil: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: profile
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '📂 Categoria: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: category
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '❓ Pergunta consultada: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: question || 'N/A'
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '💬 Descrição do cliente: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: description
                                }
                            ]
                        },
                        {
                            type: 'paragraph',
                            content: [
                                {
                                    type: 'text',
                                    text: '⏰ Data/Hora: ',
                                    marks: [{ type: 'strong' }]
                                },
                                {
                                    type: 'text',
                                    text: new Date().toLocaleString('pt-BR')
                                }
                            ]
                        }
                    ]
                },
                issuetype: {
                    name: 'Task' // Pode ser 'Task', 'Bug', 'Story', etc.
                },
                labels: ['atendimento-bot', 'whatsapp']
            }
        };

        const response = await fetch('https://xico-leva.atlassian.net/rest/api/3/issue', {
            method: 'POST',
            headers: {
                'Authorization': `Basic ${jiraAuth}`,
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(issueData)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Jira API error: ${response.status} - ${errorText}`);
        }

        const result = await response.json();
        console.log('✅ Ticket Jira criado:', result.key);
        
        // Atualiza o link do WhatsApp com o número do ticket real
        const mensagemAtualizada = `Olá, ${clientName}!\n\nDarei continuidade ao seu atendimento referente ao protocolo ${result.key}.\n\nObrigado por aguardar.`;
        const whatsappUrlAtualizado = `https://wa.me/${clientNumber.replace(/\D/g, '')}?text=${encodeURIComponent(mensagemAtualizada)}`;
        
        // Atualiza a descrição do ticket com o link correto
        await fetch(`https://xico-leva.atlassian.net/rest/api/3/issue/${result.key}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Basic ${jiraAuth}`,
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                fields: {
                    description: {
                        type: 'doc',
                        version: 1,
                        content: [
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '👤 Nome: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: clientName
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '📱 Telefone: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: clientNumber
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '💬 Abrir WhatsApp: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: whatsappUrlAtualizado,
                                        marks: [{ 
                                            type: 'link',
                                            attrs: {
                                                href: whatsappUrlAtualizado
                                            }
                                        }]
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '👤 Perfil: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: profile
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '📂 Categoria: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: category
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '❓ Pergunta consultada: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: question || 'N/A'
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '💬 Descrição do cliente: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: description
                                    }
                                ]
                            },
                            {
                                type: 'paragraph',
                                content: [
                                    {
                                        type: 'text',
                                        text: '⏰ Data/Hora: ',
                                        marks: [{ type: 'strong' }]
                                    },
                                    {
                                        type: 'text',
                                        text: new Date().toLocaleString('pt-BR')
                                    }
                                ]
                            }
                        ]
                    }
                }
            })
        }).catch(err => console.error('Erro ao atualizar ticket:', err));
        
        return result;

    } catch (error) {
        console.error('❌ Erro ao criar ticket no Jira:', error);
        return null;
    }
}

// Sistema simples de sessão em memória
const userSessions = {};

// Mapeamento de conversas ativas entre atendente e cliente
const activeHandoffs = {}; // { 'whatsapp:+5511943867389': 'whatsapp:+5511999999999' }

// ============================================
// MENU PRINCIPAL - ENDPOINT WHATSAPP
// ============================================

app.post('/whatsapp', async (req, res) => {
    try {
        console.log('Recebido POST /whatsapp:', req.body);
        const incomingMsg = req.body.Body ? req.body.Body.trim() : '';
        const from = req.body.From || 'unknown';
        let responseMsg = '';

        // ===== VERIFICA SE É MENSAGEM DO ATENDENTE =====
        // Se a mensagem vem do atendente, apenas ignora (ele fala direto com o cliente)
        if (from === 'whatsapp:+5511943867389') {
            // Atendente está usando WhatsApp pessoal direto, bot não precisa fazer nada
            const twiml = new twilio.twiml.MessagingResponse();
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            res.end(twiml.toString());
            return;
        }

        // ===== VERIFICA SE O CLIENTE ESTÁ EM ATENDIMENTO HUMANO =====
        // Procura se este cliente está sendo atendido
        const attendantNumber = Object.keys(activeHandoffs).find(key => activeHandoffs[key] === from);
        
        if (attendantNumber) {
            // Cliente está em atendimento humano
            
            // ✅ PRIMEIRO: Verifica se cliente quer SAIR (mesmo em atendimento humano)
            if (/^(sair|encerrar|finalizar|tchau|bye)$/i.test(incomingMsg)) {
                delete activeHandoffs[attendantNumber];
                console.log(`Handoff encerrado via SAIR para ${from}`);
                
                // Limpar histórico da IA
                if (chatgpt) {
                    chatgpt.clearConversationHistory(from);
                    console.log(`🧹 Histórico IA limpo para ${from}`);
                }
                
                // Resetar sessão completamente
                const nome = userSessions[from]?.clientName || 'você';
                delete userSessions[from];
                console.log(`👋 Sessão encerrada para ${from}`);
                
                responseMsg = `Até logo, ${nome}! 👋\n\nObrigado por usar o ChatBot Xico Leva.\n\nSua conversa foi encerrada e todos os dados foram limpos.\n\n━━━━━━━━━━━━━━━━━━━━\n\n💬 Para iniciar uma nova conversa, é só enviar uma mensagem!`;
                
                const twiml = new twilio.twiml.MessagingResponse();
                twiml.message(responseMsg);
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            }
            
            // Se o cliente digitar MENU, encerra o atendimento humano
            if (/^menu$/i.test(incomingMsg)) {
                delete activeHandoffs[attendantNumber];
                console.log(`Handoff encerrado para ${from}`);
                
                // Retorna ao menu principal
                if (!userSessions[from]) {
                    userSessions[from] = { menu: 'main', profile: null, category: null, clientName: null, firstInteraction: false };
                }
                const session = userSessions[from];
                session.menu = 'main';
                session.profile = null;
                session.category = null;
                const nome = session.clientName || 'você';
                responseMsg = `Olá, ${nome}! Bem-vindo ao ChatBot Xico Leva.\n\nSelecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
                
                const twiml = new twilio.twiml.MessagingResponse();
                twiml.message(responseMsg);
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            } else {
                // Cliente está em atendimento humano, bot fica silencioso
                // Atendente está conversando direto com o cliente pelo WhatsApp pessoal
                console.log(`Cliente ${from} em atendimento humano. Bot silencioso.`);
                
                // Não envia nenhuma resposta ao cliente
                const twiml = new twilio.twiml.MessagingResponse();
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            }
        }

        // ===== FLUXO NORMAL DO BOT =====

        // Inicializa sessão se não existir
        if (!userSessions[from]) {
            userSessions[from] = { menu: 'welcome', profile: null, category: null, clientName: null, firstInteraction: true };
        }

        const session = userSessions[from];

        // ===== VERIFICAÇÃO DE INTENÇÃO DE MAIS PERGUNTAS =====
        // Se cliente diz "tenho mais uma pergunta", "outra dúvida", etc.
        if (hasMoreQuestionsIntent(incomingMsg) && 
            session.clientName && 
            session.profile) {
            
            console.log(`💡 Cliente indicando mais perguntas: "${incomingMsg}"`);
            session.menu = 'awaiting_question';
            
            let categoryOptions = '';
            if (session.profile === 'cliente') {
                categoryOptions = '1. 📦 Pedido\n2. 💳 Pagamento\n3. 🧾 Conta / App\n4. ⭐ Avaliação e suporte';
            } else if (session.profile === 'entregador') {
                categoryOptions = '1. 🚚 Entrega\n2. 💰 Ganhos e pagamentos\n3. 📲 App do entregador\n4. ⚠️ Segurança';
            } else if (session.profile === 'lojista') {
                categoryOptions = '1. 🧾 Pedidos\n2. 🛵 Entregadores\n3. 💰 Financeiro\n4. 📲 App / Sistema';
            }
            
            responseMsg = `🤔 Qual é sua próxima pergunta?\n\n${categoryOptions}\n\n💬 Ou faça sua pergunta livremente!`;
            
            const twiml = new twilio.twiml.MessagingResponse();
            twiml.message(responseMsg);
            res.writeHead(200, { 'Content-Type': 'text/xml' });
            res.end(twiml.toString());
            return;
        }

        // ===== VERIFICAÇÃO DE CATEGORIA MENCIONADA NA PERGUNTA =====
        // Se cliente menciona uma categoria (pagamento, pedido, etc), entra nela
        if (isFreestyleQuestion(incomingMsg) && 
            session.clientName && 
            session.profile &&
            session.menu !== 'welcome' && 
            session.menu !== 'wait_name' && 
            session.menu !== 'main') {
            
            const detectedCategory = detectCategoryFromMessage(incomingMsg, session.profile);
            
            if (detectedCategory && session.profile) {
                console.log(`🎯 Categoria detectada na pergunta: "${incomingMsg}" -> Categoria ${detectedCategory}`);
                session.category = detectedCategory;
                session.menu = 'questions';
                
                // Renderizar as perguntas da categoria e depois buscar resposta
                let faqArray = [];
                let categoryName = '';
                
                // Validar se arrays FAQ existem
                const categorias = getProfileCategories(session.profile);
                if (!categorias || categorias.length === 0) {
                    console.error(`❌ Categorias não encontradas para perfil: ${session.profile}`);
                    session.menu = 'categories';
                    responseMsg = '❌ Erro ao carregar categorias. Por favor, tente novamente.';
                    const twiml = new twilio.twiml.MessagingResponse();
                    twiml.message(responseMsg);
                    res.writeHead(200, { 'Content-Type': 'text/xml' });
                    res.end(twiml.toString());
                    return;
                }
                
                if (session.profile === 'cliente' && detectedCategory <= categorias.length) {
                    const cat = categorias[detectedCategory - 1];
                    faqArray = cat.perguntas;
                    categoryName = cat.nome;
                } else if (session.profile === 'entregador' && detectedCategory <= categorias.length) {
                    const cat = categorias[detectedCategory - 1];
                    faqArray = cat.perguntas;
                    categoryName = cat.nome;
                } else if (session.profile === 'lojista' && detectedCategory <= categorias.length) {
                    const cat = categorias[detectedCategory - 1];
                    faqArray = cat.perguntas;
                    categoryName = cat.nome;
                }
                
                // Verificar se a pergunta do cliente corresponde a alguma FAQ da categoria
                let matchFound = false;
                const msgLower = incomingMsg.toLowerCase();
                
                // Função auxiliar para calcular similaridade
                const calculateSimilarity = (str1, str2) => {
                  const words1 = str1.toLowerCase().split(/\s+/).filter(w => w.length > 3);
                  const words2 = str2.toLowerCase().split(/\s+/).filter(w => w.length > 3);
                  const commonWords = words1.filter(w => words2.includes(w));
                  if (words1.length === 0 || words2.length === 0) return 0;
                  return (commonWords.length * 2) / (words1.length + words2.length);
                };
                
                for (let faq of faqArray) {
                    const questionLower = faq.question.toLowerCase();
                    const similarity = calculateSimilarity(msgLower, questionLower);
                    
                    // Match se similaridade > 30% ou se uma string contém a outra
                    if (similarity > 0.3 || questionLower.includes(msgLower) || msgLower.includes(questionLower)) {
                        // Encontrou uma FAQ correspondente
                        responseMsg = `${faq.answer}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal\n\n💬 Digite SAIR para encerrar`;
                        session.menu = 'feedback_ia';
                        session.lastQuestion = faq.question;
                        matchFound = true;
                        
                        const twiml = new twilio.twiml.MessagingResponse();
                        twiml.message(responseMsg);
                        res.writeHead(200, { 'Content-Type': 'text/xml' });
                        res.end(twiml.toString());
                        return;
                    }
                }
                
                // Se não encontrou FAQ exata, tentar IA com contexto da categoria
                console.log(`🤖 Pergunta relacionada a ${categoryName}, tentando IA`);
                const aiResponse = await tryAIResponse(incomingMsg, from, session.profile, detectedCategory);
                
                if (aiResponse) {
                    console.log(`✅ Resposta IA obtida para ${categoryName}`);
                    responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                    session.menu = 'feedback_ia';
                    session.lastQuestion = incomingMsg;
                    
                    const twiml = new twilio.twiml.MessagingResponse();
                    twiml.message(responseMsg);
                    res.writeHead(200, { 'Content-Type': 'text/xml' });
                    res.end(twiml.toString());
                    return;
                } else {
                    // IA também falhou
                    console.log(`❌ IA falhou para ${categoryName}`);
                    session.pendingQuestion = incomingMsg;
                    session.menu = 'offering_transfer';
                    
                    responseMsg = `Entendi que você perguntou sobre ${categoryName}:\n\n"${incomingMsg}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                    
                    const twiml = new twilio.twiml.MessagingResponse();
                    twiml.message(responseMsg);
                    res.writeHead(200, { 'Content-Type': 'text/xml' });
                    res.end(twiml.toString());
                    return;
                }
            }
        }

        // ===== VERIFICAÇÃO GLOBAL DE PERGUNTAS LIVRES (EM QUALQUER MOMENTO) =====
        // Se for uma pergunta livre E já tem nome + perfil, responde com IA
        if (session && 
            isFreestyleQuestion(incomingMsg) && 
            session.clientName && 
            session.profile && 
            session.menu !== 'welcome' && 
            session.menu !== 'wait_name' && 
            session.menu !== 'main' &&
            session.menu !== 'aguardando_descricao' &&
            session.menu !== 'offering_transfer' &&
            session.menu !== 'feedback' &&
            session.menu !== 'feedback_ia') {
            
            console.log(`🤖 Pergunta livre em qualquer momento: "${incomingMsg}" do usuário ${from} no menu ${session.menu}`);
            
            // 🎯 PRIMEIRO: Tentar responder com informação pré-definida (com autoridade)
            let responseText = handleDeliveryQuestion(incomingMsg, session.profile);
            
            if (responseText) {
                console.log(`✅ Resposta pré-definida encontrada (com autoridade)`);
                responseMsg = `${responseText}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal\n\n💬 Digite SAIR para encerrar`;
                session.menu = 'feedback_ia';
                
                const twiml = new twilio.twiml.MessagingResponse();
                twiml.message(responseMsg);
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            }
            
            // 🤖 SEGUNDO: Se não tem resposta pré-definida, tentar IA
            const aiResponse = await tryAIResponse(incomingMsg, from, session.profile, session.category);
            if (aiResponse) {
                console.log(`✅ Resposta IA obtida`);
                responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal\n\n💬 Digite SAIR para encerrar`;
                session.menu = 'feedback_ia';
                
                const twiml = new twilio.twiml.MessagingResponse();
                twiml.message(responseMsg);
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            } else {
                // IA falhou ou resposta vazia
                console.log(`❌ Falha ao obter resposta IA para: "${incomingMsg}"`);
                
                // Oferecer transferência para atendente
                console.log(`📞 Oferecendo transferência para atendente para pergunta: "${incomingMsg}"`);
                session.pendingQuestion = incomingMsg; // Guardar a pergunta original
                session.menu = 'offering_transfer';
                
                responseMsg = `Entendi que você perguntou: "${incomingMsg}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                
                const twiml = new twilio.twiml.MessagingResponse();
                twiml.message(responseMsg);
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            }
        }

        // ===== COMANDO SAIR/ENCERRAR (GLOBAL - VERIFICA PRIMEIRO) =====
        if (/^(sair|encerrar|finalizar|tchau|bye)$/i.test(incomingMsg)) {
            // Limpar histórico da IA
            if (chatgpt) {
                chatgpt.clearConversationHistory(from);
                console.log(`🧹 Histórico IA limpo para ${from}`);
            }
            
            // Resetar sessão completamente
            const nome = session.clientName || 'você';
            delete userSessions[from];
            console.log(`👋 Sessão encerrada para ${from}`);
            
            responseMsg = `Até logo, ${nome}! 👋\n\nObrigado por usar o ChatBot Xico Leva.\n\nSua conversa foi encerrada e todos os dados foram limpos.\n\n━━━━━━━━━━━━━━━━━━━━\n\n💬 Para iniciar uma nova conversa, é só enviar uma mensagem!`;
        }

        // ===== COMANDO MENU (GLOBAL - VERIFICA ANTES DOS OUTROS MENUS) =====
        else if (/^menu$/i.test(incomingMsg)) {
            session.menu = 'main';
            session.profile = null;
            session.category = null;
            
            // Limpar histórico da IA ao voltar ao menu
            if (chatgpt) {
                chatgpt.clearConversationHistory(from);
                console.log(`🧹 Histórico IA limpo para ${from}`);
            }
            
            const nome = session.clientName || 'você';
            responseMsg = `Olá, ${nome}! Bem-vindo ao ChatBot Xico Leva.\n\nSelecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
        }

        // ===== PRIMEIRA INTERAÇÃO - PEDE NOME =====
        else if (session.firstInteraction) {
            session.firstInteraction = false;
            session.menu = 'welcome'; // Mudar para welcome para capturar nome
            responseMsg = 'Olá! 😊\n\nBem-vindo ao ChatBot Xico Leva.\n\nPor favor, digite seu nome para começarmos:\n\n━━━━━━━━━━━━━━━━━━━━\n💡 Digite SAIR a qualquer momento para encerrar';
        }

        // ===== BOAS-VINDAS E CAPTURA DE NOME =====
        else if (session.menu === 'welcome') {
            // Se for pergunta livre, pedir nome primeiro
            if (isFreestyleQuestion(incomingMsg)) {
                responseMsg = `Antes de responder, qual é o seu nome?\n\n(Identifiquei uma pergunta, mas preciso saber com quem estou falando para melhor ajudar)`;
                session.menu = 'wait_name';
                session.pendingQuestion = incomingMsg; // Guardar a pergunta
            } else {
                // Fluxo normal: capturar nome
                // Validar se o nome não é vazio ou só números
                const name = incomingMsg.trim();
                if (name.length === 0) {
                    responseMsg = 'Por favor, digite um nome válido para continuar.';
                } else if (/^\d+$/.test(name)) {
                    responseMsg = 'Por favor, digite seu nome (não apenas números).';
                } else {
                    session.clientName = name;
                    session.menu = 'main';
                    responseMsg = `Olá, ${session.clientName}! 😊\n\nBem-vindo ao ChatBot Xico Leva.\n\nSelecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
                }
            }
        }

        // ===== AGUARDANDO NOME APÓS PERGUNTA LIVRE =====
        else if (session.menu === 'wait_name') {
            // Validar se o nome não é vazio ou só números
            const name = incomingMsg.trim();
            if (name.length === 0) {
                responseMsg = 'Por favor, digite um nome válido para continuar.';
            } else if (/^\d+$/.test(name)) {
                responseMsg = 'Por favor, digite seu nome (não apenas números).';
            } else {
                session.clientName = name;
                session.menu = 'main';
                responseMsg = `Prazer, ${session.clientName}! 😊\n\nAgora, qual é seu perfil?\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
                // A pergunta guardada será usada após perfil ser selecionado
            }
        }

        // ===== MENU PRINCIPAL =====
        else if (session.menu === 'main') {
            // ⚠️ VALIDAÇÃO: Nome sempre deve existir aqui (capturado em welcome/wait_name)
            if (!session.clientName) {
                console.warn(`⚠️ Usuário ${from} no menu 'main' sem nome! Redirecionando para welcome.`);
                session.menu = 'welcome';
                session.firstInteraction = false;
                responseMsg = 'Olá! 😊\n\nBem-vindo ao ChatBot Xico Leva.\n\nPor favor, digite seu nome para começarmos:\n\n━━━━━━━━━━━━━━━━━━━━\n💡 Digite SAIR a qualquer momento para encerrar';
                
                const twiml = new twilio.twiml.MessagingResponse();
                twiml.message(responseMsg);
                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(twiml.toString());
                return;
            }
            
            // Se fizer pergunta livre ANTES de selecionar perfil, guarda e pede perfil
            if (isFreestyleQuestion(incomingMsg)) {
                session.pendingQuestion = incomingMsg; // Guarda a pergunta
                console.log(`💾 Pergunta guardada antes de selecionar perfil: "${incomingMsg}"`);
                responseMsg = `${session.clientName}, entendi sua pergunta! \n\nPara te responder melhor, qual é seu perfil?\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
            }
            else if (incomingMsg === '1') {
                session.profile = 'cliente';
                
                // ✅ CORREÇÃO CRÍTICA: Processar pergunta pendente se existir
                if (session.pendingQuestion) {
                    console.log(`🎯 Processando pergunta pendente após seleção de perfil: "${session.pendingQuestion}"`);
                    const pendingQ = session.pendingQuestion;
                    session.pendingQuestion = null; // Limpa a pergunta pendente
                    
                    // Tenta responder a pergunta com IA
                    const aiResponse = await tryAIResponse(pendingQ, from, session.profile, null);
                    
                    if (aiResponse) {
                        console.log(`✅ IA respondeu pergunta pendente`);
                        responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                        session.menu = 'feedback_ia';
                        session.lastQuestion = pendingQ;
                    } else {
                        console.log(`❌ IA falhou ao responder pergunta pendente`);
                        session.pendingQuestion = pendingQ; // Guarda novamente
                        session.menu = 'offering_transfer';
                        responseMsg = `Entendi sua pergunta: "${pendingQ}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                    }
                } else {
                    // Sem pergunta pendente, mostra categorias normalmente
                    session.menu = 'categories';
                    responseMsg = '👤 CLIENTE - Escolha uma categoria:\n\n' +
                        '1. 📦 Pedido\n' +
                        '2. 💳 Pagamento\n' +
                        '3. 🧾 Conta / App\n' +
                        '4. ⭐ Avaliação e suporte\n\n' +
                        'Digite o número da categoria\nDigite MENU para voltar\n\n💡 Ou faça uma pergunta livre!';
                }
            }
            else if (incomingMsg === '2') {
                session.profile = 'entregador';
                
                // ✅ CORREÇÃO CRÍTICA: Processar pergunta pendente se existir
                if (session.pendingQuestion) {
                    console.log(`🎯 Processando pergunta pendente após seleção de perfil: "${session.pendingQuestion}"`);
                    const pendingQ = session.pendingQuestion;
                    session.pendingQuestion = null;
                    
                    const aiResponse = await tryAIResponse(pendingQ, from, session.profile, null);
                    
                    if (aiResponse) {
                        console.log(`✅ IA respondeu pergunta pendente`);
                        responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                        session.menu = 'feedback_ia';
                        session.lastQuestion = pendingQ;
                    } else {
                        console.log(`❌ IA falhou ao responder pergunta pendente`);
                        session.pendingQuestion = pendingQ;
                        session.menu = 'offering_transfer';
                        responseMsg = `Entendi sua pergunta: "${pendingQ}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                    }
                } else {
                    session.menu = 'categories';
                    responseMsg = '🚴 ENTREGADOR - Escolha uma categoria:\n\n' +
                        '1. 🚚 Entrega\n' +
                        '2. 💰 Ganhos e pagamentos\n' +
                        '3. 📲 App do entregador\n' +
                        '4. ⚠️ Segurança\n\n' +
                        'Digite o número da categoria\nDigite MENU para voltar\n\n💡 Ou faça uma pergunta livre!';
                }
            }
            else if (incomingMsg === '3') {
                session.profile = 'lojista';
                
                // ✅ CORREÇÃO CRÍTICA: Processar pergunta pendente se existir
                if (session.pendingQuestion) {
                    console.log(`🎯 Processando pergunta pendente após seleção de perfil: "${session.pendingQuestion}"`);
                    const pendingQ = session.pendingQuestion;
                    session.pendingQuestion = null;
                    
                    const aiResponse = await tryAIResponse(pendingQ, from, session.profile, null);
                    
                    if (aiResponse) {
                        console.log(`✅ IA respondeu pergunta pendente`);
                        responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                        session.menu = 'feedback_ia';
                        session.lastQuestion = pendingQ;
                    } else {
                        console.log(`❌ IA falhou ao responder pergunta pendente`);
                        session.pendingQuestion = pendingQ;
                        session.menu = 'offering_transfer';
                        responseMsg = `Entendi sua pergunta: "${pendingQ}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                    }
                } else {
                    session.menu = 'categories';
                    responseMsg = '🏪 LOJISTA - Escolha uma categoria:\n\n' +
                        '1. 🧾 Pedidos\n' +
                        '2. 🛵 Entregadores\n' +
                        '3. 💰 Financeiro\n' +
                        '4. 📲 App / Sistema\n\n' +
                        'Digite o número da categoria\nDigite MENU para voltar\n\n💡 Ou faça uma pergunta livre!';
                }
            }
            else {
                responseMsg = `${session.clientName}, por favor escolha um perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
            }
        }

        // ===== MENU DE CATEGORIAS =====
        else if (session.menu === 'categories') {
            const num = parseInt(incomingMsg);

            // ✨ Reconhecer perguntas livres em vez de números
            if (isFreestyleQuestion(incomingMsg)) {
                // 🔍 Verificar se tem dados suficientes
                const missingDataMsg = getMissingDataMessage(session, from);
                
                if (missingDataMsg) {
                    // Faltam dados, pedir antes de responder
                    console.log(`⚠️ Dados incompletos para "${incomingMsg}" do usuário ${from}`);
                    responseMsg = missingDataMsg;
                    
                    // Se faltava nome, volta para welcome
                    if (!session.clientName) {
                        session.menu = 'welcome';
                    }
                    // Se faltava perfil, vai para seleção de perfil
                    else if (!session.profile) {
                        session.menu = 'main';
                    }
                } else {
                    // Tem todos os dados, pode responder com IA
                    console.log(`🤖 Detectada pergunta livre com dados completos: "${incomingMsg}" do usuário ${from}`);
                    const aiResponse = await tryAIResponse(incomingMsg, from, session.profile, session.category);
                    if (aiResponse) {
                        console.log(`✅ Resposta IA obtida`);
                        responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                        session.menu = 'feedback_ia';
                        session.lastQuestion = incomingMsg;
                    } else {
                        console.log(`❌ Falha ao obter resposta IA para: "${incomingMsg}"`);
                        responseMsg = '⚠️ Desculpe, tive uma dificuldade em processar sua pergunta.\n\nPor favor, tente:\n\n1️⃣ Reformular a pergunta\n2️⃣ Usar um número (1-4) para as categorias\n3️⃣ Falar com um atendente\n\nDigite 1, 2, 3 ou 4 para continuar.';
                    }
                }
            }
            else if (num >= 1 && num <= 4 && session.profile) {
                session.menu = 'questions';
                session.category = num;

                const categorias = getProfileCategories(session.profile);
                if (!categorias || num > categorias.length) {
                    responseMsg = '❌ Categoria inválida. Por favor, escolha entre 1 e 4.';
                } else {
                    const cat = categorias[num - 1];
                    if (cat && cat.perguntas && cat.perguntas.length > 0) {
                        responseMsg = `${cat.nome}:\n\n` +
                            cat.perguntas.map((opt, index) => `${index + 1}. ${opt.question}`).join('\n') +
                            '\n\nDigite o número da pergunta\nDigite 0 para voltar às categorias\nDigite MENU para o início\n\n💡 Ou faça uma pergunta livre!';
                    } else {
                        responseMsg = '❌ Esta categoria não possui perguntas cadastradas.';
                        session.menu = 'categories';
                    }
                }
            }
            else {
                responseMsg = '🤔 Não entendi. Você pode:\n\n✅ Digitar um número de 1 a 4\n💬 Fazer uma pergunta (ex: "Qual é o tempo de entrega?")';
            }
        }

        // ===== MENU DE FEEDBACK DA IA =====
        else if (session.menu === 'feedback_ia') {
            // ===== DETECÇÃO DE FOLLOW-UP (PERGUNTA DE ACOMPANHAMENTO) =====
            // Se cliente faz uma pergunta de follow-up (pedindo esclarecimento, mais detalhes, etc)
            if (isFollowUpQuestion(incomingMsg) && session.category && session.lastQuestion) {
                console.log(`💬 Follow-up detectado: "${incomingMsg}" relacionado à categoria ${session.category}`);
                
                // O cliente quer mais esclarecimento sobre a resposta anterior
                // Tentar IA com prompt expandido pedindo mais detalhes
                const expandedMessage = `${session.lastQuestion}. Cliente pediu esclarecimento/mais detalhes dizendo: "${incomingMsg}". Por favor, explique de forma mais detalhada, com exemplos se possível.`;
                
                const detailedResponse = await tryAIResponse(expandedMessage, from, session.profile, session.category);
                
                if (detailedResponse) {
                    console.log(`✅ Resposta IA expandida obtida`);
                    responseMsg = `📚 Explicação mais detalhada:\n\n${detailedResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                    session.menu = 'feedback_ia';
                    
                    const twiml = new twilio.twiml.MessagingResponse();
                    twiml.message(responseMsg);
                    res.writeHead(200, { 'Content-Type': 'text/xml' });
                    res.end(twiml.toString());
                    return;
                } else {
                    // IA falhou ao expandir resposta, oferece atendente
                    console.log(`❌ IA falhou ao expandir resposta`);
                    session.pendingQuestion = incomingMsg;
                    session.menu = 'offering_transfer';
                    
                    responseMsg = `Entendi que você quer mais detalhes sobre: "${session.lastQuestion}"\n\nParece ser um assunto que nosso atendente pode explicar melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                    
                    const twiml = new twilio.twiml.MessagingResponse();
                    twiml.message(responseMsg);
                    res.writeHead(200, { 'Content-Type': 'text/xml' });
                    res.end(twiml.toString());
                    return;
                }
            }
            
            // ===== DETECÇÃO DE PERGUNTA DERIVADA DA CATEGORIA =====
            // Se cliente faz uma pergunta relacionada à mesma categoria
            if (isFreestyleQuestion(incomingMsg) && session.category && session.lastQuestion && session.profile) {
                const newCategory = detectCategoryFromMessage(incomingMsg, session.profile);
                
                // Se a pergunta é sobre a mesma categoria ou sem categoria específica detectada
                if (!newCategory || newCategory === session.category) {
                    console.log(`📌 Pergunta derivada da categoria ${session.category}: "${incomingMsg}"`);
                    
                    // Tentar responder com IA mantendo contexto da categoria
                    const aiResponse = await tryAIResponse(incomingMsg, from, session.profile, session.category);
                    
                    if (aiResponse) {
                        console.log(`✅ Resposta IA obtida para pergunta derivada`);
                        responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                        session.menu = 'feedback_ia';
                        session.lastQuestion = incomingMsg;
                        
                        const twiml = new twilio.twiml.MessagingResponse();
                        twiml.message(responseMsg);
                        res.writeHead(200, { 'Content-Type': 'text/xml' });
                        res.end(twiml.toString());
                        return;
                    } else {
                        // IA falhou
                        console.log(`❌ IA falhou para pergunta derivada`);
                        session.pendingQuestion = incomingMsg;
                        session.menu = 'offering_transfer';
                        
                        responseMsg = `Entendi sua pergunta: "${incomingMsg}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                        
                        const twiml = new twilio.twiml.MessagingResponse();
                        twiml.message(responseMsg);
                        res.writeHead(200, { 'Content-Type': 'text/xml' });
                        res.end(twiml.toString());
                        return;
                    }
                }
            }
            
            // ===== OPÇÕES DE BOTÃO PADRÃO =====
            if (incomingMsg === '1') {
                // Cliente quer fazer mais perguntas
                session.menu = 'awaiting_question';
                responseMsg = `🤔 Qual é sua próxima pergunta?\n\nVocê pode perguntar sobre qualquer coisa relacionada aos nossos serviços, ou escolher uma categoria:\n\n1. 📦 ${session.profile === 'cliente' ? 'Pedido' : session.profile === 'entregador' ? 'Entrega' : 'Pedidos'}\n2. 💳 ${session.profile === 'cliente' ? 'Pagamento' : session.profile === 'entregador' ? 'Ganhos' : 'Entregadores'}\n3. 🧾 ${session.profile === 'cliente' ? 'Conta / App' : session.profile === 'entregador' ? 'App do entregador' : 'Financeiro'}\n4. ⭐ ${session.profile === 'cliente' ? 'Avaliação e suporte' : session.profile === 'entregador' ? 'Segurança' : 'App / Sistema'}\n\n💬 Ou faça sua pergunta livremente!`;
            }
            else if (incomingMsg === '2') {
                session.menu = 'aguardando_descricao';
                responseMsg = 'Estamos redirecionando para um de nossos atendentes.\n\nPara que possamos atendê-lo melhor, por favor descreva em poucas palavras o motivo do seu contato:';
            }
            else if (incomingMsg === '3') {
                session.menu = 'categories';
                responseMsg = (session.profile === 'cliente' ? '👤 CLIENTE - Escolha uma categoria:\n\n1. 📦 Pedido\n2. 💳 Pagamento\n3. 🧾 Conta / App\n4. ⭐ Avaliação e suporte' :
                              session.profile === 'entregador' ? '🚴 ENTREGADOR - Escolha uma categoria:\n\n1. 🚚 Entrega\n2. 💰 Ganhos e pagamentos\n3. 📲 App do entregador\n4. ⚠️ Segurança' :
                              '🏪 LOJISTA - Escolha uma categoria:\n\n1. 🧾 Pedidos\n2. 🛵 Entregadores\n3. 💰 Financeiro\n4. 📲 App / Sistema') + 
                    '\n\nDigite o número da categoria\nDigite MENU para voltar';
            }
            else if (incomingMsg === '4') {
                session.menu = 'main';
                session.profile = null;
                session.category = null;
                const nome = session.clientName || 'você';
                responseMsg = `Olá, ${nome}! Bem-vindo ao ChatBot Xico Leva.\n\nSelecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
            }
            else {
                responseMsg = 'Por favor, escolha uma opção:\n\n1. ✅ Obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal\n\n💬 Digite SAIR para encerrar a conversa';
            }
        }

        // ===== AGUARDANDO PRÓXIMA PERGUNTA =====
        else if (session.menu === 'awaiting_question') {
            // Cliente digita sua próxima pergunta
            const nextQuestion = incomingMsg.trim();
            
            // Se for número (escolheu categoria)
            if (/^\d+$/.test(nextQuestion)) {
                const catNum = parseInt(nextQuestion);
                if (catNum >= 1 && catNum <= 4) {
                    session.category = catNum;
                    session.menu = 'questions';
                    
                    // Validar se perfil existe
                    if (!session.profile) {
                        session.menu = 'main';
                        responseMsg = `Para escolher uma categoria, primeiro selecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
                    } else {
                        // Redirecionar para menu de perguntas da categoria
                        const categorias = getProfileCategories(session.profile);
                        if (categorias && categorias[catNum - 1]) {
                            const cat = categorias[catNum - 1];
                            responseMsg = `${cat.nome}:\n\n` +
                                cat.perguntas.map((opt, index) => `${index + 1}. ${opt.question}`).join('\n') +
                                '\n\nDigite o número da pergunta\nDigite 0 para voltar às categorias\nDigite MENU para o início\n\n💡 Ou faça uma pergunta livre!';
                        } else {
                            session.menu = 'categories';
                            responseMsg = '✅ Que bom! 😊\n\nEscolha uma categoria para mais perguntas:' + 
                                (session.profile === 'cliente' ? '\n\n1. 📦 Pedido\n2. 💳 Pagamento\n3. 🧾 Conta / App\n4. ⭐ Avaliação e suporte' :
                                 session.profile === 'entregador' ? '\n\n1. 🚚 Entrega\n2. 💰 Ganhos e pagamentos\n3. 📲 App do entregador\n4. ⚠️ Segurança' :
                                 '\n\n1. 🧾 Pedidos\n2. 🛵 Entregadores\n3. 💰 Financeiro\n4. 📲 App / Sistema');
                        }
                    }
                } else {
                    responseMsg = '❌ Opção inválida. Por favor, escolha uma categoria (1-4) ou faça sua pergunta:';
                }
            }
            // Se for pergunta livre
            else if (isFreestyleQuestion(nextQuestion)) {
                console.log(`🤖 Pergunta livre após feedback: "${nextQuestion}"`);
                
                // Tentar resposta pré-definida
                let responseText = handleDeliveryQuestion(nextQuestion, session.profile);
                
                if (responseText) {
                    responseMsg = `${responseText}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                    session.menu = 'feedback_ia';
                } else {
                    // Tentar IA
                    const aiResponse = await tryAIResponse(nextQuestion, from, session.profile, session.category);
                    if (aiResponse) {
                        responseMsg = `🤖 IA Resposta:\n\n${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                        session.menu = 'feedback_ia';
                    } else {
                        // IA falhou
                        session.pendingQuestion = nextQuestion;
                        session.menu = 'offering_transfer';
                        responseMsg = `Entendi que você perguntou: "${nextQuestion}"\n\nParece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
                    }
                }
            }
            else {
                responseMsg = '❌ Desculpe, não consegui identificar sua pergunta.\n\nPor favor, faça uma pergunta clara ou escolha uma categoria (1-4):\n\n1. 📦 Pedido\n2. 💳 Pagamento\n3. 🧾 Conta / App\n4. ⭐ Avaliação e suporte';
            }
        }

        // ===== MENU DE PERGUNTAS ===
        else if (session.menu === 'questions') {
            const num = parseInt(incomingMsg);

            // ✨ Reconhecer perguntas livres em vez de números
            if (isFreestyleQuestion(incomingMsg)) {
                console.log(`🤖 Detectada pergunta livre: "${incomingMsg}" do usuário ${from}`);
                const aiResponse = await tryAIResponse(incomingMsg, from, session.profile, session.category);
                if (aiResponse) {
                    console.log(`✅ Resposta IA obtida`);
                    responseMsg = `🤖 IA Resposta:\n\n${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias`;
                    session.menu = 'feedback_ia';
                } else {
                    console.log(`❌ Falha ao obter resposta IA para: "${incomingMsg}"`);
                    responseMsg = '⚠️ Desculpe, tive uma dificuldade em processar sua pergunta.\n\nPor favor, tente:\n\n1️⃣ Reformular a pergunta\n2️⃣ Escolher um número de pergunta acima\n3️⃣ Falar com um atendente\n\nDigite o número da pergunta, 0 para voltar ou uma nova pergunta.';
                }
            }
            else if (incomingMsg === '0') {
                // Volta para categorias
                session.menu = 'categories';
                session.category = null;

                if (session.profile === 'cliente') {
                    responseMsg = '👤 CLIENTE - Escolha uma categoria:\n\n' +
                        '1. 📦 Pedido\n' +
                        '2. 💳 Pagamento\n' +
                        '3. 🧾 Conta / App\n' +
                        '4. ⭐ Avaliação e suporte\n\n' +
                        'Digite o número da categoria\nDigite MENU para voltar';
                }
                else if (session.profile === 'entregador') {
                    responseMsg = '🚴 ENTREGADOR - Escolha uma categoria:\n\n' +
                        '1. 🚚 Entrega\n' +
                        '2. 💰 Ganhos e pagamentos\n' +
                        '3. 📲 App do entregador\n' +
                        '4. ⚠️ Segurança\n\n' +
                        'Digite o número da categoria\nDigite MENU para voltar';
                }
                else if (session.profile === 'lojista') {
                    responseMsg = '🏪 LOJISTA - Escolha uma categoria:\n\n' +
                        '1. 🧾 Pedidos\n' +
                        '2. 🛵 Entregadores\n' +
                        '3. 💰 Financeiro\n' +
                        '4. 📲 App / Sistema\n\n' +
                        'Digite o número da categoria\nDigite MENU para voltar';
                }
            }
            else if (!isNaN(num) && num > 0) {
                let faqItem = null;
                
                // Validar se perfil e categoria existem
                if (!session.profile || !session.category) {
                    responseMsg = '❌ Erro: Perfil ou categoria não definidos. Digite MENU para recomeçar.';
                } else {
                    const categorias = getProfileCategories(session.profile);
                    
                    if (!categorias || session.category < 1 || session.category > categorias.length) {
                        responseMsg = '❌ Categoria inválida. Digite 0 para voltar às categorias.';
                    } else {
                        const cat = categorias[session.category - 1];
                        
                        if (cat && cat.perguntas && num <= cat.perguntas.length) {
                            faqItem = cat.perguntas[num - 1];
                        }

                        if (faqItem) {
                            session.menu = 'feedback';
                            session.lastQuestion = faqItem.question;
                            session.lastAnswer = faqItem.answer;
                            responseMsg = `❓ ${faqItem.question}\n\n✅ ${faqItem.answer}\n\n━━━━━━━━━━━━━━━━━━━━\n\nSua dúvida foi solucionada?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n\nDigite 1 ou 2`;
                        } else {
                            responseMsg = `Número inválido. Esta categoria tem ${cat.perguntas.length} perguntas. Digite um número válido ou 0 para voltar.`;
                        }
                    }
                }
            }
            else {
                responseMsg = 'Número inválido. Digite o número da pergunta, 0 para voltar ou MENU.';
            }
        }

        // ===== MENU DE FEEDBACK =====
        else if (session.menu === 'feedback') {
            if (incomingMsg === '1') {
                // Cliente satisfeito, voltar para perguntas
                if (!session.category || !session.profile) {
                    // Se não tem categoria/perfil, voltar para categorias
                    session.menu = 'categories';
                    responseMsg = '✅ Que bom que conseguimos ajudar!\n\nEscolha uma categoria para mais perguntas ou digite MENU.';
                } else {
                    session.menu = 'questions';
                    responseMsg = '✅ Que bom que conseguimos ajudar!\n\nDigite outro número para ver outra pergunta\nDigite 0 para voltar às categorias\nDigite MENU para o início';
                }
            }
            else if (incomingMsg === '2') {
                session.menu = 'aguardando_descricao';
                responseMsg = 'Estamos redirecionando para um de nossos atendentes.\n\n' +
                    'Para que possamos atendê-lo melhor, por favor descreva em poucas palavras o motivo do seu contato:';
            }
            else if (/^menu$/i.test(incomingMsg)) {
                // Permitir comando MENU
                session.menu = 'main';
                session.profile = null;
                session.category = null;
                const nome = session.clientName || 'você';
                responseMsg = `Olá, ${nome}! Bem-vindo ao ChatBot Xico Leva.\n\nSelecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
            }
            else {
                responseMsg = 'Por favor, escolha:\n\n1. ✅ Sim, dúvida solucionada\n2. 📞 Falar com atendente\n\n━━━━━━━━━━━━━━━━━━━━\n💡 MENU - Voltar ao início\n💬 SAIR - Encerrar conversa';
            }
        }

        // ===== AGUARDANDO DESCRIÇÃO =====
        // ===== OFERTA DE TRANSFERÊNCIA PARA ATENDENTE =====
        else if (session.menu === 'offering_transfer') {
            // Resposta do cliente sobre aceitar transferência
            if (incomingMsg === '1') {
                // Cliente quer falar com atendente
                console.log(`✅ Cliente ${from} aceitou transferência`);
                session.menu = 'aguardando_descricao';
                responseMsg = `Ótimo! Estamos redirecionando para um de nossos atendentes.\n\nAntes de conectar com o atendente, me ajude descrevendo melhor sua pergunta:\n\n"${session.pendingQuestion}"\n\nPode adicionar mais detalhes?`;
            }
            else if (incomingMsg === '2') {
                // Cliente quer reformular a pergunta
                console.log(`🔄 Cliente ${from} quer reformular pergunta`);
                session.menu = 'reformulating_question';
                responseMsg = `Sem problema! 😊\n\nPode reformular sua pergunta que tentarei responder novamente.\n\nDigite sua pergunta de forma diferente:`;
            }
            else if (incomingMsg === '3') {
                // Cliente quer voltar ao menu
                console.log(`📋 Cliente ${from} voltando ao menu`);
                session.menu = 'main';
                session.profile = null;
                session.category = null;
                session.pendingQuestion = null;
                const nome = session.clientName || 'você';
                responseMsg = `Olá, ${nome}! Bem-vindo ao ChatBot Xico Leva.\n\nSelecione seu perfil:\n\n1. 👤 Cliente\n2. 🚴 Entregador\n3. 🏪 Lojista`;
            }
            else {
                // Resposta inválida
                responseMsg = `Desculpe, não entendi sua resposta.\n\nVocê gostaria de ser transferido para um atendente?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Reformular pergunta\n3. 📋 Menu principal`;
            }
        }

        // ===== REFORMULANDO PERGUNTA =====
        else if (session.menu === 'reformulating_question') {
            // Cliente enviou a pergunta reformulada
            const reformulatedQuestion = incomingMsg.trim();
            console.log(`📝 Pergunta reformulada: "${reformulatedQuestion}"`);
            
            // Limpar a pergunta pendente anterior
            session.pendingQuestion = null;
            
            // 1️⃣ PRIMEIRO: Tentar responder com informação pré-definida
            let responseText = handleDeliveryQuestion(reformulatedQuestion, session.profile);
            
            if (responseText) {
                console.log(`✅ Resposta pré-definida encontrada para pergunta reformulada`);
                responseMsg = `${responseText}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                session.menu = 'feedback_ia';
                session.lastQuestion = reformulatedQuestion;
            } else {
                // 2️⃣ SEGUNDO: Tentar com IA
                const aiResponse = await tryAIResponse(reformulatedQuestion, from, session.profile, session.category);
                
                if (aiResponse) {
                    console.log(`✅ IA conseguiu responder pergunta reformulada`);
                    responseMsg = `${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━━\n\nPrecisa de mais ajuda?\n\n1. ✅ Sim, obrigado!\n2. 📞 Falar com atendente\n3. 🔙 Voltar às categorias\n4. 📋 Menu principal`;
                    session.menu = 'feedback_ia';
                    session.lastQuestion = reformulatedQuestion;
                } else {
                    // 3️⃣ TERCEIRO: IA falhou novamente, oferecer atendente
                    console.log(`❌ IA falhou novamente com pergunta reformulada`);
                    session.pendingQuestion = reformulatedQuestion;
                    session.menu = 'offering_transfer';
                    responseMsg = `Entendi sua pergunta reformulada:\n\n"${reformulatedQuestion}"\n\nAinda parece ser um assunto que nosso atendente pode resolver melhor! 😊\n\n📞 Quer ser transferido para falar com um especialista?\n\n1. ✅ Sim, quero falar com atendente\n2. 🔙 Tentar reformular novamente\n3. 📋 Menu principal`;
                }
            }
        }

        else if (session.menu === 'aguardando_descricao') {
            const descricaoCliente = incomingMsg;

            // Monta nomes legíveis
            const perfilNomes = {
                'cliente': '👤 Cliente',
                'entregador': '🚴 Entregador',
                'lojista': '🏪 Lojista'
            };

            const categoriaNomes = {
                'cliente': ['📦 Pedido', '💳 Pagamento', '🧾 Conta / App', '⭐ Avaliação e suporte'],
                'entregador': ['🚚 Entrega', '💰 Ganhos e pagamentos', '📲 App do entregador', '⚠️ Segurança'],
                'lojista': ['🧾 Pedidos', '🛵 Entregadores', '💰 Financeiro', '📲 App / Sistema']
            };

            // Monta contexto completo para o ticket
            const ticketInfo = `${perfilNomes[session.profile] || session.profile} | ` +
                `${categoriaNomes[session.profile] ? categoriaNomes[session.profile][session.category - 1] : 'N/A'} | ` +
                `${session.lastQuestion || 'N/A'} | ${descricaoCliente}`;

            // Extrai apenas o número do cliente (remove whatsapp:+)
            const clientNumber = from.replace('whatsapp:', '');

            // Cria ticket no Jira (primeira vez sem o ticketKey para gerar um temporário)
            const jiraTicket = await createJiraTicket({
                clientNumber: clientNumber,
                clientName: session.clientName || 'Cliente',
                profile: perfilNomes[session.profile] || session.profile,
                category: categoriaNomes[session.profile] ? categoriaNomes[session.profile][session.category - 1] : 'N/A',
                question: session.lastQuestion || 'N/A',
                description: descricaoCliente,
                ticketKey: 'TEMP' // Será substituído pelo real após criação
            });

            // Adiciona ID do ticket Jira ao contexto se foi criado com sucesso
            const ticketInfoComJira = jiraTicket 
                ? `${ticketInfo} | Ticket Jira: ${jiraTicket.key}`
                : ticketInfo;

            // Cria mensagem pré-preenchida para o WhatsApp do atendente
            const ticketKey = jiraTicket ? jiraTicket.key : 'em processamento';
            const mensagemAtendente = `Olá, ${session.clientName || 'Cliente'}!\n\nDarei continuidade ao seu atendimento referente ao protocolo ${ticketKey}.\n\nObrigado por aguardar.`;
            const whatsappLinkAtendente = `https://wa.me/${clientNumber.replace(/\D/g, '')}?text=${encodeURIComponent(mensagemAtendente)}`;

            // Registra o handoff ativo (atendente -> cliente)
            activeHandoffs['whatsapp:+5511943867389'] = from;
            console.log(`Handoff registrado: atendente -> ${from}`);

            // Envia template de handoff para o atendente usando API Twilio
            twilioClient.messages.create({
                from: req.body.To,                           // Número do bot Twilio
                to: 'whatsapp:+5511943867389',               // Número do atendente
                contentSid: 'HX620cf91cf47af30187361cb6b10d9752', // Template ID
                contentVariables: JSON.stringify({
                    "1": whatsappLinkAtendente,   // Link do WhatsApp com mensagem pré-preenchida
                    "2": ticketInfoComJira      // Informações do ticket + ID Jira
                })
            }).catch(err => {
                console.error('Erro ao enviar template de handoff:', err);
            });

            // Responde ao cliente informando o número que entrará em contato
            responseMsg = '✅ Seu pedido foi encaminhado para nossa equipe de atendimento!\n\n' +
                '📞 Você receberá uma mensagem do número:\n' +
                '+55 11 94386-7389\n\n' +
                '👉 Este é o número do nosso atendente que cuidará do seu caso.\n\n' +
                'Aguarde o contato em breve!\n\n' +
                '💬 Se preferir voltar ao menu automático, digite MENU';

            // NÃO reseta a sessão completamente - mantém em estado de atendimento
            // A sessão será gerenciada pelo activeHandoffs
        }

        const twiml = new twilio.twiml.MessagingResponse();
        twiml.message(responseMsg);
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml.toString());


    } catch (error) {
        console.error('Erro no endpoint /whatsapp:', error);
        res.status(500).send('Erro interno do servidor');
    }
});

// ============================================
// ENDPOINTS ADICIONAIS
// ============================================

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        version: '1.0.0 (Legacy Optimized)',
        chatgpt: chatgpt ? 'available' : 'unavailable',
        activeSessions: Object.keys(userSessions).length,
        activeHandoffs: Object.keys(activeHandoffs).length
    });
});

// Recarregar configuração (útil para desenvolvimento)
app.post('/reload-config', (req, res) => {
    try {
        const newFlow = JSON.parse(
            fs.readFileSync(path.join(__dirname, 'conversation-flow.json'), 'utf8')
        );
        Object.assign(conversationFlow, newFlow);
        console.log('✅ Configuração recarregada:', conversationFlow.version);
        res.json({ success: true, version: conversationFlow.version });
    } catch (error) {
        console.error('❌ Erro ao recarregar configuração:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// SERVIDOR
// ============================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\n🤖 ChatBot XicoLeva v1.0 (Legacy)`);
    console.log(`📡 Servidor rodando na porta ${PORT}`);
    console.log(`✅ Configuração carregada: ${conversationFlow.version}`);
    console.log(`🤖 ChatGPT: ${chatgpt ? 'Disponível' : 'Indisponível'}`);
    console.log(`\n📋 Endpoints disponíveis:`);
    console.log(`   POST /whatsapp - Webhook Twilio`);
    console.log(`   GET  /health - Health check`);
    console.log(`   POST /reload-config - Recarregar configuração\n`);
});