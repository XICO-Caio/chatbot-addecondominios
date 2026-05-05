/**
 * HealthMonitor
 * 
 * Responsabilidade: Monitorar saúde do sistema e detectar problemas
 */
class HealthMonitor {
  constructor() {
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      aiCalls: 0,
      aiFailures: 0,
      jiraCalls: 0,
      jiraFailures: 0,
      averageResponseTime: 0,
      lastError: null,
      lastErrorTime: null,
      startTime: Date.now()
    };
    this.requestTimes = [];
  }

  /**
   * Registra uma requisição bem-sucedida
   * @param {number} responseTime - Tempo de resposta em ms
   */
  recordSuccess(responseTime) {
    this.metrics.totalRequests++;
    this.metrics.successfulRequests++;
    this.updateAverageResponseTime(responseTime);
  }

  /**
   * Registra uma requisição que falhou
   * @param {Error} error
   */
  recordFailure(error) {
    this.metrics.totalRequests++;
    this.metrics.failedRequests++;
    const errorMessage = error?.message || error?.toString() || String(error);
    this.metrics.lastError = errorMessage;
    this.metrics.lastErrorTime = new Date().toISOString();
    console.error('❌ Health Monitor - Falha registrada:', errorMessage);
  }

  /**
   * Registra chamada à IA
   * @param {boolean} success
   */
  recordAICall(success) {
    this.metrics.aiCalls++;
    if (!success) {
      this.metrics.aiFailures++;
    }
  }

  /**
   * Registra chamada ao Jira
   * @param {boolean} success
   */
  recordJiraCall(success) {
    this.metrics.jiraCalls++;
    if (!success) {
      this.metrics.jiraFailures++;
    }
  }

  /**
   * Atualiza tempo médio de resposta
   * @param {number} responseTime
   */
  updateAverageResponseTime(responseTime) {
    this.requestTimes.push(responseTime);
    
    // Mantém apenas últimas 100 requisições
    if (this.requestTimes.length > 100) {
      this.requestTimes.shift();
    }
    
    const sum = this.requestTimes.reduce((a, b) => a + b, 0);
    this.metrics.averageResponseTime = Math.round(sum / this.requestTimes.length);
  }

  /**
   * Obtém métricas do sistema
   * @returns {Object}
   */
  getMetrics() {
    const uptime = Date.now() - this.metrics.startTime;
    const uptimeMinutes = Math.floor(uptime / 60000);
    
    return {
      ...this.metrics,
      uptime: uptimeMinutes,
      successRate: this.metrics.totalRequests > 0 
        ? ((this.metrics.successfulRequests / this.metrics.totalRequests) * 100).toFixed(2) + '%'
        : 'N/A',
      aiSuccessRate: this.metrics.aiCalls > 0
        ? (((this.metrics.aiCalls - this.metrics.aiFailures) / this.metrics.aiCalls) * 100).toFixed(2) + '%'
        : 'N/A',
      jiraSuccessRate: this.metrics.jiraCalls > 0
        ? (((this.metrics.jiraCalls - this.metrics.jiraFailures) / this.metrics.jiraCalls) * 100).toFixed(2) + '%'
        : 'N/A'
    };
  }

  /**
   * Verifica se o sistema está saudável
   * @returns {Object}
   */
  checkHealth() {
    const metrics = this.getMetrics();
    const issues = [];
    
    // Verifica taxa de sucesso
    if (this.metrics.totalRequests > 10) {
      const successRate = (this.metrics.successfulRequests / this.metrics.totalRequests) * 100;
      if (successRate < 90) {
        issues.push(`Taxa de sucesso baixa: ${successRate.toFixed(2)}%`);
      }
    }
    
    // Verifica falhas da IA
    if (this.metrics.aiCalls > 5) {
      const aiSuccessRate = ((this.metrics.aiCalls - this.metrics.aiFailures) / this.metrics.aiCalls) * 100;
      if (aiSuccessRate < 80) {
        issues.push(`IA com muitas falhas: ${aiSuccessRate.toFixed(2)}% de sucesso`);
      }
    }
    
    // Verifica falhas do Jira
    if (this.metrics.jiraCalls > 3) {
      const jiraSuccessRate = ((this.metrics.jiraCalls - this.metrics.jiraFailures) / this.metrics.jiraCalls) * 100;
      if (jiraSuccessRate < 80) {
        issues.push(`Jira com muitas falhas: ${jiraSuccessRate.toFixed(2)}% de sucesso`);
      }
    }
    
    // Verifica tempo de resposta
    if (this.metrics.averageResponseTime > 5000) {
      issues.push(`Tempo de resposta alto: ${this.metrics.averageResponseTime}ms`);
    }
    
    return {
      healthy: issues.length === 0,
      issues: issues,
      metrics: metrics
    };
  }

  /**
   * Reseta métricas (útil para testes)
   */
  reset() {
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      aiCalls: 0,
      aiFailures: 0,
      jiraCalls: 0,
      jiraFailures: 0,
      averageResponseTime: 0,
      lastError: null,
      lastErrorTime: null,
      startTime: Date.now()
    };
    this.requestTimes = [];
  }
}

module.exports = HealthMonitor;
