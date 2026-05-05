/**
 * LanguageDetector
 * 
 * Responsabilidade: Detectar idioma da mensagem e validar se é português
 * SOLID: Single Responsibility - Apenas detecta e valida idiomas
 */

class LanguageDetector {
  constructor() {
    // Ranges Unicode para diferentes scripts/alfabetos
    this.unicodeRanges = {
      // Árabe (0600-06FF, 0750-077F, 08A0-08FF, FB50-FDFF, FE70-FEFF)
      arabic: /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/,
      
      // Chinês/Japonês/Coreano (CJK)
      cjk: /[\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]/,
      
      // Cirílico (Russo, etc)
      cyrillic: /[\u0400-\u04FF]/,
      
      // Hebraico
      hebrew: /[\u0590-\u05FF]/,
      
      // Grego
      greek: /[\u0370-\u03FF]/,
      
      // Tailandês
      thai: /[\u0E00-\u0E7F]/,
      
      // Devanagari (Hindi, etc)
      devanagari: /[\u0900-\u097F]/,
      
      // Latino (inclui português, inglês, espanhol, etc)
      latin: /^[a-zA-ZÀ-ÿ\s\d\.,!?;:()\-'"@#$%&*+=\[\]{}|\\/<>€£¥¢°§¶†‡•…„""''‹›«»\n\r]+$/
    };

    // Palavras comuns em português para validação adicional
    this.portugueseWords = [
      'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das',
      'em', 'no', 'na', 'nos', 'nas', 'para', 'por', 'com', 'sem',
      'eu', 'você', 'ele', 'ela', 'nós', 'vocês', 'eles', 'elas',
      'sim', 'não', 'oi', 'olá', 'tchau', 'obrigado', 'obrigada',
      'por favor', 'desculpe', 'perdão',
      'que', 'qual', 'quais', 'como', 'quando', 'onde', 'porque', 'quanto',
      'pedido', 'entrega', 'pagamento', 'ajuda', 'menu', 'voltar'
    ];
  }

  /**
   * Detecta o tipo de script/alfabeto da mensagem
   * @param {string} message - Mensagem a ser analisada
   * @returns {string} - Tipo de script detectado
   */
  detectScript(message) {
    if (this.unicodeRanges.arabic.test(message)) return 'arabic';
    if (this.unicodeRanges.cjk.test(message)) return 'cjk';
    if (this.unicodeRanges.cyrillic.test(message)) return 'cyrillic';
    if (this.unicodeRanges.hebrew.test(message)) return 'hebrew';
    if (this.unicodeRanges.greek.test(message)) return 'greek';
    if (this.unicodeRanges.thai.test(message)) return 'thai';
    if (this.unicodeRanges.devanagari.test(message)) return 'devanagari';
    if (this.unicodeRanges.latin.test(message)) return 'latin';
    
    return 'unknown';
  }

  /**
   * Verifica se a mensagem contém caracteres não-latinos
   * @param {string} message - Mensagem a ser verificada
   * @returns {boolean}
   */
  hasNonLatinCharacters(message) {
    const script = this.detectScript(message);
    return script !== 'latin' && script !== 'unknown';
  }

  /**
   * Verifica se a mensagem está em português (validação simples)
   * @param {string} message - Mensagem a ser verificada
   * @returns {boolean}
   */
  isLikelyPortuguese(message) {
    // Primeiro verifica se usa alfabeto latino
    if (this.hasNonLatinCharacters(message)) {
      return false;
    }

    // Se for muito curta (menos de 3 caracteres), aceita
    const cleaned = message.trim();
    if (cleaned.length < 3) {
      return true;
    }

    // Se for apenas números, aceita
    if (/^\d+$/.test(cleaned)) {
      return true;
    }

    // Verifica se contém pelo menos uma palavra comum em português
    const lowerMessage = message.toLowerCase();
    const hasPortugueseWord = this.portugueseWords.some(word => {
      const regex = new RegExp(`\\b${word}\\b`, 'i');
      return regex.test(lowerMessage);
    });

    // Se tiver acento português típico, provavelmente é português
    const hasPortugueseAccent = /[áàâãéêíóôõúç]/i.test(message);

    // Aceita se tiver palavra em português OU acento português OU for curta
    return hasPortugueseWord || hasPortugueseAccent || cleaned.length < 15;
  }

  /**
   * Obtém mensagem de redirecionamento para idioma não suportado
   * @param {string} detectedScript - Script detectado
   * @returns {string}
   */
  getLanguageRedirectMessage(detectedScript) {
    const scriptNames = {
      'arabic': 'árabe',
      'cjk': 'chinês/japonês/coreano',
      'cyrillic': 'cirílico (russo)',
      'hebrew': 'hebraico',
      'greek': 'grego',
      'thai': 'tailandês',
      'devanagari': 'hindi'
    };

    const scriptName = scriptNames[detectedScript] || 'desconhecido';

    return `🌍 IDIOMA NÃO SUPORTADO

Detectamos que você está escrevendo em ${scriptName}.

O Fala, Xico! atende APENAS em Português Brasileiro. 🇧🇷

Por favor, envie suas mensagens em português para que possamos ajudá-lo!

━━━━━━━━━━━━━━━━━━━━

🌍 LANGUAGE NOT SUPPORTED

We detected you're writing in ${scriptName}.

Fala, Xico! only supports Brazilian Portuguese. 🇧🇷

Please send your messages in Portuguese so we can help you!`;
  }

  /**
   * Valida se a mensagem pode ser processada
   * @param {string} message - Mensagem a validar
   * @returns {Object} - { valid: boolean, reason?: string, message?: string }
   */
  validateMessage(message) {
    // Mensagens vazias ou muito curtas (comandos) sempre passam
    const trimmed = message.trim();
    if (trimmed.length === 0 || trimmed.length <= 2) {
      return { valid: true };
    }

    // Se for apenas números, sempre passa (seleção de menu)
    if (/^\d+$/.test(trimmed)) {
      return { valid: true };
    }

    // Detecta script não-latino
    const script = this.detectScript(message);
    if (script !== 'latin' && script !== 'unknown') {
      return {
        valid: false,
        reason: `non_latin_script_${script}`,
        message: this.getLanguageRedirectMessage(script),
        detectedScript: script
      };
    }

    // Se usar alfabeto latino mas não parecer português
    if (script === 'latin' && trimmed.length > 15) {
      if (!this.isLikelyPortuguese(message)) {
        // Mensagem em alfabeto latino mas provavelmente não é português
        // Aqui podemos ser mais lenientes e apenas avisar
        // sem bloquear completamente
        console.log(`⚠️ Mensagem pode não estar em português: "${trimmed.substring(0, 50)}..."`);
      }
    }

    return { valid: true };
  }

  /**
   * Sanitiza mensagem removendo caracteres problemáticos
   * @param {string} message - Mensagem a sanitizar
   * @returns {string}
   */
  sanitizeMessage(message) {
    // Remove caracteres de controle, mas mantém quebras de linha e espaços
    let sanitized = message.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    
    // Preserva espaços entre palavras, remove apenas extras nas pontas
    return sanitized.trim();
  }
}

module.exports = LanguageDetector;
