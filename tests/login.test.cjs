const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(`${__dirname}/../login.js`, 'utf8');

function ambiente({ camposEm = 0, habilitadoEm = 4, semBotao = false } = {}) {
  let ciclos = 0;
  let cliques = 0;
  class Input {
    tagName = 'INPUT';
    events = [];
    set value(value) { this.saved = value; }
    get value() { return this.saved; }
    dispatchEvent(event) { this.events.push(event.type); }
  }
  const login = new Input();
  const password = new Input();
  const button = {
    textContent: 'Entrar',
    get disabled() { return ciclos < habilitadoEm; },
    getAttribute() { return null; },
    click() { cliques++; }
  };
  const document = {
    addEventListener() {},
    querySelector(selector) {
      if (selector.includes('po-button')) return semBotao ? null : button;
      if (selector.includes('cUser') || selector.includes('cPsw')) return null;
      if (ciclos < camposEm) return null;
      return selector.includes('"login"') ? login : password;
    },
    querySelectorAll() { return semBotao ? [] : [button]; }
  };
  const context = vm.createContext({ document, HTMLInputElement: Input,
    Event: class { constructor(type) { this.type = type; } },
    setTimeout(callback) { ciclos++; callback(); }
  });
  vm.runInContext(source, context);
  return { executar: () => context.injetarLogin('usuario-teste', 'senha-ficticia'),
    login, password, cliques: () => cliques };
}

function ambienteTotvsWebApp() {
  let cliques = 0;
  class Input {
    tagName = 'INPUT';
    events = [];
    set value(value) { this.saved = value; }
    get value() { return this.saved; }
    dispatchEvent(event) { this.events.push(event.type); }
  }
  const usuario = new Input();
  const senha = new Input();
  const ok = {
    textContent: 'Ok',
    disabled: false,
    getAttribute() { return null; },
    click() { cliques++; }
  };
  const campoUsuario = { tagName: 'WA-TEXT-INPUT', shadowRoot: { querySelector() { return usuario; } } };
  const campoSenha = { tagName: 'WA-TEXT-INPUT', shadowRoot: { querySelector() { return senha; } } };
  const botaoOk = { tagName: 'WA-BUTTON', shadowRoot: { querySelector() { return ok; } } };
  const document = {
    addEventListener() {},
    querySelector(selector) {
      if (selector.includes('cUser')) return campoUsuario;
      if (selector.includes('cPsw')) return campoSenha;
      if (selector.includes('title="Ok"') || selector.includes('caption="Ok"')) return botaoOk;
      return null;
    },
    querySelectorAll() { return []; }
  };
  const context = vm.createContext({ document, HTMLInputElement: Input,
    Event: class { constructor(type) { this.type = type; } },
    setTimeout(callback) { callback(); }
  });
  vm.runInContext(source, context);
  return { executar: () => context.injetarLogin('usuario-teste', 'senha-ficticia'), usuario, senha, cliques: () => cliques };
}

function ambienteTotvsWebAppQueRecriaCampos() {
  let cliques = 0;
  let recriou = false;
  class Input {
    tagName = 'INPUT';
    events = [];
    set value(value) { this.saved = value; }
    get value() { return this.saved; }
    dispatchEvent(event) { this.events.push(event.type); }
  }
  let usuario = new Input();
  let senha = new Input();
  const ok = { disabled: false, getAttribute() { return null; }, click() { cliques++; } };
  const document = {
    addEventListener() {},
    querySelector(selector) {
      if (selector.includes('cUser')) return { tagName: 'WA-TEXT-INPUT', shadowRoot: { querySelector() { return usuario; } } };
      if (selector.includes('cPsw')) return { tagName: 'WA-TEXT-INPUT', shadowRoot: { querySelector() { return senha; } } };
      if (selector.includes('title="Ok"')) return { tagName: 'WA-BUTTON', shadowRoot: { querySelector() { return ok; } } };
      return null;
    },
    querySelectorAll() { return []; }
  };
  const context = vm.createContext({ document, HTMLInputElement: Input,
    Event: class { constructor(type) { this.type = type; } },
    setTimeout(callback) {
      if (!recriou) {
        recriou = true;
        usuario = new Input();
        senha = new Input();
      }
      callback();
    }
  });
  vm.runInContext(source, context);
  return { executar: () => context.injetarLogin('usuario-teste', 'senha-ficticia'), usuario: () => usuario, senha: () => senha, cliques: () => cliques };
}

test('aguarda habilitação além de 200 ms e clica uma única vez', async () => {
  const env = ambiente();
  const promise = env.executar();
  assert.equal(typeof promise.then, 'function');
  assert.equal((await promise).ok, true);
  assert.equal(env.cliques(), 1);
  assert.equal(env.login.value, 'usuario-teste');
  assert.equal(env.password.value, 'senha-ficticia');
  assert.deepEqual(env.login.events, ['input', 'change']);
  assert.deepEqual(env.password.events, ['input', 'change']);
});

test('aguarda campos renderizados posteriormente', async () => {
  const env = ambiente({ camposEm: 3 });
  assert.equal((await env.executar()).ok, true);
});

test('informa ausência dos campos sem clicar', async () => {
  const env = ambiente({ camposEm: Infinity });
  assert.match((await env.executar()).mensagem, /Campos de login/);
  assert.equal(env.cliques(), 0);
});

test('não clica em botão desabilitado', async () => {
  const env = ambiente({ habilitadoEm: Infinity });
  assert.match((await env.executar()).mensagem, /desabilitado/);
  assert.equal(env.cliques(), 0);
});

test('informa ausência do botão', async () => {
  const env = ambiente({ semBotao: true });
  assert.match((await env.executar()).mensagem, /Botão Entrar não encontrado/);
  assert.equal(env.cliques(), 0);
});

test('preenche os campos no shadow DOM do popup TOTVS WebApp e confirma em Ok', async () => {
  const env = ambienteTotvsWebApp();
  const resultado = await env.executar();
  assert.equal(resultado.ok, true);
  assert.match(resultado.mensagem, /Ok/);
  assert.equal(env.usuario.value, 'usuario-teste');
  assert.equal(env.senha.value, 'senha-ficticia');
  assert.deepEqual(env.usuario.events, ['input', 'change']);
  assert.deepEqual(env.senha.events, ['input', 'change']);
  assert.equal(env.cliques(), 1);
});

test('relocaliza e preenche os campos se o popup TOTVS recriá-los', async () => {
  const env = ambienteTotvsWebAppQueRecriaCampos();
  assert.equal((await env.executar()).ok, true);
  assert.equal(env.usuario().value, 'usuario-teste');
  assert.equal(env.senha().value, 'senha-ficticia');
  assert.equal(env.cliques(), 1);
});

async function executarPopup(resultados) {
  let iniciar;
  let injecao;
  const elementos = Object.fromEntries(['usuario', 'senha', 'login-status', 'btnSalvar', 'btnLogar'].map(id => [id, {
    value: id === 'usuario' ? 'usuario-teste' : 'senha-ficticia',
    addEventListener(event, handler) { this.handler = handler; }
  }]));
  const context = vm.createContext({
    document: {
      addEventListener(event, handler) { iniciar = handler; },
      getElementById(id) { return elementos[id]; }
    },
    chrome: {
      storage: { local: { async get() { return {}; } } },
      tabs: { async query() { return [{ id: 7 }]; } },
      scripting: { async executeScript(options) { injecao = options; return resultados; } }
    }
  });
  vm.runInContext(source, context);
  await iniciar();
  await elementos.btnLogar.handler();
  return { injecao, mensagem: elementos['login-status'].textContent };
}

test('executa nos frames e exibe sucesso do iframe, não a ausência no principal', async () => {
  const resultado = await executarPopup([
    { frameId: 0, result: { ok: false, encontrouFormulario: false, mensagem: 'Campos ausentes' } },
    { frameId: 12, result: { ok: true, encontrouFormulario: true, mensagem: 'Clique enviado' } }
  ]);
  assert.equal(resultado.injecao.target.allFrames, true);
  assert.equal(resultado.injecao.world, 'MAIN');
  assert.equal(resultado.mensagem, 'Clique enviado');
});

test('prioriza erro do formulário encontrado no iframe', async () => {
  const resultado = await executarPopup([
    { frameId: 0, result: { ok: false, encontrouFormulario: false, mensagem: 'Campos ausentes' } },
    { frameId: 12, result: { ok: false, encontrouFormulario: true, mensagem: 'Botão desabilitado' } }
  ]);
  assert.equal(resultado.mensagem, 'Botão desabilitado');
});
