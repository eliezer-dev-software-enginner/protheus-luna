# Ir para um campo — versão 1.3.0

`navegar.js` é um content script separado de `content.js`. `ir-para-campo.js` é o botão do painel: envia `luna-ir-para-campo` à aba e, se não houver resposta, injeta `navegar.js` com `activeTab`/`scripting`.

## O que foi observado no WebApp

Inspeção em 30/12/2026, Documento de Entrada - CLASSIFICAR, WebApp 10.2.5:

- Campos de abas fechadas já existem no DOM, com `visibility: hidden` e posição calculada.
- O rótulo é um `wa-text-view` separado (`caption`), sem vínculo com o campo. Vale o mais próximo à esquerda na mesma linha, ou logo acima, no mesmo painel.
- Muitos nomes internos se repetem ou não ajudam (`aGets[02]`); por isso o título é o critério principal.
- A grade (`wa-tgetdados`) tem todas as colunas no `thead` do Shadow DOM: 262 colunas, 29.838 px de largura. O nome do campo no dicionário (`D1_...`) não está disponível na página.
- O botão da aba é `BUTTON-<id da página>`. A troca passa pelo servidor; levou de 0,3 a 0,6 s, e a extensão espera até 10 s pelo atributo `active`.

## Decisões

- **Sem `scrollIntoView` no Protheus:** ele também rola áreas `overflow: hidden`. No teste real, o cabeçalho da rotina sumiu e a barra de abas saiu do lugar. `trazerParaTela` só rola o que tem barra de rolagem, e a barra de abas anda pelas próprias setas.
- **Foco:** abrir e fechar a busca não repassa ao WebApp os eventos de foco dessa troca, para não disparar a validação do campo atual. O foco volta ao campo de origem; o destino só é destacado.
- **Janela:** vale a janela aberta de maior `z-index` que tenha campos.

## Validação

- No Protheus da Hughes: 599 campos e colunas listados; navegação até Centro Custo (grade principal), Peso Liquido, CSLL01 (grade de Duplicatas), Cond. Pagto e Mun. Destino do Transporte. O script foi executado na página pelo navegador interno, não como extensão instalada. O usuário também usou a busca nessa tela e confirmou o funcionamento.
- Falta conferir: extensão carregada no Chrome/Edge, outras rotinas (MVC, cadastros) e o atalho com o foco dentro de um `wa-webview`.
