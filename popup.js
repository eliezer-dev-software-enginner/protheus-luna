(() => {
  'use strict';
  const checkbox = document.querySelector('#auto-fill');
  const status = document.querySelector('#status');
  let savedValue = true;

  function showState() {
    status.textContent = savedValue ? 'Sim — preenchimento automático ativado.'
      : 'Não — preenchimento automático desativado.';
  }

  async function load() {
    try {
      const settings = await chrome.storage.local.get({ autoFillEnabled: true });
      savedValue = settings.autoFillEnabled !== false;
      checkbox.checked = savedValue;
      checkbox.disabled = false;
      showState();
    } catch {
      status.textContent = 'Não foi possível carregar a preferência. Reabra a extensão.';
    }
  }

  checkbox.addEventListener('change', async () => {
    const nextValue = checkbox.checked;
    checkbox.disabled = true;
    status.textContent = 'Salvando…';
    try {
      await chrome.storage.local.set({ autoFillEnabled: nextValue });
      savedValue = nextValue;
      showState();
    } catch {
      checkbox.checked = savedValue;
      status.textContent = 'Não foi possível salvar. A opção anterior foi mantida.';
    } finally {
      checkbox.disabled = false;
    }
  });

  load();
})();
