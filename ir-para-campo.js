// Botao do painel: abre a busca de campos na aba ativa.
(() => {
  'use strict';
  const botao = document.querySelector('#btnIrParaCampo');
  const status = document.querySelector('#campo-status');

  botao.addEventListener('click', async () => {
    botao.disabled = true;
    status.textContent = '';
    try {
      const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!aba?.id) throw new Error('Aba indisponível');
      const mensagem = { tipo: 'luna-ir-para-campo' };
      try {
        await chrome.tabs.sendMessage(aba.id, mensagem);
      } catch {
        // Outro ambiente do Protheus, ou aba aberta antes da extensao: carrega agora.
        await chrome.scripting.executeScript({ target: { tabId: aba.id }, files: ['navegar.js'] });
        await chrome.tabs.sendMessage(aba.id, mensagem);
      }
      window.close();
    } catch {
      status.textContent = 'Não foi possível abrir a busca. Use na aba do Protheus.';
    } finally {
      botao.disabled = false;
    }
  });
})();
