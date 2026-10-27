(() => {
  'use strict';

  const sourceName = 'M->X3_TITULO';
  const targetNames = [
    'M->X3_DESCRIC', 'M->X3_DESCSPA', 'M->X3_DESCENG', 'M->X3_HELP',
    'M->X3_TITSPA', 'M->X3_TITENG'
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

  function sourceHost(event) {
    return event.composedPath().find(element =>
      element.localName === 'wa-text-input' && element.getAttribute('name') === sourceName);
  }

  function fieldsFor(host) {
    if (!host || !visible(host)) return null;
    const page = host.closest('wa-tab-page');
    const dialog = host.closest('wa-dialog');
    const caption = (page?.getAttribute('caption') || '').replace(/<[^>]*>/g, '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if (caption !== 'informacoes' || !dialog ||
        !/\bcampo\b/i.test(dialog.getAttribute('title') || '')) return null;
    const source = host.shadowRoot?.querySelector('input');
    if (!source || source.disabled || source.readOnly) return null;
    const targets = targetNames.map(name => page.querySelector(`[name="${name}"]`));
    if (targets.some(target => !visible(target))) return null;
    const inputs = targets.map(target => target.shadowRoot?.querySelector('input, textarea'));
    if (inputs.some(input => !input || input.disabled || input.readOnly)) return null;
    return { host, source, targets, inputs };
  }

  function writeField(host, input, value) {
    const limit = Number(host.getAttribute('maxlength'));
    const isTitle = ['M->X3_TITULO', 'M->X3_TITSPA', 'M->X3_TITENG'].includes(host.getAttribute('name'));
    const maxLength = isTitle ? Math.min(limit > 0 ? limit : 11, 11) : limit;
    const next = maxLength > 0 ? value.slice(0, maxLength) : value;
    if (input.value.trimEnd() === next) return;
    const prototype = input.localName === 'textarea'
      ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, next);
    input.dispatchEvent(new InputEvent('input', {
      bubbles: true, composed: true, inputType: 'insertReplacementText', data: null
    }));
  }

  function fillFields(fields, fullText, includeSource = false) {
    copying = true;
    try {
      fields.targets.forEach((target, index) => writeField(target, fields.inputs[index], fullText));
      if (includeSource) writeField(fields.host, fields.source, fullText);
      lastCopied.set(fields.host, fields.source.value.trimEnd());
    } finally {
      copying = false;
    }
  }

  function copyInformation(event) {
    if (!enabled || copying) return;
    const fields = fieldsFor(sourceHost(event));
    if (!fields) return;
    const value = fields.source.value.trimEnd();
    if (lastCopied.get(fields.host) === value) return;
    fillFields(fields, value);
  }

  document.addEventListener('paste', event => {
    if (!enabled || copying || !event.cancelable || !event.clipboardData) return;
    const fields = fieldsFor(sourceHost(event));
    if (!fields) return;
    const text = event.clipboardData.getData('text/plain');
    if (!text) return;
    const input = fields.source;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    const fullText = (input.value.slice(0, start) + text + input.value.slice(end)).trimEnd();
    event.preventDefault();
    event.stopImmediatePropagation();
    if (pendingCopy !== null) {
      cancelAnimationFrame(pendingCopy);
      pendingCopy = null;
    }
    fillFields(fields, fullText, true);
    const caret = Math.min(start + text.length, input.value.length);
    input.setSelectionRange(caret, caret);
  }, true);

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
