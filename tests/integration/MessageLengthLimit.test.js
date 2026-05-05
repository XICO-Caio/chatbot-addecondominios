const request = require('supertest');
const app = require('../../index');

describe('Message Length Limit', () => {
  test('Deve aceitar mensagens com menos de 500 caracteres', async () => {
    const shortMessage = 'Esta é uma mensagem curta';
    
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        Body: shortMessage
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(response.text).not.toContain('muito longa');
  });

  test('Deve rejeitar mensagens com exatamente 501 caracteres', async () => {
    const longMessage = 'a'.repeat(501);
    
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        Body: longMessage
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(response.text).toContain('muito longa');
    expect(response.text).toContain('Limite: 500 caracteres');
    expect(response.text).toContain('Sua mensagem: 501 caracteres');
  });

  test('Deve rejeitar mensagens com mais de 500 caracteres', async () => {
    const longMessage = 'a'.repeat(1000);
    
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        Body: longMessage
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(response.text).toContain('muito longa');
    expect(response.text).toContain('Limite: 500 caracteres');
    expect(response.text).toContain('Sua mensagem: 1000 caracteres');
  });

  test('Deve aceitar mensagens com exatamente 500 caracteres', async () => {
    const maxLengthMessage = 'a'.repeat(500);
    
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        Body: maxLengthMessage
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(response.text).not.toContain('muito longa');
  });

  test('Deve retornar TwiML válido mesmo com mensagens vazias', async () => {
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        Body: ''
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
  });

  test('Deve retornar TwiML válido mesmo sem o campo Body', async () => {
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999'
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
  });

  test('Deve contar caracteres após trim (ignorando espaços no início e fim)', async () => {
    // Mensagem com espaços que após trim fica com 501 caracteres
    const messageWithSpaces = '   ' + 'a'.repeat(501) + '   ';
    
    const response = await request(app)
      .post('/whatsapp')
      .type('form')
      .send({
        From: 'whatsapp:+5511999999999',
        Body: messageWithSpaces
      });
    
    expect(response.status).toBe(200);
    expect(response.text).toContain('muito longa');
    expect(response.text).toContain('501 caracteres');
  });

  test('Deve sempre retornar status 200 e TwiML válido (nunca cair no limbo)', async () => {
    // Testa com vários cenários de edge case
    const testCases = [
      { Body: 'a'.repeat(1000), From: 'whatsapp:+5511999999999' },  // Mensagem muito longa
      { Body: '', From: 'whatsapp:+5511999999999' },                 // Mensagem vazia
    ];

    for (const testCase of testCases) {
      const response = await request(app)
        .post('/whatsapp')
        .type('form')
        .send(testCase);
      
      expect(response.status).toBe(200);
      expect(response.text).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(response.headers['content-type']).toContain('text/xml');
    }
  });
});
