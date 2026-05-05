const { getSystemPrompt } = require('../config/ai-prompts');

/**
 * ProfileManager
 * 
 * Responsabilidade: Gerenciar informações sobre perfis de usuários
 * SOLID: Single Responsibility - Apenas gerencia perfis
 */
class ProfileManager {
  constructor(conversationFlow) {
    this.flow = conversationFlow;
  }

  /**
   * Obtém dados de um perfil
   * @param {string} profileId - ID do perfil (cliente/entregador/lojista)
   * @returns {Object|null}
   */
  getProfile(profileId) {
    return this.flow.profiles[profileId] || null;
  }

  /**
   * Obtém o system prompt de um perfil para IA
   * Usa configuração centralizada de ai-prompts.js
   * @param {string} profileId
   * @returns {string}
   */
  getSystemPrompt(profileId) {
    // Prioriza configuração centralizada sobre conversation-flow.json
    return getSystemPrompt(profileId);
  }

  /**
   * Obtém categorias de um perfil
   * @param {string} profileId
   * @returns {Array}
   */
  getCategories(profileId) {
    const profile = this.getProfile(profileId);
    return profile?.categories || [];
  }

  /**
   * Obtém uma categoria específica
   * @param {string} profileId
   * @param {number} categoryId
   * @returns {Object|null}
   */
  getCategory(profileId, categoryId) {
    const categories = this.getCategories(profileId);
    return categories.find(cat => cat.id === categoryId) || null;
  }

  /**
   * Obtém todas as perguntas de um perfil
   * @param {string} profileId
   * @returns {Array}
   */
  getAllQuestions(profileId) {
    const categories = this.getCategories(profileId);
    const questions = [];
    
    categories.forEach(category => {
      category.questions.forEach(q => {
        questions.push({
          key: q.id.toString(),
          question: q.question,
          answer: q.answer,
          categoryId: category.id
        });
      });
    });
    
    return questions;
  }

  /**
   * Obtém todas as perguntas de um perfil (alias de getAllQuestions)
   * @param {string} profileId
   * @returns {Array}
   */
  getQuestions(profileId) {
    return this.getAllQuestions(profileId);
  }

  /**
   * Obtém categorias formatadas para exibição
   * @param {string} profileId
   * @returns {Array}
   */
  getFormattedCategories(profileId) {
    const categories = this.getCategories(profileId);
    
    return categories.map(cat => ({
      nome: `${cat.emoji} ${cat.name.toUpperCase()}`,
      perguntas: cat.questions.map(q => ({
        key: q.id.toString(),
        question: q.question,
        answer: q.answer
      }))
    }));
  }

  /**
   * Verifica se um perfil existe
   * @param {string} profileId
   * @returns {boolean}
   */
  exists(profileId) {
    return !!this.getProfile(profileId);
  }

  /**
   * Lista todos os perfis disponíveis
   * @returns {Array<string>}
   */
  listProfiles() {
    return Object.keys(this.flow.profiles);
  }
}

module.exports = ProfileManager;
