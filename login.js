document.addEventListener('DOMContentLoaded', async () => {
  const usuarioInput = document.getElementById('usuario');
  const senhaInput = document.getElementById('senha');
  const statusDiv = document.getElementById('login-status');

  // Carrega as credenciais salvas
  try {
    const data = await chrome.storage.local.get(['usuario', 'senha']);
    if (data.usuario) usuarioInput.value = data.usuario;
    if (data.senha) senhaInput.value = data.senha;
  } catch {
    statusDiv.textContent = 'Não foi possível carregar os dados salvos. Preencha os campos.';
  }

  // Botão Salvar
  document.getElementById('btnSalvar').addEventListener('click', async () => {
    try {
      await chrome.storage.local.set({
        usuario: usuarioInput.value,
        senha: senhaInput.value
      });
      statusDiv.textContent = 'Salvo com sucesso!';
    } catch {
      statusDiv.textContent = 'Não foi possível salvar os dados.';
    }
  });

  // Botão Logar
  document.getElementById('btnLogar').addEventListener('click', async () => {
    const usuario = usuarioInput.value;
    const senha = senhaInput.value;

    if (!usuario.trim() || !senha) {
      statusDiv.textContent = 'Informe usuário e senha.';
      return;
    }

    const botao = document.getElementById('btnLogar');
    botao.disabled = true;
    statusDiv.textContent = 'Aguardando o formulário...';
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error('Aba indisponível');

      const execucoes = await chrome.scripting.executeScript({
        // O WebApp hospeda o login em um iframe dentro do wa-webview.
        target: { tabId: tab.id, allFrames: true },
        world: 'MAIN',
        func: injetarLogin,
        args: [usuario, senha]
      });
      const execucao = execucoes.find(item => item.result?.ok) ||
        execucoes.find(item => item.result?.encontrouFormulario) ||
        execucoes.find(item => item.result?.mensagem);
      statusDiv.textContent = execucao?.result?.mensagem || 'Não foi possível confirmar o clique.';
    } catch {
      statusDiv.textContent = 'Não foi possível executar. Abra a página de login e tente novamente.';
    } finally {
      botao.disabled = false;
    }
  });
});

async function injetarLogin(usuario, senha) {
  function obterCampo(...seletores) {
    for (const seletor of seletores) {
      const controle = document.querySelector(seletor);
      if (!controle) continue;

      // Os wa-text-input do TOTVS WebApp guardam o input nativo no shadow DOM.
      const inputNativo = controle.shadowRoot?.querySelector('input, textarea');
      if (inputNativo || controle.tagName === 'INPUT' || controle.tagName === 'TEXTAREA') {
        return inputNativo || controle;
      }
    }
    return null;
  }

  function obterBotao(...seletores) {
    for (const seletor of seletores) {
      const controle = document.querySelector(seletor);
      if (!controle) continue;
      return controle.shadowRoot?.querySelector('button') || controle;
    }
    return null;
  }

  function setNativeValue(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, value);
    // `composed` é essencial quando o input está dentro de um shadow DOM:
    // assim o wa-text-input recebe a alteração e não restaura seu valor anterior.
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  // Aguarda a renderização do Angular sem preencher apenas metade do formulário.
  const seletoresUsuario = ['input[name="login"]', 'input[name="username"]', 'wa-text-input[name="cUser"]'];
  const seletoresSenha = ['input[name="password"]', 'wa-text-input[name="cPsw"]'];
  let loginInput;
  let passwordInput;
  let formularioTotvsWebApp = false;
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    loginInput = obterCampo(...seletoresUsuario);
    passwordInput = obterCampo(...seletoresSenha);
    formularioTotvsWebApp = Boolean(document.querySelector('wa-text-input[name="cUser"]') &&
      document.querySelector('wa-text-input[name="cPsw"]'));
    if (loginInput && passwordInput) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!loginInput || !passwordInput) {
    return { ok: false, encontrouFormulario: false, mensagem: 'Campos de login não encontrados nesta página ou nos frames acessíveis.' };
  }

  if (formularioTotvsWebApp) {
    // Cada evento pode fazer o WebApp recriar os controles. Reencontra os
    // inputs a cada ciclo e só continua quando os dois valores persistirem.
    let valoresEstaveis = false;
    for (let tentativa = 0; tentativa < 15; tentativa++) {
      loginInput = obterCampo(...seletoresUsuario);
      passwordInput = obterCampo(...seletoresSenha);
      if (!loginInput || !passwordInput) continue;

      if (loginInput.value !== usuario) setNativeValue(loginInput, usuario);
      await new Promise(resolve => setTimeout(resolve, 100));

      passwordInput = obterCampo(...seletoresSenha);
      if (!passwordInput) continue;
      if (passwordInput.value !== senha) setNativeValue(passwordInput, senha);
      await new Promise(resolve => setTimeout(resolve, 150));

      loginInput = obterCampo(...seletoresUsuario);
      passwordInput = obterCampo(...seletoresSenha);
      if (loginInput?.value === usuario && passwordInput?.value === senha) {
        valoresEstaveis = true;
        break;
      }
    }
    if (!valoresEstaveis) {
      return { ok: false, encontrouFormulario: true, mensagem: 'O WebApp restaurou um dos campos antes da confirmação. Tente novamente após o diálogo terminar de carregar.' };
    }
  } else {
    setNativeValue(loginInput, usuario);
    setNativeValue(passwordInput, senha);
  }

  // Consulta novamente o botão, pois o Angular pode recriá-lo durante a validação.
  let btnEntrar;
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    await new Promise(resolve => setTimeout(resolve, 100));
    btnEntrar = formularioTotvsWebApp
      ? obterBotao('wa-button[title="Ok"]', 'wa-button[caption="Ok"]')
      : document.querySelector('po-button.po-page-login-button button') ||
        [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Entrar');
    if (btnEntrar && !btnEntrar.disabled && btnEntrar.getAttribute('aria-disabled') !== 'true') {
      btnEntrar.click();
      const nomeBotao = formularioTotvsWebApp ? 'Ok' : 'Entrar';
      return { ok: true, encontrouFormulario: true, mensagem: `Clique em ${nomeBotao} enviado. Confira o resultado na página.` };
    }
  }
  const nomeBotao = formularioTotvsWebApp ? 'Ok' : 'Entrar';
  return { ok: false, encontrouFormulario: true, mensagem: btnEntrar ? `O botão ${nomeBotao} continua desabilitado.` : `Botão ${nomeBotao} não encontrado.` };
}
