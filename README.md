# protheus-luna

Extensão para Chrome/Edge que replica textos na aba **Informações** do editor de campos do Configurador TOTVS.

- O gatilho e **Tít. Português**. Ao preencher e sair com Tab ou clique, copia o texto para **Tít. Espanhol**, **Tít. Inglês**, **Desc. Português**, **Desc. Espanhol**, **Desc. Inglês** e **Help**.
- Copia o mesmo texto, sem traducao, respeitando o limite de cada campo. Alterar ou apagar o titulo portugues atualiza todos esses destinos.
- Voce pode ajustar os destinos manualmente depois; eles nao disparam novas copias. Sair do titulo sem altera-lo preserva os ajustes manuais.
- Nao preenche nada ao abrir a janela nem clica em **Salvar**. Revise os valores e salve normalmente.

## Instalar

1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta: `/home/eliezer/Desktop/dev/dev/totvs/protheus/extensoes/protheus-luna`.
5. Reabra o WebApp depois de concluir ou cancelar a edição atual, para carregar a extensão.

A extensão está limitada ao WebApp de `dgbtecnologia219060.protheus.cloudtotvs.com.br`, incluindo sua porta 10753. Não usa servidor externo, armazenamento, credenciais ou permissões de navegação. Os eventos de edição seguem o tratamento normal do WebApp.

## Teste

Na raiz desta pasta, rode `python3 -m http.server 8765 --bind 127.0.0.1` e abra `http://127.0.0.1:8765/tests/configurador.html`.
O cenário local reproduz os componentes `wa-text-input` com Shadow DOM observados no WebApp. Ele carrega `content.js` diretamente e verifica replicação, limites, edição manual, limpeza e escopo do formulário. Não altera o dicionário TOTVS.

## Documentação

Consulte [docs/README.md](docs/README.md) para uso, instalação, implementação, testes e limites da validação atual.
