(() => {
  'use strict';

  const sourceName = 'M->X3_TITULO';
  const targetNames = [
    'M->X3_TITSPA', 'M->X3_TITENG',
    'M->X3_DESCRIC', 'M->X3_DESCSPA', 'M->X3_DESCENG', 'M->X3_HELP'
  ];
  const lastCopied = new WeakMap();
  let copying = false;
  let pendingCopy = null;
  let enabled = false;
  let settingsVersion = 0;
  const storage = globalThis.chrome?.storage;

  if (storage?.local) {
    storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.autoFillEnabled) {
        settingsVersion++;
        enabled = changes.autoFillEnabled.newValue !== false;
      }
    });
    const initialVersion = settingsVersion;
    storage.local.get({ autoFillEnabled: true }).then(settings => {
      if (settingsVersion === initialVersion) enabled = settings.autoFillEnabled !== false;
    }).catch(error => console.warn('protheus-luna: nao foi possivel ler a preferencia.', error));
  } else {
    enabled = true;
  }

  function visible(element) {
    return element && element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== 'hidden';
  }

  function copyInformation(event) {
    if (!enabled || copying) return;
    const host = event.composedPath().find(element =>
      element.localName === 'wa-text-input' && element.getAttribute('name') === sourceName);
    if (!host || !visible(host)) return;

    const page = host.closest('wa-tab-page');
    const dialog = host.closest('wa-dialog');
    const caption = (page?.getAttribute('caption') || '').replace(/<[^>]*>/g, '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if (caption !== 'informacoes' || !dialog ||
        !/\bcampo\b/i.test(dialog.getAttribute('title') || '')) return;

    const source = host.shadowRoot?.querySelector('input');
    if (!source || source.disabled || source.readOnly) return;
    const value = source.value.trimEnd();
    const targets = targetNames.map(name =>
      page.querySelector(`[name="${name}"]`));
    if (targets.some(target => !visible(target))) return;
    const inputs = targets.map(target => target.shadowRoot?.querySelector('input, textarea'));
    if (inputs.some(input => !input || input.disabled || input.readOnly)) return;
    if (lastCopied.get(host) === value) return;

    copying = true;
    try {
      for (let index = 0; index < inputs.length; index++) {
        const input = inputs[index];
        const limit = Number(targets[index].getAttribute('maxlength'));
        const titleLimit = index < 2 ? Math.min(limit > 0 ? limit : 11, 11) : limit;
        const next = titleLimit > 0 ? value.slice(0, titleLimit) : value;
        if (input.value.trimEnd() === next) continue;
        const prototype = input.localName === 'textarea'
          ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set;
        setter.call(input, next);
        input.dispatchEvent(new InputEvent('input', {
          bubbles: true, composed: true, inputType: 'insertReplacementText', data: null
        }));
      }
      lastCopied.set(host, value);
    } finally {
      copying = false;
    }
  }

  document.addEventListener('focusin', event => {
    const host = event.composedPath().find(element =>
      element.localName === 'wa-text-input' && element.getAttribute('name') === sourceName);
    const input = host?.shadowRoot?.querySelector('input');
    if (input) lastCopied.set(host, input.value.trimEnd());
  }, true);
  function scheduleCopy(event) {
    if (!enabled || copying) return;
    const host = event.composedPath().find(element =>
      element.localName === 'wa-text-input' && element.getAttribute('name') === sourceName);
    if (!host) return;
    if (pendingCopy !== null) cancelAnimationFrame(pendingCopy);
    pendingCopy = requestAnimationFrame(() => {
      pendingCopy = null;
      if (host.isConnected) copyInformation({ composedPath: () => [host] });
    });
  }

  document.addEventListener('change', scheduleCopy, true);
  document.addEventListener('focusout', scheduleCopy, true);
})();
