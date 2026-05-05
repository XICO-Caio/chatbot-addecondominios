/**
 * JiraService
 * 
 * Responsabilidade: Criar tickets no Jira
 * SOLID: Single Responsibility - Apenas interage com Jira
 */
class JiraService {
  constructor(jiraEmail, jiraToken, projectKey = 'SW', healthMonitor = null) {
    this.jiraEmail = jiraEmail;
    this.jiraToken = jiraToken;
    this.projectKey = projectKey;
    this.jiraUrl = 'https://xico-leva.atlassian.net/rest/api/3/issue';
    this.healthMonitor = healthMonitor;
  }

  /**
   * Cria um ticket no Jira
   * @param {Object} ticketData
   * @returns {Promise<Object>}
   */
  async createTicket(ticketData) {
    const {
      clientNumber,
      clientName,
      profile,
      category,
      question,
      description,
      ticketKey
    } = ticketData;

    // Verificar se as credenciais estão configuradas
    if (!this.jiraEmail || !this.jiraToken) {
      console.error('❌ Credenciais do Jira não configuradas');
      return {
        success: false,
        error: 'Credenciais do Jira não configuradas. Verifique JIRA_EMAIL e JIRA_API_TOKEN no .env'
      };
    }

    try {
      console.log('🎫 Criando ticket no Jira...');
      console.log(`   Cliente: ${clientName}`);
      console.log(`   Perfil: ${profile}`);
      console.log(`   Categoria: ${category}`);
      
      const jiraAuth = Buffer.from(
        `${this.jiraEmail}:${this.jiraToken}`
      ).toString('base64');

      const whatsappNumber = clientNumber.replace(/\D/g, '');
      const initialProtocol = ticketKey || 'em processamento';
      const initialWhatsappUrl = this.buildWhatsappUrl(clientName, whatsappNumber, initialProtocol);

      const issueData = this.buildIssueData({
        clientName,
        clientNumber,
        whatsappUrl: initialWhatsappUrl,
        profile,
        category,
        question,
        description
      });

      // Adicionar timeout e AbortController
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000); // 15 segundos

      try {
        const response = await fetch(this.jiraUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${jiraAuth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(issueData),
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ Erro HTTP do Jira:', response.status);
          console.error('❌ Resposta:', errorText);
          throw new Error(`Erro ao criar ticket no Jira: ${response.status} - ${errorText}`);
        }

        const result = await response.json();
        console.log('✅ Ticket criado no Jira com sucesso!');
        console.log(`   Key: ${result.key}`);
        console.log(`   URL: https://xico-leva.atlassian.net/browse/${result.key}`);

        const finalWhatsappUrl = this.buildWhatsappUrl(clientName, whatsappNumber, result.key);
        if (finalWhatsappUrl !== initialWhatsappUrl) {
          await this.updateIssueDescription(result.key, {
            clientName,
            clientNumber,
            whatsappUrl: finalWhatsappUrl,
            profile,
            category,
            question,
            description
          }, jiraAuth);
        }

        if (this.healthMonitor) this.healthMonitor.recordJiraCall(true);

        return {
          success: true,
          ticketKey: result.key,
          ticketUrl: `https://xico-leva.atlassian.net/browse/${result.key}`
        };
      } catch (fetchError) {
        clearTimeout(timeout);
        if (fetchError.name === 'AbortError') {
          throw new Error('Timeout: Jira não respondeu em 15 segundos');
        }
        throw fetchError;
      }
    } catch (error) {
      console.error('❌ Erro ao criar ticket no Jira:', error.message);
      if (this.healthMonitor) this.healthMonitor.recordJiraCall(false);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Constrói objeto de dados do Jira
   * @param {Object} data
   * @returns {Object}
   */
  buildIssueData(data) {
    const { clientName, profile } = data;

    return {
      fields: {
        project: { key: this.projectKey },
        summary: `Atendimento - ${clientName} (${profile})`,
        description: this.buildIssueDescription(data),
        issuetype: { name: 'Task' }
      }
    };
  }

  /**
   * Constrói descrição do ticket para Jira
   * @param {Object} data
   * @returns {Object}
   */
  buildIssueDescription(data) {
    const { clientName, clientNumber, whatsappUrl, profile, category, question, description } = data;

    return {
      type: 'doc',
      version: 1,
      content: [
        this.createParagraph('👤 Nome: ', clientName, true),
        this.createParagraph('📱 Telefone: ', clientNumber, true),
        this.createParagraph('💬 Abrir WhatsApp: ', whatsappUrl, true, whatsappUrl),
        this.createParagraph('👤 Perfil: ', profile, true),
        this.createParagraph('📂 Categoria: ', category, true),
        this.createParagraph('❓ Pergunta consultada: ', question || 'N/A', true),
        this.createParagraph('💬 Descrição do cliente: ', description, true),
        this.createParagraph('⏰ Timestamp: ', new Date().toLocaleString('pt-BR'), true)
      ]
    };
  }

  /**
   * Monta URL do WhatsApp com protocolo
   * @param {string} clientName
   * @param {string} whatsappNumber
   * @param {string} protocol
   * @returns {string}
   */
  buildWhatsappUrl(clientName, whatsappNumber, protocol) {
    const mensagemAutomatica = `Olá, ${clientName}!\n\nDarei continuidade ao seu atendimento referente ao protocolo ${protocol}.\n\nObrigado por aguardar.`;
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(mensagemAutomatica)}`;
  }

  /**
   * Atualiza descrição do ticket no Jira
   * @param {string} issueKey
   * @param {Object} data
   * @param {string} jiraAuth
   * @returns {Promise<void>}
   */
  async updateIssueDescription(issueKey, data, jiraAuth) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`https://xico-leva.atlassian.net/rest/api/3/issue/${issueKey}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Basic ${jiraAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fields: {
            description: this.buildIssueDescription(data)
          }
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const errorText = await response.text();
        console.warn('⚠️ Não foi possível atualizar a descrição do ticket:', response.status);
        console.warn('⚠️ Resposta:', errorText);
      }
    } catch (error) {
      clearTimeout(timeout);
      if (error.name === 'AbortError') {
        console.warn('⚠️ Timeout ao atualizar descrição do ticket no Jira');
        return;
      }
      console.warn('⚠️ Erro ao atualizar descrição do ticket no Jira:', error.message);
    }
  }

  /**
   * Cria parágrafo formatado para Jira
   * @param {string} label
   * @param {string} value
   * @param {boolean} boldLabel
   * @param {string} link
   * @returns {Object}
   */
  createParagraph(label, value, boldLabel = false, link = null) {
    const content = [];
    
    if (label) {
      content.push({
        type: 'text',
        text: label,
        marks: boldLabel ? [{ type: 'strong' }] : []
      });
    }
    
    if (link) {
      content.push({
        type: 'text',
        text: value,
        marks: [{
          type: 'link',
          attrs: { href: link }
        }]
      });
    } else {
      content.push({
        type: 'text',
        text: value
      });
    }

    return {
      type: 'paragraph',
      content
    };
  }
}

module.exports = JiraService;
