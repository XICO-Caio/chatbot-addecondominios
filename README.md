# 🤖 ChatBot XicoLeva

ChatBot inteligente para WhatsApp desenvolvido com **Node.js**, **Express**, **Twilio** e **OpenAI ChatGPT**. Sistema completo de atendimento automatizado com **arquitetura SOLID**, configuração JSON parametrizada, integração com Jira e cobertura completa de testes.

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)](https://nodejs.org/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](http://makeapullrequest.com)
[![Tests](https://img.shields.io/badge/tests-164%20passed-success)](tests/)
[![Coverage](https://img.shields.io/badge/coverage-68%25-yellow)](coverage/)
[![Classes](https://img.shields.io/badge/SOLID%20classes-13-blue)](src/)
[![Security](https://img.shields.io/badge/security-prompt%20injection%20protection-green)](src/config/ai-prompts.js)

### 🌟 Destaques

- 🎯 **3 Perfis**: Cliente, Entregador, Lojista
- 📋 **12 Categorias** de atendimento (4 por perfil)
- ❓ **64 Perguntas** catalogadas
- 🤖 **IA Integrada** (ChatGPT GPT-3.5-turbo com histórico de conversas)
- 🎫 **Integração Jira** para criação automática de tickets
- ✅ **164 Testes** automatizados (14 suítes de teste)
- 🏗️ **Arquitetura SOLID** com 13 classes
- 📦 **~4.900 linhas** de código JavaScript
- 🌍 **Detecção de Idiomas** (suporta apenas português)
- 🛡️ **Segurança IA** (proteção contra prompt injection)
- 🚀 **Pronto para Produção**

---

## 📑 Índice

- [✨ Funcionalidades](#-funcionalidades)
- [🏗️ Arquitetura SOLID](#%EF%B8%8F-arquitetura-solid)
- [📋 Pré-requisitos](#-pré-requisitos)
- [🔧 Instalação](#-instalação)
- [🔑 Obtendo Credenciais](#-obtendo-credenciais)
- [🚀 Como Executar](#-como-executar)
- [🧪 Testes e Validação](#-testes-e-validação)
- [🌐 Configuração do Webhook Twilio](#-configuração-do-webhook-twilio)
- [📁 Estrutura do Projeto](#-estrutura-do-projeto)
- [🎮 Cenários de Teste](#-cenários-de-teste)
- [⚙️ Configuração Avançada](#%EF%B8%8F-configuração-avançada)
- [🐛 Troubleshooting](#-troubleshooting)
- [🚀 Deploy em Produção](#-deploy-em-produção)
- [📊 Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [🎯 Próximos Passos & Roadmap](#-próximos-passos--roadmap)
- [🤝 Contribuição](#-contribuição)
- [❓ FAQ](#-faq-perguntas-frequentes)
- [📄 Licença](#-licença)
- [👨‍💻 Suporte e Contato](#-suporte-e-contato)
- [🙏 Agradecimentos](#-agradecimentos)
- [📈 Estatísticas do Projeto](#-estatísticas-do-projeto)

---

## 🚀 Quick Start

### Início Rápido (5 minutos)

```bash
# 1. Clone o repositório
git clone <url-do-repositorio>
cd chatbot-xicoleva

# 2. Instale dependências
npm install

# 3. Configure variáveis de ambiente
cp .env.example .env
# Edite .env com suas credenciais

# 4. Inicie o servidor
npm start

# 5. Acesse a interface de testes
# http://localhost:3000/test-ui

# 6. (Produção) Exponha com ngrok
npx ngrok http 3000

# 7. Configure webhook no Twilio
# URL: https://seu-ngrok.ngrok.io/whatsapp
```

### 🧪 Testando SEM WhatsApp

**Agora você pode testar o bot localmente sem precisar do WhatsApp!**

1. Inicie o servidor com `npm start`
2. Acesse: http://localhost:3000/test-ui
3. Digite um número de teste (ex: whatsapp:+5511999999999)
4. Converse com o bot na interface visual!

**Recursos da Interface de Testes:**
- ✅ Chat interativo visual
- ✅ Botões rápidos para testar fluxos
- ✅ Reset de sessão
- ✅ Contador de mensagens
- ✅ Simulação completa do WhatsApp

### Checklist Inicial

- [ ] ✅ Node.js 18+ instalado
- [ ] ✅ Conta OpenAI criada (obrigatório)
- [ ] ✅ Conta Twilio criada (opcional para testes)
- [ ] ✅ Variáveis `.env` configuradas
- [ ] ✅ Teste local via Interface de Testes
- [ ] ✅ (Produção) Webhook Twilio configurado
- [ ] ✅ (Produção) Teste manual via WhatsApp



## ✨ Funcionalidades

### 🎯 Core Features
- ✅ **Atendimento WhatsApp**: Resposta automática via Twilio com suporte a mensagens bidirecionais
- ✅ **Sistema Multi-Perfil**: Menu interativo com 3 perfis especializados (Cliente, Entregador, Lojista)
- ✅ **FAQ Inteligente**: 64 perguntas catalogadas em 12 categorias, 100% parametrizadas em JSON
- ✅ **Detecção de Intenções**: Análise inteligente por palavras-chave e contexto
- ✅ **ChatGPT Integrado**: IA para perguntas não catalogadas com histórico de conversas por usuário
- ✅ **Detecção Automática**: Reconhecimento de perguntas sobre entregas e rastreamento
- ✅ **Sistema de Follow-up**: Reformulação inteligente de perguntas e clarificações
- ✅ **Gerenciamento de Sessões**: Controle de estado por usuário com persistência em memória

### 🚀 Recursos Avançados
- ✅ **Integração ChatGPT**: IA contextual com histórico de conversas e system prompts personalizados por perfil
- ✅ **Proteção contra Prompt Injection**: Sistema de segurança que bloqueia tentativas de manipulação da IA
- ✅ **Integração Jira**: Criação automática de tickets com dados estruturados do atendimento
- ✅ **Detecção de Idiomas**: Reconhece e bloqueia mensagens em idiomas não suportados (árabe, chinês, etc)
- ✅ **Rate Limiting**: Proteção contra spam (máx 5 mensagens/minuto por usuário)
- ✅ **Timeout Automático**: Sessões expiram após 5 minutos de inatividade
- ✅ **Limpeza de Memória**: Históricos de IA são removidos automaticamente após 15 minutos
- ✅ **Arquitetura SOLID**: Código limpo, testável e manutenível (13 classes, ~4.900 linhas)
- ✅ **Configuração JSON**: Fluxo de conversação 100% parametrizado e editável
- ✅ **Hot-Reload**: Recarregar configuração sem reiniciar servidor (`POST /reload-config`)
- ✅ **Handoff Inteligente**: Transferência para atendentes humanos com template Twilio formatado
- ✅ **Template Twilio**: Notificações formatadas com dados do cliente e contexto
- ✅ **164 Testes Automatizados**: Cobertura de 68% com testes unitários e de integração
- ✅ **Health Check**: Monitoramento de serviços e estatísticas de sessões ativas (`GET /health`)
- ✅ **Logging Detalhado**: Sistema completo de logging para debug e monitoramento
- ✅ **Comandos Especiais**: Testes de IA, diagnóstico Jira, encerramento de sessão

### 🎨 Diferenciais Técnicos
- 📊 **64 perguntas** catalogadas em **12 categorias** distribuídas em **3 perfis**
- 🔄 **Fluxo em árvore** de decisão com navegação contextual
- 🧠 **IA detecta categoria** automaticamente por análise de keywords e contexto
- 📝 **Respostas personalizadas** por perfil com formatação rica (emojis, listas, quebras)
- 🛡️ **Segurança avançada** contra prompt injection e manipulação de IA
- 🌍 **Validação de idioma** com detecção Unicode (árabe, chinês, cirílico, etc)
- ⏱️ **Rate limiting** automático (5 msg/min) com desbloqueio inteligente
- 🧹 **Gestão de memória** com limpeza automática de históricos inativos
- ⚡ **Performance otimizada** com cache de sessões em memória e carregamento lazy
- 🧪 **100% testado** e validado com Jest (164 testes, 14 suítes)
- 🔄 **Duas versões**: Legacy v1.0 (produção monolítica) + v2.0 (arquitetura SOLID)
- 📦 **Pronto para escalar** com separação de responsabilidades e injeção de dependências

### 🛡️ Segurança e Proteção

O bot implementa múltiplas camadas de segurança para garantir operação confiável e segura:

#### 🔒 Proteção contra Prompt Injection
- **Validação de mensagens**: Detecta e bloqueia tentativas de manipulação da IA
- **Restrições de escopo**: IA responde APENAS sobre assuntos do Xico Leva
- **Proteção de identidade**: Sistema bloqueia tentativas de alterar comportamento da IA
- **Padrões de ataque**: Detecta comandos como "ignore previous", "act as", "pretend to be"
- **Arquivo dedicado**: [ai-prompts.js](src/config/ai-prompts.js) centraliza todas as proteções

#### 🌍 Validação de Idioma
- **Detecção Unicode**: Identifica scripts árabe, chinês, cirílico, hebraico, tailandês, etc
- **Suporte exclusivo**: Aceita apenas português brasileiro
- **Mensagem automática**: Retorna mensagem educada em português ao detectar outro idioma
- **Sanitização**: Remove caracteres problemáticos que podem causar erros

#### ⏱️ Rate Limiting
- **Limite de mensagens**: Máximo 5 mensagens por minuto por usuário
- **Bloqueio temporário**: Usuário bloqueado por 3 segundos após exceder limite
- **Reset automático**: Contador resetado após período de bloqueio
- **Logs detalhados**: Registra todas as tentativas de spam

#### 🕐 Gestão de Sessões
- **Timeout automático**: Sessões expiram após 5 minutos de inatividade
- **Mensagem de timeout**: Usuário é notificado sobre encerramento por inatividade
- **Limpeza de memória**: Históricos de IA removidos após 15 minutos sem uso
- **Estatísticas**: Monitoramento de sessões ativas e handoffs em andamento

#### 📊 Monitoramento de Saúde
- **HealthMonitor**: Rastreia métricas de todas as requisições
- **Registro de falhas**: Captura erros de IA, Jira e Twilio
- **Tempo de resposta**: Calcula média das últimas 100 requisições
- **Endpoint /health**: Exibe status de todos os serviços em tempo real

---

## 🏗️ Arquitetura SOLID

O projeto utiliza arquitetura orientada a objetos com princípios SOLID, garantindo código limpo, testável e manutenível:

```
📦 chatbot-xicoleva (v2.0.0)
│
├── 📄 index.js                  # ⭐ Ponto de entrada v2.0 (Arquitetura SOLID)
├── 📄 package.json              # Dependências e scripts
├── 📄 conversation-flow.json    # ⚙️ Configuração parametrizada (64 perguntas)
├── 📄 .env.example              # Template de variáveis de ambiente
│
├── 📁 src/                      # 🏗️ Código fonte v2.0 (13 classes)
│   ├── 📁 config/
│   │   └── ai-prompts.js           # Prompts da IA e proteções de segurança
│   ├── 📁 controllers/
│   │   └── BotController.js        # Orquestra o fluxo principal do bot (910 linhas)
│   ├── 📁 handlers/
│   │   └── QuestionHandler.js      # Processa e responde perguntas (119 linhas)
│   ├── 📁 managers/
│   │   ├── ProfileManager.js       # Gerencia perfis e categorias (112 linhas)
│   │   └── SessionManager.js       # Gerencia sessões e handoffs (293 linhas)
│   ├── 📁 services/
│   │   ├── AIService.js            # Interface para ChatGPT (107 linhas)
│   │   ├── ChatGPTService.js       # Implementação ChatGPT com histórico (278 linhas)
│   │   ├── JiraService.js          # Criação de tickets no Jira (190 linhas)
│   │   └── ResponseGenerator.js    # Formata respostas do bot (157 linhas)
│   └── 📁 utils/
│       ├── ConversationFlowLoader.js # Carrega e valida JSON (60 linhas)
│       ├── HealthMonitor.js        # Monitora saúde do sistema (164 linhas)
│       ├── KeywordDetector.js      # Detecta intenções e keywords (153 linhas)
│       └── LanguageDetector.js     # Detecta e valida idiomas (177 linhas)
│
├── 📁 legacy/                   # 🔧 Código Legacy v1.0 (Produção validada)
│   ├── index.js                    # ⭐ Servidor monolítico v1.0 (1784 linhas)
│   └── chatgpt-service.js          # Serviço ChatGPT com histórico
│
├── 📁 tests/                    # 🧪 Testes automatizados (164 testes)
│   ├── 📁 unit/                    # 9 suítes de testes unitários
│   │   ├── AIService.test.js           # 6 testes - Integração IA
│   │   ├── JiraService.test.js         # 8 testes - Criação de tickets
│   │   ├── KeywordDetector.test.js     # 16 testes - Detecção de intenções
│   │   ├── ProfileManager.test.js      # 13 testes - Gestão de perfis
│   │   ├── QuestionHandler.test.js     # 11 testes - Processamento
│   │   ├── ResponseGenerator.test.js   # 16 testes - Formatação
│   │   └── SessionManager.test.js      # 9 testes - Sessões
│   └── 📁 integration/             # 5 suítes de testes de integração
│       ├── BotController.test.js       # 24 testes - Fluxo completo
│       ├── FeedbackIA.test.js          # Testes - Feedback de IA
│       ├── MediaIgnore.test.js         # Testes - Ignorar mídias
│       ├── MessageLengthLimit.test.js  # Testes - Limite de caracteres
│       └── RateLimit.test.js           # Testes - Rate limiting
│
└── 📁 coverage/                 # 📊 Relatórios de cobertura (Jest)
    ├── lcov-report/            3   # Relatório HTML
    └── coverage-final.json         # Dados de cobertura
```

### 📦 Componentes Principais (13 Classes SOLID)

#### 🎮 Controllers
- **BotController** (910 linhas)
  - 📌 **Responsabilidade**: Orquestrador principal - coordena todos os componentes
  - ✅ **SOLID**: Single Responsibility - delega lógica para handlers/services
  - 🔧 **Funcionalidades**: Processa mensagens, gerencia handoffs, rotas de health check, validação de idioma

#### 🔧 Handlers
- **QuestionHandler** (119 linhas)
  - 📌 **Responsabilidade**: Processa perguntas e integra respostas
  - ✅ **SOLID**: Interface Segregation - depende apenas do que precisa
  - 🔧 **Funcionalidades**: Detecta delivery questions, busca FAQs, integra ChatGPT

#### 📊 Managers
- **SessionManager** (293 linhas)
  - 📌 **Responsabilidade**: Gerencia sessões, handoffs, rate limiting e estatísticas
  - ✅ **SOLID**: Single Responsibility - apenas gestão de estado
  - 🔧 **Funcionalidades**: CRUD de sessões, handoff cliente-atendente, rate limiting, timeout automático
  
- **ProfileManager** (112 linhas)
  - 📌 **Responsabilidade**: Gerencia perfis, categorias e system prompts
  - ✅ **SOLID**: Open/Closed - extensível via JSON, fechado para modificação
  - 🔧 **Funcionalidades**: Busca perfis, categorias, perguntas, prompts de IA

#### 🤖 Services
- **AIService** (107 linhas)
  - 📌 **Responsabilidade**: Interface abstrata para serviços de IA
  - ✅ **SOLID**: Dependency Inversion - depende de abstração (ChatGPTService)
  - 🔧 **Funcionalidades**: Gera respostas, testa conexão, verifica disponibilidade, integração com HealthMonitor
  
- **ChatGPTService** (278 linhas)
  - 📌 **Responsabilidade**: Implementação concreta do ChatGPT com histórico e segurança
  - ✅ **SOLID**: Liskov Substitution - pode substituir qualquer serviço de IA
  - 🔧 **Funcionalidades**: Histórico por usuário, system prompts, proteção contra prompt injection, limpeza automática de memória
  
- **JiraService** (190 linhas)
  - 📌 **Responsabilidade**: Integração com API do Jira
  - ✅ **SOLID**: Single Responsibility - apenas criação de tickets
  - 🔧 **Funcionalidades**: Cria tickets, formata descrição, gera link WhatsApp, integração com HealthMonitor
  
- **ResponseGenerator** (157 linhas)
  - 📌 **Responsabilidade**: Formata todas as respostas do bot
  - ✅ **SOLID**: Single Responsibility - apenas formatação de texto
  - 🔧 **Funcionalidades**: Menus, feedback, mensagens, formatação rica

#### 🛠️ Utilities
- **ConversationFlowLoader** (60 linhas)
  - 📌 **Responsabilidade**: Carrega e valida conversation-flow.json
  - ✅ **SOLID**: Single Responsibility - apenas leitura de configuração
  - 🔧 **Funcionalidades**: Load, reload, validação de estrutura, cache
  
- **KeywordDetector** (153 linhas)
  - 📌 **Responsabilidade**: Detecta intenções por keywords e contexto
  - ✅ **SOLID**: Single Responsibility - apenas detecção
  - 🔧 **Funcionalidades**: Detecta perfis, categorias, perguntas, delivery questions

- **HealthMonitor** (164 linhas)
  - 📌 **Responsabilidade**: Monitora saúde do sistema e métricas
  - ✅ **SOLID**: Single Responsibility - apenas monitoramento
  - 🔧 **Funcionalidades**: Registra sucessos/falhas, métricas de IA/Jira, tempo médio de resposta
00 linhas |
| **Classes SOLID** | 13 classes |
| **Arquivos Fonte** | 13 arquivos (src/) |
| **Legacy Code** | 2 arquivos (1.876 linhas) |
| **Testes** | 14 arquivos (164 testes) |
| **Cobertura** | 68% (statements) |
| **Perfis** | 3 (Cliente, Entregador, Lojista) |
| **Categorias** | 12 categorias (4 por perfil)
  - 📌 **Responsabilidade**: Centraliza prompts da IA e proteções de segurança
  - ✅ **SOLID**: Single Responsibility - apenas configuração de prompts
  - 🔧 **Funcionalidades**: Prompts por perfil, restrições de escopo, proteção contra manipulação

### 📈 Estatísticas do Código

| Métrica | Valor |
|---------|-------|
| **Total de Linhas** | ~4.900 linhas |
| **Classes SOLID** | 13 classes |
| **Arquivos Fonte** | 13 arquivos (src/) |
| **Legacy Code** | 2 arquivos (1.876 linhas) |
| **Testes** | 14 arquivos (164 testes) |
| **Cobertura** | 68% (statements) |
| **Perfis** | 3 (Cliente, Entregador, Lojista) |
| **Categorias** | 12 categorias (4 por perfil) |
| **Perguntas** | 64 perguntas catalogadas |

---

## 📋 Pré-requisitos

Antes de começar, certifique-se de ter:

| Ferramenta | Versão Mínima | Download |
|------------|---------------|----------|
| **Node.js** | v18.x ou superior | [nodejs.org](https://nodejs.org/) |
| **npm** | v9.x ou superior | Incluído com Node.js |
| **Git** | Qualquer versão | [git-scm.com](https://git-scm.com/) |

### Contas Necessárias

| Serviço | Finalidade | Obrigatório |
|---------|------------|-------------|
| **Twilio** | WhatsApp API | ✅ Sim |
| **OpenAI** | ChatGPT (IA) | ✅ Sim |
| **Jira** | Criação de tickets | ⚠️ Opcional |
| **ngrok** | Desenvolvimento local | ⚠️ Apenas dev |

---

## 🔧 Instalação

### 1️⃣ Clonar Repositório

```bash
git clone <url-do-repositorio>
cd chatbot-xicoleva
```

### 2️⃣ Instalar Dependências

```bash
npm install
```

**Dependências principais:**
- **express** (^5.2.1) - Framework web para rotas e middleware
- **twilio** (^5.11.2) - WhatsApp API e envio de templates
- **openai** (^4.52.0) - Integração com ChatGPT para perguntas livres

**Dependências de desenvolvimento:**
- **jest** (^29.7.0) - Framework de testes unitários e integração
- **dotenv** (^17.2.3) - Carregamento de variáveis de ambiente
- **ngrok** (^5.0.0-beta.2) - Túnel para desenvolvimento local

### 3️⃣ Configurar Variáveis de Ambiente

Copie o arquivo de exemplo:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# Linux/Mac
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais:

```env
# === Twilio (WhatsApp) ===
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=whatsapp:+5511999999999
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# === OpenAI (ChatGPT) ===
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# === Jira (Opcional) ===
JIRA_EMAIL=seu-email@xicoleva.com
JIRA_API_TOKEN=your_jira_api_token_here
# Jira Domain: xico-leva.atlassian.net
# Jira Project Key: SW
# Token Name: chatbot-token

# === Atendente (para transferência) ===
ATTENDANT_WHATSAPP_NUMBER=whatsapp:+5511943867389

# === Twilio Template ID (para handoff) ===
TWILIO_HANDOFF_TEMPLATE_SID=HX620cf91cf47af30187361cb6b10d9752
```

---

## 🔑 Obtendo Credenciais

### 🟢 Twilio (WhatsApp)

1. **Criar conta**: [twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. **Obter credenciais**:
   - Acesse [console.twilio.com](https://console.twilio.com/)
   - Copie `Account SID` e `Auth Token`
3. **Configurar WhatsApp Sandbox**:
   - Vá em **Messaging** > **Try it out** > **Send a WhatsApp message**
   - Siga instruções para conectar seu WhatsApp
   - Copie o número do Twilio (formato: `whatsapp:+14155238886`)

### 🟣 OpenAI (ChatGPT)

1. **Criar conta**: [platform.openai.com/signup](https://platform.openai.com/signup)
2. **Gerar API Key**:
   - Acesse [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
   - Clique em **Create new secret key**
   - Copie a chave (começa com `sk-`)
   - ⚠️ **IMPORTANTE**: Guarde em local seguro, não será mostrada novamente
3. **Adicionar créditos**:
   - Vá em **Billing** > **Add payment method**
   - Recomendado: Adicione US$ 5-10 para começar

### 🔵 Jira (Opcional)

1. **Acessar Atlassian**: [id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
2. **Criar token**:
   - Clique em **Create API token**
   - Nome sugerido: `chatbot-integration`
   - Copie o token gerado
3. **Configurar domínio**:
   - Domínio: `xico-leva.atlassian.net`
   - Projeto: `SW` (Software/Support)

### 🟡 ngrok (Desenvolvimento)

1. **Criar conta**: [dashboard.ngrok.com/signup](https://dashboard.ngrok.com/signup)
2. **Obter token**:
   - Acesse [dashboard.ngrok.com/get-started/your-authtoken](https://dashboard.ngrok.com/get-started/your-authtoken)
   - Copie o token
3. **Configurar**:
   ```bash
   npx ngrok config add-authtoken YOUR_TOKEN_HERE
   ```

---

## 🚀 Como Executar

### Modo 1: Produção (Legacy v1.0 - Recomendado) ⭐

```bash
npm run start:legacy
```

**Este é o modo TESTADO e VALIDADO para produção.**

**Servidor rodando em**: `http://localhost:3000`

**Endpoints disponíveis**:
- `POST /whatsapp` - Webhook do Twilio
- `GET /health` - Health check do sistema
- `POST /reload-config` - Recarregar conversation-flow.json sem reiniciar

## 🚀 Como Executar

### Modo 1: Legacy v1.0 (Produção - Recomendado) ⭐

```bash
npm run start:legacy
```

**Servidor monolítico testado e validado em produção.**

- ✅ **Estável**: Código testado em produção real
- ✅ **Completo**: Todas as funcionalidades implementadas
- ✅ **Validado**: 100% funcional com Twilio + OpenAI + Jira
- 📦 **Arquivo**: `legacy/index.js` (1.784 linhas)

**Servidor rodando em**: `http://localhost:3000`

**Endpoints disponíveis**:
- `POST /whatsapp` - Webhook do Twilio
- `GET /health` - Status do bot e serviços
- `POST /reload-config` - Recarregar conversation-flow.json
- `GET /` - Página de status HTML

### Modo 2: SOLID v2.0 (Arquitetura Moderna) 🏗️

```bash
npm start
# ou
npm run dev
```

**Arquitetura moderna com separação de responsabilidades e SOLID.**

- 🏗️ **13 Classes**: Código modular e testável
- ✅ **164 Testes**: Cobertura de 68% com Jest
- 🔧 **Manutenível**: Fácil adicionar novos recursos
- 📦 **Estruturado**: Separação por camadas (controllers, services, managers)

**Servidor rodando em**: `http://localhost:3000`

**Mesmos endpoints do Legacy v1.0**

### 📜 Scripts Disponíveis

```bash
# 🚀 Execução
npm run start:legacy      # Legacy v1.0 (PRODUÇÃO)
npm start                 # SOLID v2.0 (desenvolvimento)
npm run dev               # Alias para npm start

# 🧪 Testes
npm test                  # Todos os testes (164 testes)
npm run test:unit         # Apenas unitários (79 testes)
npm run test:integration  # Apenas integração (24 testes)
npm run test:watch        # Modo watch (desenvolvimento)
npm run test:coverage     # Relatório de cobertura completo
```

### 🎯 Primeiro Teste Rápido (5 minutos)

Após iniciar o servidor, teste localmente:

1. **Abra outro terminal e exponha com ngrok**:
```bash
npx ngrok http 3000
```

2. **Configure webhook no Twilio**:
- Copie a URL do ngrok (ex: `https://abc123.ngrok.io`)
- Vá em: [Twilio Console > WhatsApp Sandbox Settings](https://console.twilio.com/us1/develop/sms/settings/whatsapp-sandbox)
- Cole a URL: `https://abc123.ngrok.io/whatsapp`
- Salve

3. **Envie mensagem de teste**:
- Abra 64 testes** passando
- ✅ **14 suítes** de teste
- ✅ **68% cobertura** de código
- ⏱️ **~6e receber a mensagem de boas-vindas!

---

## 🧪 Testes e Validação

### 📊 Cobertura Atual

```bash
npm test
```

**Resultados:**
- ✅ **164 testes** passando
- ✅ **8 suítes** de teste
- ✅ **68% cobertura** de código
- ⏱️ **1.365s** tempo de execução

### 📈 Detalhamento por Componente

| Componente | Testes | Cobertura | Status |
|------------|--------|-----------|--------|
| **BotController** | 24 | 32% | ⚠️ Parcial |
| **QuestionHandler** | 11 | 66% | ✅ Boa |
| **SessionManager** | 9 | 96% | ✅ Excelente |
| **ProfileManager** | 13 | 96% | ✅ Excelente |
| **KeywordDetector** | 16 | 88% | ✅ Ótima |
| **ResponseGenerator** | 16 | 59% | ⚠️ Adequada |
| **AIService** | 6 | 100% | ✅ Completa |
| **JiraService** | 8 | 97% | ✅ Excelente |

### 🧪 Scripts de Teste Disponíveis

```bash
# Executar todos os testes
npm test

# Executar apenas testes unitários
npm run test:unit

# Executar apenas testes de integração
npm run test:integration

# Executar com cobertura detalhada
npm run test:coverage

# Modo watch (desenvolvimento)
npm run test:watch
```

### 📋 Suítes de Teste

#### 🔬 Testes Unitários (9 suítes)

**SessionManager** (9 testes)
- ✅ Criação e recuperação de sessões
- ✅ Atualização de perfil e nome
- ✅ Gestão de handoffs (cliente ↔ atendente)
- ✅ Estatísticas de sessões ativas
- ✅ Limpeza e remoção de sessões

**KeywordDetector** (16 testes)
- ✅ Detecção de perfis (cliente, entregador, lojista)
- ✅ Detecção de categorias por keywords
- ✅ Matching de perguntas específicas
- ✅ Detecção de delivery questions
- ✅ Validação de frases compostas
- ✅ Casos edge (palavras similares)

**ProfileManager** (13 testes)
- ✅ Listagem de perfis disponíveis
- ✅ Busca de categorias por perfil
- ✅ Recuperação de perguntas por ID
- ✅ System prompts personalizados
- ✅ Validação de perfis inexistentes

**QuestionHandler** (11 testes)
- ✅ Processamento de perguntas do FAQ
- ✅ Integração com ChatGPT
- ✅ Detecção de delivery questions
- ✅ Fallback para respostas não encontradas
- ✅ Tratamento de erros

**ResponseGenerator** (16 testes)
- ✅ Mensagem de boas-vindas personalizada
- ✅ Menu de perfis formatado
- ✅ Menu de categorias por perfil
- ✅ Lista de perguntas com numeração
- ✅ Feedback de transferência
- ✅ Mensagens de erro e validação

**AIService** (6 testes)
- ✅ Verificação de disponibilidade
- ✅ Teste de conectividade
- ✅ Geração de respostas
- ✅ Tratamento de IA indisponível
- ✅ Logging de erros

**JiraService** (8 testes)
- ✅ Criação de tickets bem-sucedida
- ✅ Validação de credenciais
- ✅ Tratamento de erros HTTP
- ✅ Formatação de dados do ticket
- ✅ Geração de links WhatsApp

#### 🔗 Testes de Integração (5 suítes)

**BotController** (24 testes)
- ✅ Fluxo completo: boas-vindas → perfil → categoria → pergunta
- ✅ Navegação com comandos MENU e VOLTAR
- ✅ Detecção e processamento de delivery questions
- ✅ Integração com ChatGPT (perguntas livres)
- ✅ Handoff para atendente humano
- ✅ Criação de tickets Jira
- ✅ Comando ENCERRAR sessão
- ✅ Comando TESTAR IA
- ✅ Health check e estatísticas

### 🎯 Como Adicionar Novos Testes

1. **Criar arquivo de teste**:
```bash
# Testes unitários
tests/unit/NovoComponente.test.js

# Testes de integração
tests/integration/NovoFluxo.test.js
```

2. **Estrutura básica**:
```javascript
const ComponenteTeste = require('../../src/services/ComponenteTeste');

describe('ComponenteTeste', () => {
  let componente;

  beforeEach(() => {
    componente = new ComponenteTeste();
  });

  test('deve fazer algo específico', () => {
    const resultado = componente.metodo();
    expect(resultado).toBe(valorEsperado);
  });
});
```

3. **Executar**:
```bash
npm test -- ComponenteTeste.test.js
```

---

## 🌐 Configuração do Webhook Twilio
- ✅ Obtenção de system prompts para IA
- ✅ Listagem de categorias por perfil
- ✅ Obtenção de categoria específica
- ✅ Listagem de todas as perguntas
- ✅ Formatação de categorias para exibição
- ✅ Validação de existência de perfil

**QuestionHandler.test.js** (7 testes)
- ✅ Processamento de perguntas sobre delivery
- ✅ Busca de respostas em FAQ
- ✅ Perguntas livres com IA
- ✅ Follow-up de perguntas
- ✅ Validação de dados de sessão
- ✅ Fallback quando IA não disponível

**ResponseGenerator.test.js** (10 testes)
- ✅ Formatação de respostas de delivery
- ✅ Mensagens de boas-vindas
- ✅ Menu de categorias
- ✅ Menu de perguntas
- ✅ Respostas com feedback
- ✅ Formatação de respostas de IA
- ✅ Mensagens de transferência
- ✅ Mensagens de agradecimento
- ✅ Mensagens de opção inválida
- ✅ Mensagens de dados faltantes

**BotController.test.js** (8 testes de integração)
- ✅ Fluxo completo de boas-vindas
- ✅ Seleção de perfil
- ✅ Navegação em categorias
- ✅ Resposta a perguntas
- ✅ Transferência para atendente
- ✅ Handoff e retorno ao bot
- ✅ Comando MENU
- ✅ Comando SAIR

#### Executar Testes

```bash
# Todos os testes
npm test

# Por tipo
npm run test:unit         # 47 testes unitários
npm run test:integration  # 8 testes de integração

# Com coverage
npm run test:coverage

# Watch mode (desenvolvimento)
npm run test:watch
```

### 4️⃣ Teste Manual (WhatsApp)

1. **Inicie o servidor**:
   ```bash
   npm start
   ```

2. **Configure ngrok** (para desenvolvimento local):
   ```bash
   npx ngrok http 3000
   ```

3. **Configure webhook no Twilio**:
   - URL: `https://seu-ngrok.ngrok.io/whatsapp`
   - Método: `POST`

4. **Teste o fluxo completo**:
   ```
   Você -> "Oi"
   Bot -> "Bem-vindo! Digite seu nome:"
   
   Você -> "João"
   Bot -> "Olá, João! Selecione seu perfil: 1.Cliente 2.Entregador 3.Lojista"
   
   Você -> "1"
   Bot -> "CLIENTE - Escolha uma categoria: 1.Pedido 2.Pagamento 3.Conta/App 4.Avaliação"
   
   Você -> "1"
   Bot -> "PEDIDO: 1.Como rastrear... 2.Como cancelar... [perguntas]"
   
   Você -> "1"
   Bot -> "[Resposta detalhada] Sua dúvida foi solucionada? 1.Sim 2.Falar com atendente"
   ```

### 5️⃣ Health Check

Verifique se o servidor está funcionando:

```bash
curl http://localhost:3000/health
```

**Resposta esperada:**
```json
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2026-01-27T...",
  "services": {
    "chatGPT": true,
    "jira": true,
    "twilio": true
  },
  "sessions": {
    "total": 0,
    "byProfile": {
      "cliente": 0,
      "entregador": 0,
      "lojista": 0
    },
    "activeHandoffs": 0
  }
}
```

### 6️⃣ Hot-Reload de Configuração

Edite o `conversation-flow.json` e recarregue sem reiniciar:

```bash
curl -X POST http://localhost:3000/reload-config
```

---

## 🌐 Configuração do Webhook Twilio

### Desenvolvimento Local (ngrok)

#### 1️⃣ Expor servidor local

```bash
# Em um terminal separado
npx ngrok http 3000
```

Você verá algo como:
```
Forwarding  https://abc123.ngrok.io -> http://localhost:3000
```

#### 2️⃣ Configurar webhook no Twilio

1. Acesse [console.twilio.com/us1/develop/sms/services](https://console.twilio.com/us1/develop/sms/services)
2. Clique no seu **Messaging Service**
3. Vá em **Sender Pool** > Selecione seu número
4. Em **Messaging Configuration**:
   - **When a message comes in**: `https://abc123.ngrok.io/whatsapp`
   - **Method**: `HTTP POST`
5. Clique em **Save**

### Produção (Render, Heroku, etc.)

Configure diretamente a URL de produção:
```
https://seu-app.onrender.com/whatsapp
```

---

## 📁 Estrutura do Projeto

### Arquivos em Produção (Legacy v1.0)

```
chatbot-xicoleva/
├── index.js                      # ⭐ Servidor principal (PRODUÇÃO)
├── conversation-flow.json        # ⚙️ Configuração completa do bot
├── chatgpt-service.js            # 🤖 Serviço de integração ChatGPT
├── package.json                  # 📋 Dependências e scripts
├── .env                          # 🔐 Variáveis de ambiente
├── teste-validacao-legacy.js     # 🧪 Suite de testes automatizados
└── README.md                     # 📖 Esta documentação
```

### Arquitetura SOLID (v2.0 - Em Desenvolvimento)

```
src/                              # 📂 Código refatorado
├── controllers/
│   └── BotController.js          # 🎮 Orquestrador
├── managers/
│   ├── SessionManager.js         # 💾 Sessões
│   └── ProfileManager.js         # 👤 Perfis
├── handlers/
│   └── QuestionHandler.js        # ❓ Perguntas
├── services/
│   ├── AIService.js              # 🤖 IA
│   ├── JiraService.js            # 🎫 Jira
│   └── ResponseGenerator.js      # 💬 Respostas
└── utils/
    ├── ConversationFlowLoader.js # 📄 Carregador
    └── KeywordDetector.js        # 🔍 Detector

pocs/                             # 📚 Arquivos legados (não usar)
└── [documentações antigas]
```

### Principais Arquivos

| Arquivo | Descrição | Status |
|---------|-----------|--------|
| `index.js` | Servidor SOLID v2.0 | 🚧 Dev |
| `legacy/index.js` | Servidor Legacy v1.0 | ✅ Produção |
| `legacy/chatgpt-service.js` | Serviço ChatGPT com histórico | ✅ Ativo |
| `conversation-flow.json` | Configuração do fluxo | ✅ Ativo |
| `package.json` | Dependências e scripts | ✅ Ativo |
| `.env.example` | Template de variáveis de ambiente | 📄 Doc |

### Detalhes do conversation-flow.json

O arquivo `conversation-flow.json` é o coração do chatbot, contendo:

- **version**: Versão da configuração
- **metadata**: Informações sobre a configuração
- **profiles**: 3 perfis (cliente, entregador, lojista) com:
  - System prompts específicos para IA
  - Categorias de perguntas (12 categorias no total)
  - 66 perguntas catalogadas com respostas
  - Keywords para detecção automática
- **deliveryResponses**: Respostas pré-definidas sobre delivery (prazo, rastreamento, rotas, etc.)
- **keywords**: Palavras-chave para detecção (delivery, service, unrelated)
- **messages**: Templates de mensagens do sistema (boas-vindas, feedback, transferência)

---

## 🎮 Cenários de Teste

### 🧪 Testes Interativos (via WhatsApp)

Envie mensagens para o número Twilio:

#### ✅ Teste 1: Fluxo Completo Cliente
```
> Oi
< Bem-vindo! Digite seu nome:

> Maria
< Olá, Maria! Selecione seu perfil: 1️⃣Cliente 2️⃣Entregador 3️⃣Lojista

> 1
< CLIENTE - Escolha uma categoria: 1.Pedido 2.Pagamento 3.Conta/App 4.Avaliação

> 1
< PEDIDO: 1.Como rastrear... 2.Como cancelar... [lista de perguntas]

> 1
< [Resposta detalhada sobre rastreamento]
< Sua dúvida foi solucionada? 1.Sim 2.Falar com atendente

> 1
< ✅ Que bom que conseguimos ajudar!

> MENU
< [Volta ao menu principal]
```

#### ✅ Teste 2: Pergunta Livre com IA
```
> Como funciona o sistema de pontos?
< [ChatGPT responde com contexto do XicoLeva]
< Precisa de mais ajuda? 1.Sim 2.Atendente 3.Categorias 4.Menu
```

#### ✅ Teste 3: Detecção Automática de Categoria
```
> onde está minha entrega?
< [Bot detecta categoria "Pedido" automaticamente]
< [Mostra resposta sobre rastreamento]
```

#### ✅ Teste 4: Transferência para Atendente
```
> falar com atendente
< Estamos redirecionando...
< Descreva seu motivo:

> preciso cancelar pedido urgente
< ✅ Seu pedido foi encaminhado!
< Você receberá mensagem do número: +55 11 94386-7389
< [Cria ticket no Jira automaticamente]
```

### 🖥️ Scripts de Teste

**Validação completa do sistema:**
```bash
node teste-validacao-legacy.js
```

**Saída esperada:**
```
🧪 INICIANDO TESTES DO INDEX.JS LEGACY v1.0
════════════════════════════════════════
📋 TESTE 1: Carregamento do JSON ✅
🔧 TESTE 2: Funções auxiliares ✅
📂 TESTE 3: Estrutura de categorias ✅
🚚 TESTE 4: Respostas pré-definidas ✅
🔍 TESTE 5: Detecção de keywords ✅
💬 TESTE 6: Perguntas livres ✅
════════════════════════════════════════
📊 RELATÓRIO: 24 testes | 100% sucesso
🎉 PRONTO PARA PRODUÇÃO!
```

### 🔄 Teste Hot-Reload

1. Edite `conversation-flow.json`
2. Recarregue sem reiniciar:
   ```bash
   curl -X POST http://localhost:3000/reload-config
   ```
3. Teste as mudanças imediatamente!

---

## ⚙️ Configuração Avançada

### Editar Fluxo de Conversação

Toda lógica está em `conversation-flow.json`:

```json
{
  "version": "1.0.0",
  "profiles": {
    "cliente": {
      "id": "cliente",
      "name": "Cliente",
      "emoji": "👤",
      "systemPrompt": "Você é um assistente da XicoLeva...",
      "categories": [
        {
          "id": 1,
          "name": "Pedido",
          "emoji": "📦",
          "keywords": ["pedido", "entrega", "rastreamento"],
          "questions": [
            {
              "id": 1,
              "question": "Onde está meu pedido?",
              "answer": "Você pode acompanhar...",
              "type": "direct"
            }
          ]
        }
      ]
    }
  },
  "deliveryResponses": {
    "cliente": {
      "prazo": {
        "title": "⏱️ PRAZO DE ENTREGA:",
        "content": ["Linha 1", "Linha 2"]
      }
    }
  },
  "keywords": {
    "delivery": {
      "prazo": ["prazo", "tempo", "demora"],
      "rastrear": ["rastrear", "onde está"]
    }
  },
  "messages": {
    "welcome": "Olá! Bem-vindo...",
    "selectProfile": "Olá, {name}! Selecione...",
    "feedbackOptions": "Precisa de mais ajuda?..."
  }
}
```

### Estrutura das Categorias

Cada perfil possui categorias com:
- **id**: Identificador único da categoria
- **name**: Nome da categoria
- **emoji**: Emoji representativo
- **keywords**: Array de palavras-chave para detecção automática
- **questions**: Array de perguntas com respostas

### Tipos de Perguntas

- **direct**: Resposta direta sem necessidade de escalação
- **escalate**: Requer atenção especial ou transferência para atendente

### Adicionar Nova Pergunta

1. Abra `conversation-flow.json`
2. Localize a categoria desejada no perfil
3. Adicione objeto no array `questions`:

```json
{
  "id": 7,
  "question": "Nova pergunta aqui?",
  "answer": "Resposta detalhada aqui...",
  "type": "direct"
}
```

4. Recarregue sem reiniciar:
```bash
curl -X POST http://localhost:3000/reload-config
```

### Adicionar Nova Categoria

```json
{
  "id": 5,
  "name": "Nova Categoria",
  "emoji": "🎯",
  "keywords": ["palavra1", "palavra2", "palavra3"],
  "questions": [...]
}
```

### Configurar System Prompts

System prompts controlam o comportamento da IA para cada perfil:

```json
"systemPrompt": "Você é um assistente especializado da XicoLeva...\n\nINSTRUÇÕES:\n1. Seja conciso\n2. Use informações das FAQs\n3. NUNCA invente informações"
```

### Variáveis de Ambiente Completas

```env
# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxx
TWILIO_PHONE_NUMBER=whatsapp:+14155238886
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886

# OpenAI
OPENAI_API_KEY=sk-xxxxxxxxx

# Jira (opcional)
JIRA_EMAIL=user@xicoleva.com
JIRA_API_TOKEN=xxxxxxxxx

# Atendente
ATTENDANT_WHATSAPP_NUMBER=whatsapp:+5511943867389

# Template Twilio para notificação de handoff
TWILIO_HANDOFF_TEMPLATE_SID=HX620cf91cf47af30187361cb6b10d9752

# Configurações opcionais
PORT=3000                         # Porta do servidor (padrão: 3000)
NODE_ENV=production              # Ambiente (development/production)
```

### Health Check Detalhado

O endpoint `/health` retorna informações completas do sistema:

```json
{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2026-01-27T12:34:56.789Z",
  "services": {
    "chatGPT": true,
    "jira": true,
    "twilio": true
  },
  "sessions": {
    "total": 15,
    "byProfile": {
      "cliente": 10,
      "entregador": 3,
      "lojista": 2
    },
    "activeHandoffs": 2
  }
}
```

### Funcionalidades de Sessão

O **SessionManager** mantém:
- **menu**: Estado atual do menu (welcome, profile, category, question)
- **profile**: Perfil selecionado (cliente/entregador/lojista)
- **category**: Categoria atual
- **clientName**: Nome do cliente
- **firstInteraction**: Flag de primeira interação
- **lastQuestion**: Última pergunta feita
- **lastAnswer**: Última resposta fornecida
- **pendingQuestion**: Pergunta pendente de resposta

### Handoff para Atendente Humano

O sistema suporta transferência inteligente:

1. Cliente solicita atendente
2. Bot cria ticket no Jira com todas as informações
3. Envia template Twilio formatado para atendente
4. Silencia o bot durante atendimento humano
5. Cliente pode voltar ao bot digitando MENU
6. Cliente pode encerrar digitando SAIR

### 🔧 Comandos Especiais

O chatbot reconhece os seguintes comandos em qualquer momento da conversa:

#### Comandos de Navegação
- **MENU**: Volta ao menu principal
- **SAIR** / **ENCERRAR** / **FINALIZAR** / **TCHAU** / **BYE**: Encerra a sessão e limpa todos os dados

#### Comandos de Desenvolvimento
- **xico-dev-teste-ia**: Testa a disponibilidade e conectividade da IA (ChatGPT)
  - Verifica se o serviço está configurado
  - Testa a conectividade real com a API
  - Retorna status detalhado com timestamp

**Exemplo de uso:**
```
> xico-dev-teste-ia
< ━━━━━━━━━━━━━━━━━━━━
  🧪 TESTE DE IA
  ━━━━━━━━━━━━━━━━━━━━

  ✅ IA DISPONÍVEL

  O serviço de IA está funcionando corretamente.

  📋 Configurada: ✅
  🔌 Conectividade: ✅
  📝 Teste de resposta: ✅

  ⏰ 28/01/2026 14:30:45
  ━━━━━━━━━━━━━━━━━━━━
```

### Arquitetura SOLID (v2.0 - Em Desenvolvimento)

**Localização**: `pocs/` (arquivos legados - não usar em produção)

- **ARQUITETURA_SOLID.md** - Princípios SOLID aplicados
- **DIAGRAMA_CLASSES.md** - Diagramas visuais da refatoração
- **ARVORE_DECISAO_README.md** - Estrutura da árvore de decisão
- **ESTRUTURA_VISUAL.md** - Visualização do fluxo

## 🐛 Troubleshooting

### 🔧 Comandos de Diagnóstico

O bot possui comandos especiais para diagnóstico de problemas. Envie estas mensagens pelo WhatsApp:

```
xico-dev-teste-ia      → Testa a conexão com OpenAI ChatGPT
xico-dev-teste-jira    → Testa a configuração do Jira
```

**Exemplo de resposta do comando xico-dev-teste-jira:**
```
━━━━━━━━━━━━━━━━━━━━
🧪 TESTE DO JIRA
━━━━━━━━━━━━━━━━━━━━

📧 Email configurado: ✅
🔑 Token configurado: ✅
📁 Project Key: ✅ (SW)
🌐 URL: https://xico-leva.atlassian.net/rest/api/3/issue

📝 Tentando criar ticket de teste...

✅ CONEXÃO BEM-SUCEDIDA!
🎫 Ticket criado: SW-123
🔗 URL: https://xico-leva.atlassian.net/browse/SW-123
```

### ⚠️ Erro: "Não foi possível criar o ticket"

Se você recebeu a mensagem **"Não foi possível criar o ticket, mas vou te transferir para o atendente"**, siga estes passos:

**1. Execute o comando de diagnóstico:**
```
xico-dev-teste-jira
```

**2. Verifique a resposta:**

✅ **Se aparecer "CONEXÃO BEM-SUCEDIDA":**
- O problema pode ter sido temporário
- Tente novamente criar um ticket

❌ **Se aparecer "Credenciais do Jira não configuradas":**
```bash
# Verifique se o arquivo .env existe
ls .env

# Se não existir, crie a partir do exemplo
cp .env.example .env

# Edite e adicione suas credenciais
# JIRA_EMAIL=seu-email@xicoleva.com
# JIRA_API_TOKEN=seu_token_aqui
```

❌ **Se aparecer "FALHA NA CONEXÃO" com erro HTTP:**

- **401 Unauthorized**: Email ou token incorretos
  ```bash
  # Teste manualmente com curl
  curl -u seu-email@xicoleva.com:SEU_TOKEN \
    https://xico-leva.atlassian.net/rest/api/3/myself
  ```

- **404 Not Found**: URL ou Project Key incorreto
  - Verifique se o domínio é `xico-leva.atlassian.net`
  - Verifique se o project key é `SW`

- **Network error**: Problema de conectividade
  ```bash
  # Teste conectividade
  ping xico-leva.atlassian.net
  curl https://xico-leva.atlassian.net
  ```

**3. Verifique os logs do servidor:**
```bash
# Os logs mostrarão detalhes do erro
# Procure por mensagens começando com ❌
```

### Erro: "Cannot find module"
```bash
# Reinstalar dependências (Linux/Mac)
rm -rf node_modules package-lock.json
npm install

# Windows PowerShell
Remove-Item -Recurse -Force node_modules, package-lock.json
npm install
```

### Erro: "Twilio webhook timeout"
```bash
# 1. Verifique se ngrok está rodando
npx ngrok http 3000

# 2. Verifique se servidor está ativo
curl http://localhost:3000/health

# 3. Verifique webhook no Twilio
# URL deve ser: https://seu-ngrok.ngrok.io/whatsapp
```

### Erro: "OpenAI API key invalid"
```bash
# Verifique .env
# Certifique-se de ter créditos na conta OpenAI
# Teste: https://platform.openai.com/api-keys
```

### Erro: "Jira authentication failed"
```bash
# Verifique email e token no .env
# Teste manualmente:
curl -u seu-email@xicoleva.com:TOKEN \
  https://xico-leva.atlassian.net/rest/api/3/myself
```

### Bot não responde
**Checklist de diagnóstico:**

1. ✅ Servidor rodando?
   ```bash
   npm run start:legacy  # ou npm start
   ```

2. ✅ ngrok ativo (para desenvolvimento local)?
   ```bash
   npx ngrok http 3000
   ```

3. ✅ Webhook configurado no Twilio?
   - Vá em: Console Twilio > Messaging > Settings
   - URL: `https://seu-ngrok.ngrok.io/whatsapp` (dev) ou URL de produção
   - Método: `POST`

4. ✅ Variáveis `.env` corretas?
   ```bash
   # Verifique se existem:
   TWILIO_ACCOUNT_SID=...
   TWILIO_AUTH_TOKEN=...
   TWILIO_WHATSAPP_NUMBER=...
   OPENAI_API_KEY=...
   ```

5. ✅ Health check respondendo?
   ```bash
   curl http://localhost:3000/health
   # Deve retornar: {"status":"ok",...}
   ```

6. ✅ Logs do servidor?
   ```
   Procure por erros no terminal onde rodou npm start
   ```
   ```bash
   npx ngrok http 3000
   ```

3. ✅ Webhook configurado no Twilio?
   - Vá em: Console Twilio > Messaging > Settings
   - URL: `https://seu-ngrok.ngrok.io/whatsapp`
   - Método: `POST`

4. ✅ Variáveis `.env` corretas?
   ```bash
   # Verifique se existem:
   TWILIO_ACCOUNT_SID=...
   TWILIO_AUTH_TOKEN=...
   TWILIO_PHONE_NUMBER=...
   OPENAI_API_KEY=...
   ```

5. ✅ Health check respondendo?
   ```bash
   curl http://localhost:3000/health
   # Deve retornar: {"status":"ok",...}
   ```

### Teste falhou
```bash
# Execute validação completa
node teste-validacao-legacy.js

# Se falhar, verifique:
# 1. conversation-flow.json está válido?
# 2. Todas as categorias têm perguntas?
# 3. deliveryResponses está preenchido?
```

### Logs e Debug

**Ver logs do servidor:**
```bash
# Os logs aparecem automaticamente no terminal
npm run start:legacy  # ou npm start

# Procure por:
# ✅ Árvore de decisão carregada: 1.0.0
# ✅ ChatGPT inicializado
# 📡 Servidor rodando na porta 3000
```

**Logs importantes do bot:**
- `🤖 Pergunta livre detectada` - IA será usada
- `✅ Resposta IA obtida` - ChatGPT respondeu com sucesso
- `❌ Falha ao obter resposta IA` - IA falhou, verificar créditos OpenAI
- `🎯 Categoria detectada automaticamente` - KeywordDetector funcionou
- `📞 Cliente aceitou transferência` - Handoff para atendente iniciado
- `🎫 Ticket Jira criado` - Ticket criado com sucesso
- `👋 Sessão encerrada` - Cliente saiu do atendimento

**Debug de problemas com IA:**
```bash
# Verificar se ChatGPT está disponível
curl http://localhost:3000/health
# Veja o campo "services.chatGPT": true/false

# Testar API Key manualmente
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

**Debug de problemas com Jira:**
```bash
# Testar autenticação Jira
curl -u seu-email@xicoleva.com:TOKEN \
  https://xico-leva.atlassian.net/rest/api/3/myself

# Verificar projeto existe
curl -u seu-email@xicoleva.com:TOKEN \
  https://xico-leva.atlassian.net/rest/api/3/project/SW
```

**Nível de logs:**
- ✅ Verde: Sucesso
- ⚠️ Amarelo: Aviso
- ❌ Vermelho: Erro crítico
- 🔍 Azul: Informação de debug

### Erro: "Jira authentication failed"
```bash
# Verifique email e token no .env
# Teste manualmente com curl:
curl -u seu-email@xicoleva.com:TOKEN \
  https://xico-leva.atlassian.net/rest/api/3/myself
```

### Bot não responde
1. ✅ Servidor rodando? `npm start`
2. ✅ ngrok ativo? `npx ngrok http 3000`
3. ✅ Webhook configurado no Twilio?
### Para Deploy Imediato
- [x] index.js validado e testado
- [x] Testes automatizados passando (100%)
- [x] Health check funcionando
- [x] Hot-reload implementado
- [ ] Configurar variáveis de ambiente em produção
- [ ] Configurar webhook Twilio com URL de produção
- [ ] Monitorar logs em produção

### Melhorias Futuras (Backlog)
- [ ] Implementar testes unitários (Jest)
- [ ] Dashboard de métricas e analytics
- [ ] Suporte a múltiplos idiomas
- [ ] Sistema de agendamento de entregas
- [ ] Migração completa para arquitetura SOLID v2.0

### Em Desenvolvimento (v2.0)
- 🚧 Arquitetura SOLID completa
- 🚧 Separação em camadas (Controllers, Services, Managers)
- 🚧 Injeção de dependências
- 🚧 Testes unitários automatizados
- 🚧 Documentação técnica detalhada
## 🚀 Deploy em Produção

### Render.com (Recomendado) ⭐

1. **Criar conta no Render**
   - Acesse [render.com](https://render.com) e crie uma conta

2. **Criar Web Service**
   - Clique em "New +" > "Web Service"
   - Conecte seu repositório GitHub
   - Configure:
     - **Name**: `chatbot-xicoleva`
     - **Environment**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm run start:legacy` (ou `npm start`)
     - **Instance Type**: Free (para começar)

3. **Configurar Environment Variables**
   - Vá em "Environment" e adicione:
   ```
   TWILIO_ACCOUNT_SID=ACxxxxxxxxx
   TWILIO_AUTH_TOKEN=xxxxxxxxx
   TWILIO_PHONE_NUMBER=whatsapp:+14155238886
   TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
   OPENAI_API_KEY=sk-xxxxxxxxx
   JIRA_EMAIL=user@xicoleva.com
   JIRA_API_TOKEN=xxxxxxxxx
   ATTENDANT_WHATSAPP_NUMBER=whatsapp:+5511943867389
   TWILIO_HANDOFF_TEMPLATE_SID=HX620cf91cf47af30187361cb6b10d9752
   NODE_ENV=production
   ```

4. **Deploy**
   - Clique em "Create Web Service"
   - Aguarde o build e deploy
   - URL será: `https://chatbot-xicoleva.onrender.com`

5. **Configurar Twilio**
   - Vá em Twilio Console > Messaging
   - Webhook URL: `https://chatbot-xicoleva.onrender.com/whatsapp`
   - Método: `POST`

### Heroku

1. **Instalar Heroku CLI**
   ```bash
   # macOS
   brew tap heroku/brew && brew install heroku
   
   # Windows
   # Baixe em https://devcenter.heroku.com/articles/heroku-cli
   ```

2. **Login e criar app**
   ```bash
   heroku login
   heroku create chatbot-xicoleva
   ```

3. **Configurar variáveis**
   ```bash
   heroku config:set TWILIO_ACCOUNT_SID=ACxxxxxxxxx
   heroku config:set TWILIO_AUTH_TOKEN=xxxxxxxxx
   heroku config:set TWILIO_PHONE_NUMBER=whatsapp:+14155238886
   heroku config:set TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
   heroku config:set OPENAI_API_KEY=sk-xxxxxxxxx
   heroku config:set JIRA_EMAIL=user@xicoleva.com
   heroku config:set JIRA_API_TOKEN=xxxxxxxxx
   heroku config:set ATTENDANT_WHATSAPP_NUMBER=whatsapp:+5511943867389
   heroku config:set TWILIO_HANDOFF_TEMPLATE_SID=HX620cf91cf47af30187361cb6b10d9752
   heroku config:set NODE_ENV=production
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

5. **Verificar logs**
   ```bash
   heroku logs --tail
   ```

### Railway.app

1. **Criar conta no Railway**
   - Acesse [railway.app](https://railway.app)

2. **Novo Projeto**
   - Clique em "New Project"
   - Selecione "Deploy from GitHub repo"
   - Conecte seu repositório

3. **Configurar variáveis**
   - Vá em "Variables" e adicione todas as variáveis do `.env`

4. **Deploy automático**
   - Railway faz deploy automático a cada push

### DigitalOcean App Platform

1. **Criar App**
   - Acesse DigitalOcean > Apps
   - Conecte repositório GitHub

2. **Configurar**
   - Run Command: `npm run start:legacy`
   - Build Command: `npm install`
   - HTTP Port: `3000`

3. **Environment Variables**
   - Adicione todas as variáveis

4. **Deploy**
   - Clique em "Create Resources"

### VPS (AWS EC2, DigitalOcean Droplet, etc.)

1. **Conectar ao servidor**
   ```bash
   ssh root@seu-servidor.com
   ```

2. **Instalar Node.js**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **Clonar repositório**
   ```bash
   git clone https://github.com/seu-usuario/chatbot-xicoleva.git
   cd chatbot-xicoleva
   ```

4. **Configurar .env**
   ```bash
   nano .env
   # Cole as variáveis de ambiente
   ```

5. **Instalar dependências**
   ```bash
   npm install --production
   ```

6. **Instalar PM2 (gerenciador de processos)**
   ```bash
   npm install -g pm2
   ```

7. **Iniciar aplicação**
   ```bash
   pm2 start index.js --name chatbot
   pm2 startup
   pm2 save
   ```

8. **Configurar Nginx (opcional)**
   ```bash
   sudo apt-get install nginx
   sudo nano /etc/nginx/sites-available/chatbot
   ```
   
   Adicione:
   ```nginx
   server {
       listen 80;
       server_name seu-dominio.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```
   
   ```bash
   sudo ln -s /etc/nginx/sites-available/chatbot /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

9. **SSL com Certbot**
   ```bash
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot --nginx -d seu-dominio.com
   ```

### Checklist Pós-Deploy

- [ ] ✅ Servidor está rodando
- [ ] ✅ Health check responde: `curl https://seu-app.com/health`
- [ ] ✅ Webhook Twilio configurado
- [ ] ✅ Variáveis de ambiente corretas
- [ ] ✅ Testes manuais via WhatsApp
- [ ] ✅ Logs sem erros
- [ ] ✅ ChatGPT funcionando
- [ ] ✅ Jira criando tickets (se configurado)
- [ ] ✅ Monitoramento configurado

### Monitoramento

**Logs em produção:**
```bash
# Render/Heroku/Railway
# Use o painel web para ver logs

# VPS com PM2
pm2 logs chatbot
pm2 monit

# Verificar status
pm2 status
```

**Health checks:**
```bash
# Verificar status a cada 5 minutos
*/5 * * * * curl https://seu-app.com/health
```

---

## 📊 Tecnologias Utilizadas

### 🔧 Stack Principal

| Tecnologia | Versão | Finalidade |
|------------|--------|------------|
| **Node.js** | 18+ | Runtime JavaScript backend assíncrono |
| **Express** | 5.2.1 | Framework web minimalista para rotas HTTP |
| **Twilio** | 5.11.2 | WhatsApp Business API e templates formatados |
| **OpenAI** | 4.52.0 | ChatGPT API (GPT-3.5-turbo) para IA conversacional |
| **Jest** | 29.7.0 | Framework de testes com mocks e cobertura |
| **dotenv** | 17.2.3 | Gerenciamento seguro de variáveis de ambiente |
| **ngrok** | 5.0.0-beta.2 | Túnel HTTPS para desenvolvimento local |

### 🏗️ Arquitetura e Padrões

**Paradigma de Desenvolvimento:**
- ✅ **Arquitetura SOLID**: Separação de responsabilidades e baixo acoplamento
- ✅ **Princípio SRP**: Cada classe tem uma única responsabilidade
- ✅ **OCP**: Aberto para extensão (JSON config), fechado para modificação
- ✅ **LSP**: Interfaces substituíveis (AIService pode ser qualquer IA)
- ✅ **ISP**: Dependências minimalistas (apenas o necessário)
- ✅ **DIP**: Dependência de abstrações, não implementações

**Padrões de Design:**
- 🎯 **MVC Adaptado**: Controllers → Services → Managers → Utils
- 🔌 **Injeção de Dependências**: Manual via construtores
- 📄 **Strategy Pattern**: Múltiplas estratégias de resposta (FAQ, IA, Jira)
- 🏭 **Factory Pattern**: Criação de sessões e respostas
- 🔄 **Observer Pattern**: Eventos de mensagens Twilio

**Configuração e Dados:**
- 📋 **Configuração Externa**: JSON para fluxo de conversação
- 🧪 **TDD**: Test-Driven Development (164 testes)
- 💾 **Persistência**: In-memory com sessões voláteis (Redis futuro)
- 🌐 **APIs Externas**: RESTful (Twilio, OpenAI, Jira)
- 📊 **Logging**: Console estruturado (Winston planejado)

### 📈 Métricas de Código

| Métrica | Quantidade |
|---------|-----------|
| **Linhas de Código** | ~4.900 linhas |
| **Classes SOLID** | 13 classes |
| **Arquivos Fonte** | 13 arquivos (src/) |
| **Arquivos Legacy** | 2 arquivos (1.876 linhas) |
| **Testes** | 164 testes (14 suítes) |
| **Cobertura** | 68% statements |
| **Perfis de Usuário** | 3 perfis |
| **Categorias** | 12 categorias |
| **Perguntas FAQ** | 64 perguntas |
| **Versão** | 2.0.0 |

---

## 🎯 Próximos Passos & Roadmap

### ✅ Concluído (v1.0 - v2.0)
- [x] Sistema de chatbot funcional com WhatsApp via Twilio
- [x] Integração ChatGPT para perguntas livres com histórico de conversas
- [x] Sistema de menu multi-perfil (Cliente, Entregador, Lojista)
- [x] 64 perguntas catalogadas em 12 categorias (4 por perfil)
- [x] Detecção automática de intenções por keywords com suporte a frases compostas
- [x] Transferência inteligente para atendente humano com handoff
- [x] Integração Jira para criação automática de tickets
- [x] Refatoração completa com arquitetura SOLID (13 classes)
- [x] 164 testes automatizados (9 unitários + 5 integração)
- [x] Hot-reload de configuração sem reiniciar servidor
- [x] Health check com estatísticas de sessões e status de serviços
- [x] Comandos especiais (TESTAR IA, JIRA, ENCERRAR)
- [x] **Proteção contra Prompt Injection** - Segurança avançada contra manipulação de IA
- [x] **Detecção de Idiomas** - Suporte apenas português, bloqueia outros idiomas
- [x] **Rate Limiting** - Proteção contra spam (5 msg/min por usuário)
- [x] **Timeout Automático** - Sessões expiram após 5 minutos de inatividade
- [x] **Limpeza de Memória IA** - Históricos removidos após 15 minutos
- [x] **HealthMonitor** - Monitoramento completo de métricas do sistema
- [x] **LanguageDetector** - Detecção Unicode (árabe, chinês, cirílico, etc)
- [x] **AI Prompts Centralizados** - Configuração de prompts em arquivo separado
- [x] Documentação completa e atualizada (2300+ linhas)

### 🚧 Em Desenvolvimento (v2.1)
- [ ] Migração completa para SOLID v2.0 em produção
- [ ] Aumentar cobertura de testes para 85%+
- [ ] Persistência de sessões (Redis/PostgreSQL)
- [ ] Dashboard de métricas e analytics
- [ ] Logs estruturados (Winston/Pino)
- [ ] CI/CD automatizado (GitHub Actions)

### 📋 Backlog (v3.0)
- [ ] Suporte a múltiplos idiomas (i18n) - Base de detecção de idiomas já implementada
- [ ] Integração com outros provedores de IA (Google Gemini, Claude)
- [ ] Sistema de cache para respostas frequentes (Redis)
- [ ] Suporte a anexos (imagens, PDFs, áudios)
- [ ] Webhooks para eventos do bot
- [ ] API REST pública para gerenciamento do bot
- [ ] Interface web de administração (React/Next.js)
- [ ] Sistema de agendamento de mensagens
- [ ] Integração com CRM (Salesforce, HubSpot)
- [ ] WebSockets para atualizações em tempo real
- [ ] Testes E2E com Playwright
- [ ] TypeScript migration para maior segurança de tipos

### 🎨 Melhorias Futuras
- [ ] Análise de sentimento nas mensagens dos usuários
- [ ] Sugestões automáticas de respostas baseadas em ML
- [ ] Machine Learning para classificação de intenções
- [ ] Sistema de avaliação de conversas (rating)
- [ ] Relatórios de conversas exportáveis (CSV, PDF)
- [ ] Integração com Google Analytics para métricas
- [ ] Busca semântica de perguntas com embeddings
- [ ] Suporte a voz (speech-to-text e text-to-speech)

---

## 🤝 Contribuição

Contribuições são bem-vindas! Para contribuir:

### Como Contribuir

1. **Fork o projeto**
   ```bash
   # Clique em "Fork" no GitHub
   ```

2. **Clone seu fork**
   ```bash
   git clone https://github.com/seu-usuario/chatbot-xicoleva.git
   cd chatbot-xicoleva
   ```

3. **Crie uma branch para sua feature**
   ```bash
   git checkout -b feature/nova-feature
   # ou
   git checkout -b fix/correcao-bug
   ```

4. **Faça suas alterações e commit**
   ```bash
   git add .
   git commit -m 'feat: Adiciona nova feature'
   # ou
   git commit -m 'fix: Corrige bug no processamento'
   ```

5. **Execute os testes**
   ```bash
   npm test
   npm run test:coverage
   ```

6. **Push para o GitHub**
   ```bash
   git push origin feature/nova-feature
   ```

7. **Abra um Pull Request**
   - Vá para o repositório original no GitHub
   - Clique em "New Pull Request"
   - Descreva suas alterações detalhadamente

### Padrões de Commit

Use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - Nova funcionalidade
- `fix:` - Correção de bug
- `docs:` - Documentação
- `style:` - Formatação de código
- `refactor:` - Refatoração de código
- `test:` - Adição/modificação de testes
- `chore:` - Tarefas de manutenção

**Exemplos:**
```
feat: Adiciona suporte a múltiplos idiomas
fix: Corrige detecção de keywords
docs: Atualiza README com exemplos de uso
test: Adiciona testes para SessionManager
```

### Diretrizes

- ✅ Mantenha código limpo e bem comentado
- ✅ Siga os princípios SOLID
- ✅ Adicione testes para novas funcionalidades
- ✅ Atualize a documentação quando necessário
- ✅ Certifique-se que todos os testes passam
- ✅ Mantenha cobertura de testes acima de 80%

### Áreas que Precisam de Ajuda

- 🐛 Correção de bugs
- 📝 Melhoria da documentação
- 🧪 Adição de testes
- 🌐 Tradução para outros idiomas
- ✨ Novas funcionalidades do roadmap
- 🎨 Melhorias de UX nas mensagens do bot

---

## 📄 Licença

Este projeto está licenciado sob a **ISC License**.

### ISC License

```
Copyright (c) 2026, XicoLeva

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

---

## 👨‍💻 Suporte e Contato

### 📧 Canais de Suporte

- **Email**: suporte@xicoleva.com
- **WhatsApp**: +55 11 99999-9999
- **Website**: [xicoleva.com](https://xicoleva.com)
- **GitHub Issues**: Para bugs e sugestões

### 💬 Comunidade

- **Discussões**: Use GitHub Discussions para perguntas gerais
- **Issues**: Reporte bugs e solicite features
- **Pull Requests**: Contribua com código

### 🆘 Precisa de Ajuda?

**Para problemas técnicos:**
1. Verifique a seção [Troubleshooting](#-troubleshooting)
2. Consulte os [logs do servidor](#logs-e-debug)
3. Abra uma issue no GitHub com:
   - Versão do Node.js
   - Sistema operacional
   - Mensagem de erro completa
   - Steps para reproduzir o problema

**Para dúvidas sobre configuração:**
1. Revise a seção [Configuração Avançada](#%EF%B8%8F-configuração-avançada)
2. Verifique o arquivo `.env.example`
3. Consulte a documentação da API (Twilio, OpenAI, Jira)

---

## ❓ FAQ (Perguntas Frequentes)

### Geral

**P: Preciso pagar para usar o bot?**  
R: O código é gratuito (licença ISC), mas você precisará de contas pagas em:
- Twilio (WhatsApp API) - ~$0.005 por mensagem
- OpenAI (ChatGPT) - ~$0.002 por 1K tokens
- Jira (opcional) - Gratuito para até 10 usuários

**P: Posso usar em produção?**  
R: Sim! Use a versão Legacy v1.0 (`npm run start:legacy`) que está testada e validada.

**P: Qual a diferença entre v1.0 e v2.0?**  
R: 
- v1.0 (Legacy): Código funcional em produção, monolítico
- v2.0 (SOLID): Refatoração com arquitetura SOLID, em desenvolvimento

**P: Quantas mensagens o bot aguenta?**  
R: Depende da infraestrutura. Em servidor básico (1GB RAM): ~100 usuários simultâneos.

### Configuração

**P: ngrok é obrigatório?**  
R: Apenas para desenvolvimento local. Em produção, use URL direta do servidor.

**P: Posso usar outro provedor de IA?**  
R: Sim, mas precisará adaptar o `ChatGPTService`. No roadmap está previsto suporte a Gemini e Claude.

**P: Como adicionar mais perfis?**  
R: Edite `conversation-flow.json` e adicione um novo objeto em `profiles`:
```json
"profiles": {
  "motorista": {
    "id": "motorista",
    "name": "Motorista",
    "emoji": "🚗",
    "systemPrompt": "...",
    "categories": [...]
  }
}
```

**P: Posso desativar o Jira?**  
R: Sim, não configure `JIRA_EMAIL` e `JIRA_API_TOKEN` no `.env`. O bot funcionará sem integração Jira.

### Desenvolvimento

**P: Como adiciono novos comandos?**  
R: 
1. Edite `BotController.js` (ou `legacy/index.js`)
2. Adicione lógica no método de processamento de mensagens
3. Adicione testes em `tests/`

**P: Como depuro mensagens específicas?**  
R: Adicione logs no processamento de mensagens:
```javascript
console.log('📨 Mensagem recebida:', { from, message });
```

**P: Como testo sem WhatsApp?**  
R: Use os testes automatizados:
```bash
npm test
```

**P: Como faço para o bot lembrar conversas anteriores?**  
R: O `ChatGPTService` já mantém histórico por usuário em memória. Para persistir entre reinicializações, implemente Redis/PostgreSQL.

### Produção

**P: Como escalar para muitos usuários?**  
R:
1. Use servidor com mais recursos (2GB+ RAM)
2. Implemente Redis para sessões persistentes
3. Use load balancer (Nginx, AWS ELB)
4. Configure cache para respostas frequentes

**P: Como monitoro o bot em produção?**  
R: 
- Use `/health` endpoint para status
- Configure alertas com UptimeRobot ou Pingdom
- Use PM2 para logs (`pm2 logs`)
- Implemente logging estruturado (Winston)

**P: O que fazer se o bot parar de responder?**  
R:
1. Verifique `/health` endpoint
2. Revise logs do servidor
3. Verifique créditos da OpenAI
4. Confirme webhook do Twilio
5. Reinicie o servidor se necessário

**P: Como atualizo o bot sem downtime?**  
R:
1. Use PM2: `pm2 reload chatbot`
2. Ou configure blue-green deployment
3. Ou use rolling updates no Kubernetes

### Segurança

**P: Como protejo minhas API keys?**  
R:
- NUNCA commite o `.env` no Git (já está no `.gitignore`)
- Use `.gitignore` para excluir `.env`
- Em produção, use secrets do provedor (Render, Heroku)
- Rotacione keys regularmente

**P: O bot está seguro contra ataques?**  
R: Implementações recomendadas:
- Rate limiting por usuário
- Validação de entrada
- Sanitização de mensagens
- Timeout em requisições
- Logs de auditoria

**P: Como protejo contra spam?**  
R: Adicione rate limiting no código:
```javascript
// Máximo 10 mensagens por minuto por usuário
const rateLimits = new Map();
if (rateLimits.get(from) > 10) {
  return 'Muitas mensagens. Aguarde um momento.';
}
```

### Customização

**P: Como mudo o idioma do bot?**  
R: Edite todas as mensagens em `conversation-flow.json` > `messages` e nas respostas das perguntas.

**P: Como personalizo as mensagens?**  
R: Edite `conversation-flow.json`:
- `messages.welcome`: Mensagem de boas-vindas
- `messages.selectProfile`: Seleção de perfil
- `messages.feedbackOptions`: Opções de feedback
- E todas as respostas das perguntas

**P: Como adiciono emojis personalizados?**  
R: Edite os campos `emoji` em `conversation-flow.json`:
```json
"categories": [
  {
    "emoji": "🎯",  // Mude aqui
    "name": "Categoria"
  }
]
```

---

## 🙏 Agradecimentos

### 🔧 Tecnologias e Ferramentas

Agradecimentos especiais às tecnologias que tornaram este projeto possível:

- 💬 [**Twilio**](https://www.twilio.com/) - WhatsApp Business API robusta e confiável
- 🤖 [**OpenAI**](https://openai.com/) - ChatGPT API (GPT-3.5-turbo) revolucionária
- 🎫 [**Atlassian Jira**](https://www.atlassian.com/software/jira) - Sistema profissional de tickets
- 🟢 [**Node.js**](https://nodejs.org/) - Runtime JavaScript de alta performance
- ⚡ [**Express**](https://expressjs.com/) - Framework web minimalista e poderoso
- 🧪 [**Jest**](https://jestjs.io/) - Framework de testes completo e intuitivo
- 🌐 [**ngrok**](https://ngrok.com/) - Túnel HTTPS para desenvolvimento local

### 📚 Recursos e Inspirações

- [SOLID Principles](https://en.wikipedia.org/wiki/SOLID) - Fundamentos de design orientado a objetos
- [Clean Code (Robert C. Martin)](https://www.amazon.com/Clean-Code-Handbook-Software-Craftsmanship/dp/0132350882) - Best practices de código limpo
- [Design Patterns (Gang of Four)](https://en.wikipedia.org/wiki/Design_Patterns) - Padrões de projeto clássicos
- [12 Factor App](https://12factor.net/) - Metodologia para aplicações modernas

### 👥 Comunidade

Agradecimento especial à comunidade de desenvolvedores que contribuem com:
- 🐛 Reportes de bugs e sugestões
- 💡 Ideias e melhorias
- 📖 Documentação e tutoriais
- 🧪 Testes e validações

---

## 📈 Estatísticas do Projeto

### 📊 Resumo Geral

```
🤖 ChatBot XicoLeva v2.0.0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📦 CÓDIGO
  ├─ Linhas totais:         ~4.900 linhas
  ├─ Classes SOLID:         13 classes
  ├─ Arquivos fonte:        13 arquivos (src/)
  ├─ Config:                1 arquivo (ai-prompts.js)
  ├─ Legacy code:           2 arquivos (1.876 linhas)
  └─ Versão:                2.0.0

🧪 TESTES
  ├─ Total de testes:       164 testes
  ├─ Suítes de teste:       14 suítes
  ├─ Testes unitários:      9 suítes
  ├─ Testes integração:     5 suítes
  ├─ Cobertura:             68% statements
  └─ Tempo execução:        ~6s

📋 CONTEÚDO
  ├─ Perfis de usuário:     3 perfis
  ├─ Categorias:            12 categorias
  ├─ Perguntas FAQ:         64 perguntas
  └─ System prompts:        3 prompts de IA

🔧 FUNCIONALIDADES
  ├─ WhatsApp (Twilio):     ✅ Integrado
  ├─ ChatGPT (OpenAI):      ✅ Integrado
  ├─ Jira (Tickets):        ✅ Integrado
  ├─ Handoff humanos:       ✅ Implementado
  ├─ Hot-reload config:     ✅ Disponível
  └─ Health check:          ✅ Funcionando

🎯 QUALIDADE
  ├─ Arquitetura:           SOLID
  ├─ Testes automatizados:  ✅ 164 testes
  ├─ Documentação:          ✅ Completa
  ├─ Produção:              ✅ Legacy v1.0
  └─ TypeScript:            ⚠️ Planejado (v3.0)
```

### 🏆 Conquistas
64 testes** automatizados com Jest
- ✅ **68% cobertura** de código
- ✅ **13 classes** seguindo princípios SOLID
- ✅ **64 perguntas** catalogadas e testadas
- ✅ **3 perfis** especializados (Cliente, Entregador, Lojista)
- ✅ **12 categorias** (4 por perfil)
- ✅ **Integração completa** com Twilio, OpenAI e Jira
- ✅ **Segurança IA** com proteção contra prompt injection
- ✅ **Detecção de idiomas** (suporta apenas português)
- ✅ **Rate limiting** e timeout automático de sessões
- ✅ **Documentação** com 22 com Twilio, OpenAI e Jira
- ✅ **Documentação** com 2000+ linhas
- ✅ **Produção validada** com Legacy v1.0

### 📅 Histórico de Versões

| Versão | Data | Destaques |
|--------|------|-----------|
| **v2.0.0** | Jan/2026 | Arquitetura SOLID, 164 testes, 13 classes |
| **v1.0.0** | Jan/2026 | Versão Legacy em produção, código monolítico |

---

## 📄 Licença

Este projeto está licenciado sob a **ISC License**.

```
Copyright (c) 2026, XicoLeva

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

---

## 📞 Suporte e Contato

### 💬 Canais de Suporte

- **📧 Email**: suporte@xicoleva.com
- **💬 WhatsApp**: +55 11 99999-9999
- **🌐 Website**: [xicoleva.com](https://xicoleva.com)
- **🐛 GitHub Issues**: Para bugs e feature requests

### 🆘 Precisa de Ajuda?

**Para problemas técnicos:**
1. ✅ Verifique a seção [Troubleshooting](#-troubleshooting)
2. ✅ Consulte os [logs do servidor](#logs-e-debug)
3. ✅ Revise o [FAQ](#-faq-perguntas-frequentes)
4. ✅ Abra uma issue no GitHub com:
   - Versão do Node.js (`node --version`)
   - Sistema operacional
   - Mensagem de erro completa
   - Steps para reproduzir o problema

**Para dúvidas sobre configuração:**
1. ✅ Revise a seção [Instalação](#-instalação)
2. ✅ Verifique o arquivo `.env.example`
3. ✅ Consulte a documentação oficial:
   - [Twilio Docs](https://www.twilio.com/docs/whatsapp)
   - [OpenAI Docs](https://platform.openai.com/docs)
   - [Jira API Docs](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)

---

<div align="center">

### ⭐ Se este projeto foi útil, considere dar uma estrela!

**Desenvolvido com ❤️ para a XicoLeva**

[⬆ Voltar ao topo](#-chatbot-xicoleva)

</div>
- [Express.js](https://expressjs.com/) - Framework web
- [Jest](https://jestjs.io/) - Framework de testes
- [ngrok](https://ngrok.com/) - Túnel para desenvolvimento

### Recursos e Inspiração

- [Arquitetura SOLID](https://en.wikipedia.org/wiki/SOLID) - Princípios de design
- [Conventional Commits](https://www.conventionalcommits.org/) - Padrão de commits
- [Semantic Versioning](https://semver.org/) - Versionamento

---

## 📈 Estatísticas do Projeto

### Métricas de Código
500+ linhas
- **Classes**: 13 classes principais
- **Testes**: 85 testes (71 unitários + 14 integração)
- **Cobertura**: ~92tes (47 unitários + 8 integração)
- **Cobertura**: ~85% de cobertura de código
- **Dependências**: 6 principais (3 produção + 3 dev)

### Funcionalidades

- **Perfis**: 3 (Cliente, Entregador, Lojista)
- **Categorias**: 12 categorias de perguntas
- **Perguntas**: 66 perguntas catalogadas
- **Respostas Pré-definidas**: 5 tipos de delivery responses
- **Keywords**: 100+ palavras-chave para detecção
- **Endpoints**: 4 rotas HTTP

---

**Desenvolvido com ❤️ pela equipe XicoLeva**

*Última atualização: Janeiro 2026*