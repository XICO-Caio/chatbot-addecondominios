const JiraService = require('../../src/services/JiraService');

// Mock do fetch global
global.fetch = jest.fn();

describe('JiraService', () => {
  let jiraService;
  const mockEmail = 'test@example.com';
  const mockToken = 'test-token-123';
  const mockProjectKey = 'TEST';

  beforeEach(() => {
    jiraService = new JiraService(mockEmail, mockToken, mockProjectKey);
    fetch.mockClear();
  });

  describe('Construtor', () => {
    test('deve inicializar com credenciais corretas', () => {
      expect(jiraService.jiraEmail).toBe(mockEmail);
      expect(jiraService.jiraToken).toBe(mockToken);
      expect(jiraService.projectKey).toBe(mockProjectKey);
      expect(jiraService.jiraUrl).toBe('https://xico-leva.atlassian.net/rest/api/3/issue');
    });

    test('deve usar project key padrão "SW" se não fornecido', () => {
      const defaultService = new JiraService(mockEmail, mockToken);
      expect(defaultService.projectKey).toBe('SW');
    });
  });

  describe('createTicket', () => {
    const mockTicketData = {
      clientNumber: 'whatsapp:+5511999999999',
      clientName: 'João Silva',
      profile: '👤 Cliente',
      category: '📦 Pedido',
      question: 'Onde está meu pedido?',
      description: 'Meu pedido não chegou',
      ticketKey: 'TEMP-123'
    };

    test('deve retornar erro se credenciais não estiverem configuradas', async () => {
      const noCredService = new JiraService(null, null);
      
      const result = await noCredService.createTicket(mockTicketData);
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Credenciais do Jira não configuradas');
    });

    test('deve criar ticket com sucesso', async () => {
      const mockResponse = {
        key: 'TEST-123',
        id: '10001'
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const result = await jiraService.createTicket(mockTicketData);

      expect(result.success).toBe(true);
      expect(result.ticketKey).toBe('TEST-123');
      expect(result.ticketUrl).toBe('https://xico-leva.atlassian.net/browse/TEST-123');
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('deve enviar dados corretos na requisição', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ key: 'TEST-123' })
      });

      await jiraService.createTicket(mockTicketData);

      const fetchCall = fetch.mock.calls[0];
      expect(fetchCall[0]).toBe('https://xico-leva.atlassian.net/rest/api/3/issue');
      
      const options = fetchCall[1];
      expect(options.method).toBe('POST');
      expect(options.headers['Content-Type']).toBe('application/json');
      expect(options.headers['Authorization']).toContain('Basic');

      const body = JSON.parse(options.body);
      expect(body.fields.project.key).toBe(mockProjectKey);
      expect(body.fields.summary).toContain('João Silva');
      expect(body.fields.issuetype.name).toBe('Task');
    });

    test('deve incluir link do WhatsApp na descrição', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ key: 'TEST-123' })
      });

      await jiraService.createTicket(mockTicketData);

      const fetchCall = fetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      const description = body.fields.description;

      // Verifica se contém parágrafo com link do WhatsApp
      const whatsappParagraph = description.content.find(p => 
        p.content.some(c => c.text && c.text.includes('Abrir WhatsApp'))
      );
      
      expect(whatsappParagraph).toBeDefined();
    });

    test('deve lidar com erro HTTP', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized'
      });

      const result = await jiraService.createTicket(mockTicketData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('401');
    });

    test('deve lidar com erro de rede', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await jiraService.createTicket(mockTicketData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Network error');
    });

    test('deve usar autenticação Basic correta', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ key: 'TEST-123' })
      });

      await jiraService.createTicket(mockTicketData);

      const fetchCall = fetch.mock.calls[0];
      const authHeader = fetchCall[1].headers['Authorization'];
      
      // Decodifica o Basic auth
      const base64Credentials = authHeader.replace('Basic ', '');
      const credentials = Buffer.from(base64Credentials, 'base64').toString();
      
      expect(credentials).toBe(`${mockEmail}:${mockToken}`);
    });
  });

  describe('buildIssueData', () => {
    test('deve construir objeto com estrutura correta do Jira', () => {
      const data = {
        clientName: 'Maria Santos',
        clientNumber: '+5511888888888',
        whatsappUrl: 'https://wa.me/5511888888888',
        profile: '🚴 Entregador',
        category: '💰 Ganhos',
        question: 'Quando recebo?',
        description: 'Quero saber sobre pagamentos'
      };

      const issueData = jiraService.buildIssueData(data);

      expect(issueData.fields.project.key).toBe(mockProjectKey);
      expect(issueData.fields.summary).toContain('Maria Santos');
      expect(issueData.fields.summary).toContain('🚴 Entregador');
      expect(issueData.fields.issuetype.name).toBe('Task');
      expect(issueData.fields.description.type).toBe('doc');
      expect(issueData.fields.description.version).toBe(1);
    });

    test('deve incluir todos os campos necessários na descrição', () => {
      const data = {
        clientName: 'Pedro Costa',
        clientNumber: '+5511777777777',
        whatsappUrl: 'https://wa.me/5511777777777',
        profile: '🏪 Lojista',
        category: '📲 App',
        question: 'Como atualizar cardápio?',
        description: 'Preciso atualizar preços'
      };

      const issueData = jiraService.buildIssueData(data);
      const content = issueData.fields.description.content;

      // Verifica se todos os campos estão presentes
      const hasName = content.some(p => p.content.some(c => c.text && c.text.includes('Pedro Costa')));
      const hasPhone = content.some(p => p.content.some(c => c.text && c.text.includes('+5511777777777')));
      const hasProfile = content.some(p => p.content.some(c => c.text && c.text.includes('🏪 Lojista')));
      const hasCategory = content.some(p => p.content.some(c => c.text && c.text.includes('📲 App')));
      const hasQuestion = content.some(p => p.content.some(c => c.text && c.text.includes('Como atualizar cardápio?')));
      const hasDescription = content.some(p => p.content.some(c => c.text && c.text.includes('Preciso atualizar preços')));

      expect(hasName).toBe(true);
      expect(hasPhone).toBe(true);
      expect(hasProfile).toBe(true);
      expect(hasCategory).toBe(true);
      expect(hasQuestion).toBe(true);
      expect(hasDescription).toBe(true);
    });
  });

  describe('createParagraph', () => {
    test('deve criar parágrafo simples sem formatação', () => {
      const paragraph = jiraService.createParagraph('Label:', 'Valor');

      expect(paragraph.type).toBe('paragraph');
      expect(paragraph.content).toHaveLength(2);
      expect(paragraph.content[0].text).toBe('Label:');
      expect(paragraph.content[1].text).toBe('Valor');
    });

    test('deve criar parágrafo com label em negrito', () => {
      const paragraph = jiraService.createParagraph('Label:', 'Valor', true);

      expect(paragraph.content[0].marks).toEqual([{ type: 'strong' }]);
    });

    test('deve criar parágrafo com link', () => {
      const url = 'https://example.com';
      const paragraph = jiraService.createParagraph('Link:', url, true, url);

      const linkContent = paragraph.content.find(c => c.marks?.some(m => m.type === 'link'));
      expect(linkContent).toBeDefined();
      expect(linkContent.marks[0].attrs.href).toBe(url);
    });

    test('deve criar parágrafo apenas com valor quando label é vazio', () => {
      const paragraph = jiraService.createParagraph('', 'Apenas valor');

      const textContents = paragraph.content.filter(c => c.type === 'text');
      // Deve ter pelo menos o conteúdo vazio e o valor
      expect(textContents.length).toBeGreaterThanOrEqual(1);
      expect(paragraph.content.some(c => c.text === 'Apenas valor')).toBe(true);
    });
  });

  describe('Integração com BotController', () => {
    test('deve processar dados de ticket formatados corretamente', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ key: 'SW-456' })
      });

      const ticketData = {
        clientNumber: 'whatsapp:+5511999888777',
        clientName: 'Ana Clara',
        profile: '👤 Cliente',
        category: '💳 Pagamento',
        question: 'Não consegui pagar',
        description: 'Cartão foi recusado',
        ticketKey: 'TEMP'
      };

      const result = await jiraService.createTicket(ticketData);

      expect(result.success).toBe(true);
      expect(result.ticketKey).toBe('SW-456');
      
      // Verifica se a requisição foi feita corretamente
      const fetchCall = fetch.mock.calls[0];
      const body = JSON.parse(fetchCall[1].body);
      
      expect(body.fields.summary).toContain('Ana Clara');
      expect(body.fields.summary).toContain('Cliente');
    });
  });

  describe('Tratamento de erros', () => {
    test('deve logar erro quando credenciais não estão configuradas', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const noCredService = new JiraService(null, mockToken);
      
      await noCredService.createTicket({
        clientNumber: 'test',
        clientName: 'Test',
        profile: 'Test',
        category: 'Test',
        question: 'Test',
        description: 'Test'
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Credenciais do Jira não configuradas')
      );

      consoleSpy.mockRestore();
    });

    test('deve retornar erro detalhado quando falha HTTP', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        text: async () => 'Forbidden - Invalid API token'
      });

      const result = await jiraService.createTicket({
        clientNumber: 'test',
        clientName: 'Test',
        profile: 'Test',
        category: 'Test',
        question: 'Test',
        description: 'Test'
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('403');
      expect(result.error).toContain('Forbidden');
    });
  });
});
