const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

function storage(initial = {}, fail = {}) {
  let values = {...initial};
  const listeners = [];
  return {
    onChanged: {addListener: fn => listeners.push(fn)},
    local: {
      get: async defaults => {
        if (fail.read) throw Error('read');
        return {...defaults, ...values};
      },
      set: async update => {
        if (fail.write) throw Error('write');
        const changes = {};
        for (const [key, value] of Object.entries(update)) {
          changes[key] = {oldValue: values[key], newValue: value};
        }
        values = {...values, ...update};
        listeners.forEach(fn => fn(changes, 'local'));
      }
    }
  };
}
function popup(store) {
  const events = {};
  const checkbox = {checked: true, disabled: true, addEventListener: (key, fn) => events[key] = fn};
  const status = {textContent: ''};
  vm.runInNewContext(source('popup.js'), {
    chrome: {storage: store}, document: {querySelector: selector => selector === '#auto-fill' ? checkbox : status}
  });
  return {checkbox, status, change: value => {checkbox.checked = value; return events.change();}};
}
function content(store) {
  const events = {};
  vm.runInNewContext(source('content.js'), {
    chrome: {storage: store}, console: {warn() {}},
    document: {addEventListener: (key, fn) => events[key] = fn}
  });
  return (eventName = 'change') => {
    let inspected = false;
    events[eventName]({cancelable: true, clipboardData: {getData: () => 'texto'}, composedPath() {inspected = true; return [];}});
    return inspected;
  };
}

test('sem preferência salva, popup apresenta Sim por padrão', async () => {
  const ui = popup(storage());
  await flush();
  assert.equal(ui.checkbox.checked, true);
  assert.equal(ui.checkbox.disabled, false);
  assert.match(ui.status.textContent, /^Sim/);
});
test('Não é persistido e lido ao reabrir o painel', async () => {
  const store = storage();
  const first = popup(store);
  await flush();
  await first.change(false);
  const reopened = popup(store);
  await flush();
  assert.equal(reopened.checkbox.checked, false);
  assert.match(reopened.status.textContent, /^Não/);
});
test('mudança no painel ativa/desativa scripts já carregados', async () => {
  const store = storage();
  const active = content(store);
  const ui = popup(store);
  assert.equal(active(), false, 'aguarda leitura inicial');
  await flush();
  assert.equal(active(), true);
  await ui.change(false);
  assert.equal(active(), false);
  assert.equal(active('paste'), false);
  await ui.change(true);
  assert.equal(active(), true);
  assert.equal(active('paste'), true);
});
test('página nova respeita Não previamente salvo', async () => {
  const active = content(storage({autoFillEnabled: false}));
  await flush();
  assert.equal(active(), false);
});
test('erro de gravação restaura checkbox e preserva estado anterior', async () => {
  const store = storage({}, {write: true});
  const ui = popup(store);
  await flush();
  await ui.change(false);
  assert.equal(ui.checkbox.checked, true);
  assert.equal(ui.checkbox.disabled, false);
  assert.match(ui.status.textContent, /Não foi possível salvar/);
  assert.equal((await store.local.get({autoFillEnabled: true})).autoFillEnabled, true);
});
test('erro na leitura não habilita automação e informa o erro no painel', async () => {
  const store = storage({}, {read: true});
  const ui = popup(store);
  const active = content(store);
  await flush();
  assert.equal(active(), false);
  assert.equal(ui.checkbox.disabled, true);
  assert.match(ui.status.textContent, /Não foi possível carregar/);
});
test('leitura inicial atrasada não sobrescreve atualização mais recente', async () => {
  const store = storage();
  let resolveInitial;
  store.local.get = () => new Promise(resolve => resolveInitial = resolve);
  const active = content(store);
  await store.local.set({autoFillEnabled: false});
  resolveInitial({autoFillEnabled: true});
  await flush();
  assert.equal(active(), false);
});
