// Ir para um campo: busca os campos da janela aberta do Protheus, inclusive os de
// abas fechadas e as colunas das grades, e rola ate o escolhido. So le titulos e
// nomes; nunca le, altera nem salva valores.
(() => {
  'use strict';
  if (globalThis.__lunaNavegar) return;

  const CAMPOS = 'wa-text-input, wa-combobox, wa-multi-get, wa-checkbox, wa-radio';
  const GRADES = 'wa-tgetdados, wa-tcbrowse, wa-tgrid, wa-msbrowse';
  const MAX_RESULTADOS = 60;
  const LIGACOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para']);

  // ---- Texto e busca ----

  function limpar(texto) {
    return String(texto || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function palavras(texto) {
    return limpar(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .split(/[^a-z0-9]+/).filter(Boolean);
  }

  // O Protheus abrevia os titulos: "pagto" vale para "pagamento", "vlr" para "valor".
  function abrevia(curta, longa) {
    if (curta.length < 3 || curta.length >= longa.length || curta[0] !== longa[0]) return false;
    let posicao = 0;
    for (const letra of longa) if (letra === curta[posicao]) posicao++;
    return posicao === curta.length;
  }

  function pontosDaPalavra(termo, alvo) {
    if (alvo === termo) return 10;
    if (alvo.startsWith(termo)) return 7;
    if (termo.length > 1 && alvo.includes(termo)) return 3;
    return abrevia(alvo, termo) ? 5 : 0;
  }

  // Todos os termos precisam aparecer no titulo, no nome tecnico ou na aba.
  function pontuar(item, consulta) {
    const digitados = palavras(consulta);
    if (!digitados.length) return 1;
    // "condicao de pagamento" acha "Cond. Pagto": os titulos omitem as ligacoes.
    const relevantes = digitados.filter(termo => !LIGACOES.has(termo));
    const termos = relevantes.length ? relevantes : digitados;
    const titulo = palavras(item.titulo);
    const outros = [...palavras(item.nome), ...palavras(item.local)];
    let total = 0;
    for (const termo of termos) {
      const noTitulo = Math.max(0, ...titulo.map(alvo => pontosDaPalavra(termo, alvo)));
      const fora = Math.max(0, ...outros.map(alvo => pontosDaPalavra(termo, alvo))) / 2;
      const melhor = Math.max(noTitulo, fora);
      if (!melhor) return 0;
      total += melhor;
    }
    if (titulo.join(' ') === termos.join(' ')) total += 20;
    return total - Math.max(0, titulo.length - termos.length) * 0.5;
  }

  function buscar(itens, consulta) {
    return itens.map((item, ordem) => ({ item, ordem, pontos: pontuar(item, consulta) }))
      .filter(resultado => resultado.pontos > 0)
      .sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem)
      .map(resultado => resultado.item);
  }

  // ---- Leitura da tela ----

  function visivel(elemento) {
    return elemento.getClientRects().length > 0 && getComputedStyle(elemento).visibility !== 'hidden';
  }

  // Janelas abertas, da que esta na frente para a que esta atras.
  function janelas() {
    const nivel = janela => Number(getComputedStyle(janela).zIndex) || 0;
    return [...document.querySelectorAll('wa-dialog')]
      .map((janela, ordem) => ({ janela, ordem }))
      .filter(({ janela }) => janela.hasAttribute('opened') && visivel(janela))
      .sort((a, b) => nivel(b.janela) - nivel(a.janela) || b.ordem - a.ordem)
      .map(({ janela }) => janela);
  }

  // Abas que envolvem o elemento dentro da janela, de fora para dentro.
  function abasDe(elemento, janela) {
    const abas = [];
    for (let aba = elemento.closest('wa-tab-page'); aba && aba !== janela && janela.contains(aba);
      aba = aba.parentElement?.closest('wa-tab-page')) abas.unshift(aba);
    return abas;
  }

  function oculto(elemento, janela) {
    const marcado = elemento.closest('[hidden]');
    return Boolean(marcado && janela.contains(marcado));
  }

  // O rotulo e um componente separado: vale o mais proximo a esquerda, na mesma
  // linha, ou logo acima do campo, sempre no mesmo painel.
  function rotuloDe(campo, rotulos) {
    const caixa = campo.getBoundingClientRect();
    let melhor = null;
    for (const rotulo of rotulos) {
      if (rotulo.pai !== campo.parentElement) continue;
      const dx = caixa.left - rotulo.caixa.left;
      const dy = caixa.top - rotulo.caixa.top;
      const naLinha = Math.abs(dy) <= 10 && dx > 0;
      const acima = dy > 10 && dy <= 32 && Math.abs(dx) <= 12;
      if (!naLinha && !acima) continue;
      const distancia = naLinha ? dx : 1000 + dy;
      if (!melhor || distancia < melhor.distancia) melhor = { distancia, texto: rotulo.texto };
    }
    return melhor?.texto || '';
  }

  function listarCampos(janela) {
    const itens = [];
    const rotulos = [...janela.querySelectorAll('wa-text-view')].map(elemento => ({
      pai: elemento.parentElement, caixa: elemento.getBoundingClientRect(),
      texto: limpar(elemento.getAttribute('caption'))
    })).filter(rotulo => rotulo.texto);

    for (const elemento of janela.querySelectorAll(`${CAMPOS}, ${GRADES}`)) {
      if (oculto(elemento, janela)) continue;
      const abas = abasDe(elemento, janela);
      const local = abas.map(aba => limpar(aba.getAttribute('caption'))).filter(Boolean).join(' › ');
      if (elemento.matches(GRADES)) {
        elemento.shadowRoot?.querySelectorAll('thead th').forEach((coluna, indice) => {
          const titulo = limpar(coluna.textContent);
          if (titulo) itens.push({ tipo: 'coluna', titulo, nome: '', local, elemento, indice, abas });
        });
        continue;
      }
      const nome = limpar(elemento.getAttribute('name')).replace(/^M->/i, '');
      const titulo = limpar(elemento.getAttribute('caption')) || rotuloDe(elemento, rotulos);
      // Sem titulo e desabilitado e controle interno da rotina, nao um campo.
      if (!titulo && (!nome || elemento.hasAttribute('disabled'))) continue;
      itens.push({ tipo: 'campo', titulo: titulo || nome, nome, local, elemento, abas });
    }
    return itens;
  }

  function listar() {
    for (const janela of janelas()) {
      const itens = listarCampos(janela);
      if (itens.length) return itens;
    }
    return [];
  }

  // ---- Navegacao ----

  const pausa = ms => new Promise(resolve => setTimeout(resolve, ms));

  // Pai na arvore exibida, atravessando slots e Shadow DOM.
  function paiExibido(elemento) {
    return elemento.assignedSlot || elemento.parentElement || elemento.getRootNode().host || null;
  }

  // scrollIntoView nao serve: ele tambem desloca areas overflow:hidden do WebApp, que
  // o usuario nao consegue rolar de volta. Aqui so rola o que tem barra de rolagem.
  function trazerParaTela(elemento) {
    for (let area = paiExibido(elemento); area; area = paiExibido(area)) {
      const estilo = getComputedStyle(area);
      const rola = valor => valor === 'auto' || valor === 'scroll';
      const caixa = elemento.getBoundingClientRect();
      const moldura = area.getBoundingClientRect();
      if (rola(estilo.overflowY) && area.scrollHeight > area.clientHeight &&
          (caixa.top < moldura.top || caixa.bottom > moldura.top + area.clientHeight)) {
        area.scrollTop += caixa.top - moldura.top - Math.max(0, (area.clientHeight - caixa.height) / 2);
      }
      if (rola(estilo.overflowX) && area.scrollWidth > area.clientWidth &&
          (caixa.left < moldura.left || caixa.right > moldura.left + area.clientWidth)) {
        area.scrollLeft += caixa.left - moldura.left - Math.max(0, (area.clientWidth - caixa.width) / 2);
      }
    }
  }

  // Mostra a aba na barra pelas proprias setas do WebApp.
  async function mostrarBotaoDaAba(botao) {
    const barra = botao.assignedSlot?.getRootNode().host || botao.closest('wa-tab-bar');
    const raiz = barra?.localName === 'wa-tab-bar' ? barra.shadowRoot
      : barra?.shadowRoot?.querySelector('wa-tab-bar')?.shadowRoot;
    if (!raiz) return;
    const moldura = raiz.host.getBoundingClientRect();
    for (let passo = 0; passo < 40; passo++) {
      const caixa = botao.getBoundingClientRect();
      const direita = caixa.right > moldura.right;
      if (!direita && caixa.left >= moldura.left) return;
      const seta = raiz.querySelector(direita ? '.navigation-right' : '.navigation-left');
      if (!seta || seta.hasAttribute('disabled')) return;
      seta.click();
      await pausa(60);
      if (botao.getBoundingClientRect().left === caixa.left) return;
    }
  }

  // A troca de aba passa pelo servidor do Protheus e pode levar alguns segundos.
  async function abrirAba(aba, continua) {
    if (aba.hasAttribute('active')) return true;
    const botao = document.getElementById(`BUTTON-${aba.id}`);
    if (!botao) return false;
    botao.click();
    for (let tentativa = 0; tentativa < 200 && continua(); tentativa++) {
      if (aba.hasAttribute('active')) {
        await mostrarBotaoDaAba(botao);
        return true;
      }
      await pausa(50);
    }
    return false;
  }

  // Refeita a cada uso: a grade pode redesenhar o cabecalho.
  function alvoDe(item) {
    return item.tipo === 'coluna'
      ? item.elemento.shadowRoot?.querySelectorAll('thead th')[item.indice] || null
      : item.elemento;
  }

  function rolarAte(item) {
    const alvo = alvoDe(item);
    if (!alvo) return false;
    if (item.tipo === 'coluna') {
      trazerParaTela(item.elemento);
      const area = alvo.closest('.horizontal-scroll') || alvo.closest('table')?.parentElement;
      if (area) {
        const caixa = alvo.getBoundingClientRect();
        const moldura = area.getBoundingClientRect();
        area.scrollLeft += caixa.left - moldura.left - Math.max(0, (area.clientWidth - caixa.width) / 2);
      }
    } else {
      trazerParaTela(alvo);
    }
    return true;
  }

  let pedido = 0;
  async function irPara(item) {
    const atual = ++pedido;
    const continua = () => atual === pedido;
    if (!item.elemento.isConnected) return { ok: false, mensagem: 'A tela mudou. Abra a busca de novo.' };
    for (const aba of item.abas) {
      const abriu = await abrirAba(aba, continua);
      // Um pedido mais novo substitui este.
      if (!continua()) return { ok: true };
      if (!abriu) {
        return { ok: false, mensagem: `Não foi possível abrir a aba ${limpar(aba.getAttribute('caption'))}.` };
      }
    }
    if (!rolarAte(item)) return { ok: false, mensagem: 'A tela mudou. Abra a busca de novo.' };
    destacar(item);
    return { ok: true };
  }

  // ---- Interface ----

  const ESTILO = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    .caixa { position: fixed; top: 12vh; left: 50%; transform: translateX(-50%); width: min(560px, 92vw);
      background: #fff; color: #202538; border: 1px solid #d3cfe0; border-radius: 12px;
      box-shadow: 0 18px 50px #0005; overflow: hidden; }
    input { width: 100%; height: 50px; padding: 0 18px; border: 0; border-bottom: 1px solid #e1dfec;
      font-size: 16px; color: inherit; background: #fff; outline: none; }
    ul { list-style: none; margin: 0; padding: 6px; max-height: 46vh; overflow-y: auto; }
    li { display: flex; align-items: baseline; gap: 10px; padding: 8px 12px; border-radius: 7px; font-size: 14px; cursor: pointer; }
    li[aria-selected="true"] { background: #efebfb; box-shadow: inset 3px 0 #6550b5; }
    li b { font-weight: 600; }
    li code { font: 12px ui-monospace, monospace; color: #606579; }
    li span { margin-left: auto; font-size: 12px; color: #606579; text-align: right; }
    p { margin: 0; padding: 9px 18px; border-top: 1px solid #e1dfec; font-size: 12px; color: #606579; }
    .marca { position: fixed; border: 3px solid #6550b5; border-radius: 6px; background: #6550b522;
      box-shadow: 0 0 0 4px #6550b533; pointer-events: none; }`;

  function camada() {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;inset:0;width:0;height:0;margin:0;padding:0;border:0;overflow:visible;z-index:2147483647';
    const raiz = host.attachShadow({ mode: 'open' });
    const estilo = document.createElement('style');
    estilo.textContent = ESTILO;
    raiz.append(estilo);
    document.documentElement.append(host);
    return { host, raiz };
  }

  let marcaAtual = null;
  function destacar(item) {
    marcaAtual?.remove();
    const { host, raiz } = camada();
    host.dataset.luna = 'marca';
    marcaAtual = host;
    const marca = document.createElement('div');
    marca.className = 'marca';
    raiz.append(marca);
    const fim = Date.now() + 3000;
    // Acompanha o campo, pois a tela pode se ajustar depois da troca de aba.
    (function seguir() {
      const alvo = alvoDe(item);
      if (!host.isConnected || !alvo || Date.now() > fim) return host.remove();
      const caixa = alvo.getBoundingClientRect();
      const moldura = item.elemento.getBoundingClientRect();
      const coluna = item.tipo === 'coluna';
      const esquerda = coluna ? Math.max(caixa.left, moldura.left) : caixa.left;
      const direita = coluna ? Math.min(caixa.right, moldura.right) : caixa.right;
      const topo = caixa.top;
      const base = coluna ? moldura.bottom : caixa.bottom;
      marca.style.cssText = `left:${esquerda - 2}px;top:${topo - 2}px;` +
        `width:${Math.max(0, direita - esquerda + 4)}px;height:${Math.max(0, base - topo + 4)}px`;
      marca.hidden = direita <= esquerda;
      requestAnimationFrame(seguir);
    })();
  }

  let aberta = null;

  function focoAtual() {
    let elemento = document.activeElement;
    while (elemento?.shadowRoot?.activeElement) elemento = elemento.shadowRoot.activeElement;
    return elemento && elemento !== document.body ? elemento : null;
  }

  // Abrir e fechar a busca nao pode parecer, para o Protheus, que o usuario saiu do
  // campo: isso dispararia a validacao dele. Os eventos de foco dessa troca ficam aqui.
  function semAvisarFoco(acao) {
    const tipos = ['blur', 'focusout', 'focus', 'focusin'];
    const segurar = evento => evento.stopImmediatePropagation();
    tipos.forEach(tipo => window.addEventListener(tipo, segurar, true));
    try { acao(); } finally { tipos.forEach(tipo => window.removeEventListener(tipo, segurar, true)); }
  }

  function fechar() {
    if (!aberta) return;
    const { host, anterior } = aberta;
    aberta = null;
    semAvisarFoco(() => {
      if (anterior?.isConnected) anterior.focus({ preventScroll: true });
      host.remove();
    });
  }

  function abrir() {
    if (aberta) return fechar();
    const itens = listar();
    const { host, raiz } = camada();
    host.dataset.luna = 'busca';
    const caixa = document.createElement('div');
    caixa.className = 'caixa';
    caixa.setAttribute('role', 'dialog');
    caixa.setAttribute('aria-label', 'Ir para um campo');
    const entrada = document.createElement('input');
    entrada.type = 'text';
    entrada.placeholder = 'Ir para o campo…';
    entrada.setAttribute('aria-label', 'Título ou nome do campo');
    entrada.setAttribute('role', 'combobox');
    entrada.setAttribute('aria-expanded', 'true');
    entrada.setAttribute('aria-controls', 'lista');
    entrada.autocomplete = 'off';
    const lista = document.createElement('ul');
    lista.id = 'lista';
    lista.setAttribute('role', 'listbox');
    const rodape = document.createElement('p');
    rodape.setAttribute('role', 'status');
    caixa.append(entrada, lista, rodape);
    raiz.append(caixa);

    let resultados = [];
    let escolhido = 0;
    function marcar() {
      [...lista.children].forEach((linha, indice) => {
        linha.setAttribute('aria-selected', String(indice === escolhido));
        if (indice === escolhido) {
          entrada.setAttribute('aria-activedescendant', linha.id);
          linha.scrollIntoView({ block: 'nearest' });
        }
      });
    }
    function atualizar() {
      const todos = buscar(itens, entrada.value);
      resultados = todos.slice(0, MAX_RESULTADOS);
      escolhido = 0;
      lista.replaceChildren(...resultados.map((item, indice) => {
        const linha = document.createElement('li');
        linha.id = `opcao-${indice}`;
        linha.setAttribute('role', 'option');
        const titulo = document.createElement('b');
        titulo.textContent = item.titulo;
        const nome = document.createElement('code');
        nome.textContent = item.nome;
        const local = document.createElement('span');
        local.textContent = [item.tipo === 'coluna' ? 'coluna da grade' : '', item.local].filter(Boolean).join(' · ');
        linha.append(titulo, nome, local);
        linha.addEventListener('mousedown', evento => evento.preventDefault());
        linha.addEventListener('click', () => { escolhido = indice; confirmar(); });
        return linha;
      }));
      rodape.textContent = !itens.length ? 'Nenhum campo encontrado na janela aberta do Protheus.'
        : !todos.length ? 'Nenhum campo com esse texto.'
          : `${todos.length} campo(s) · ↑↓ escolher · Enter ir · Esc fechar`;
      marcar();
    }
    async function confirmar() {
      const item = resultados[escolhido];
      if (!item) return;
      fechar();
      const resultado = await irPara(item);
      if (!resultado.ok) avisar(resultado.mensagem);
    }

    entrada.addEventListener('input', atualizar);
    entrada.addEventListener('keydown', evento => {
      const passo = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[evento.key];
      if (passo && resultados.length) {
        escolhido = Math.abs(passo) === 1
          ? (escolhido + passo + resultados.length) % resultados.length
          : Math.min(resultados.length - 1, Math.max(0, escolhido + passo));
        marcar();
      } else if (evento.key === 'Enter' && !evento.isComposing) confirmar();
      else if (evento.key === 'Escape') fechar();
      else if (evento.key !== 'Tab') return;
      evento.preventDefault();
    });
    // As teclas e os cliques da busca nao chegam aos atalhos do Protheus.
    for (const tipo of ['keydown', 'keypress', 'keyup', 'input', 'change', 'paste', 'mousedown', 'mouseup', 'click', 'wheel']) {
      host.addEventListener(tipo, evento => evento.stopPropagation());
    }
    aberta = { host, anterior: focoAtual() };
    atualizar();
    semAvisarFoco(() => entrada.focus());
  }

  function avisar(mensagem) {
    const { host, raiz } = camada();
    host.dataset.luna = 'aviso';
    const caixa = document.createElement('div');
    caixa.className = 'caixa';
    const texto = document.createElement('p');
    texto.setAttribute('role', 'alert');
    texto.textContent = mensagem;
    caixa.append(texto);
    raiz.append(caixa);
    setTimeout(() => host.remove(), 4000);
  }

  window.addEventListener('keydown', evento => {
    if (!evento.ctrlKey || !evento.shiftKey || evento.altKey || evento.code !== 'KeyF') return;
    evento.preventDefault();
    evento.stopImmediatePropagation();
    if (!evento.repeat) abrir();
  }, true);
  // Clicar fora fecha a busca antes de o clique chegar ao Protheus.
  window.addEventListener('mousedown', evento => {
    if (aberta && !evento.composedPath().includes(aberta.host)) fechar();
  }, true);

  globalThis.chrome?.runtime?.onMessage?.addListener(mensagem => {
    if (mensagem?.tipo === 'luna-ir-para-campo' && !aberta) abrir();
  });

  globalThis.__lunaNavegar = { abrir, listar, buscar, irPara };
})();
