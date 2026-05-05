const fs = require('fs');
const path = require('path');

/**
 * ConversationFlowLoader
 * 
 * Responsabilidade: Carregar e validar o arquivo de configuração da árvore de decisão
 * SOLID: Single Responsibility - Apenas carrega e valida o arquivo JSON
 */
class ConversationFlowLoader {
  constructor(filePath = null) {
    this.filePath = filePath || path.join(__dirname, '../../conversation-flow.json');
    this.flow = null;
  }

  /**
   * Carrega o arquivo de configuração
   * @returns {Object} Objeto com a configuração da conversa
   * @throws {Error} Se o arquivo não existir ou for inválido
   */
  load() {
    try {
      const fileContent = fs.readFileSync(this.filePath, 'utf8');
      this.flow = JSON.parse(fileContent);
      this.validate();
      console.log('✅ Árvore de decisão carregada:', this.flow.version);
      return this.flow;
    } catch (error) {
      throw new Error(`Erro ao carregar conversation-flow.json: ${error.message}`);
    }
  }

  /**
   * Valida a estrutura do arquivo
   * @throws {Error} Se a estrutura for inválida
   */
  validate() {
    if (!this.flow.profiles) {
      throw new Error('Arquivo de configuração inválido: falta "profiles"');
    }
    if (!this.flow.version) {
      throw new Error('Arquivo de configuração inválido: falta "version"');
    }
  }

  /**
   * Retorna o fluxo carregado
   * @returns {Object}
   */
  getFlow() {
    if (!this.flow) {
      this.load();
    }
    return this.flow;
  }

  /**
   * Recarrega o arquivo (útil para hot-reload)
   */
  reload() {
    this.flow = null;
    return this.load();
  }
}

module.exports = ConversationFlowLoader;
