# Uso e instalação

## Instalar no Chrome ou Edge

1. Abra `chrome://extensions` ou `edge://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Escolha **Carregar sem compactação**.
4. Selecione `/home/eliezer/Desktop/dev/dev/totvs/protheus/extensoes/protheus-luna`.
5. Conclua ou cancele a edição atual no Configurador antes de reabrir o WebApp para carregar a extensão.

Após alterar a extensão, use **Recarregar** na página de extensões e reabra o WebApp.

## Gatilho e resultado

No editor de campos do Configurador, abra a aba **Informações**. Preencha **Tít. Português** e saia com Tab ou clique. O texto será copiado, sem tradução, para:

| Campo | Identificador |
| --- | --- |
| Tít. Espanhol | `M->X3_TITSPA` |
| Tít. Inglês | `M->X3_TITENG` |
| Desc. Português | `M->X3_DESCRIC` |
| Desc. Espanhol | `M->X3_DESCSPA` |
| Desc. Inglês | `M->X3_DESCENG` |
| Help | `M->X3_HELP` |

A origem é `M->X3_TITULO`. Cada destino respeita seu limite de caracteres. Apagar ou alterar o título atualiza os seis destinos, substituindo o conteúdo anterior. Espaços finais são removidos antes da cópia.

Você pode editar os destinos individualmente depois. Eles não acionam cópias. Entrar e sair do título sem mudar seu valor preserva esses ajustes. Abrir a janela não provoca preenchimento.

A extensão não clica em **Salvar**. Revise e confirme a edição normalmente.

## Se não preencher

- Confirme que a extensão está ativa e que o WebApp foi reaberto após a instalação.
- Verifique se está na aba Informações de uma janela de inclusão ou edição de campo.
- Altere o título português e saia dele.
- Todos os seis destinos precisam estar visíveis, habilitados e editáveis. Se algum faltar, o preenchimento não começa.
- A extensão foi configurada para `https://dgbtecnologia219060.protheus.cloudtotvs.com.br/webapp/*`, incluindo a porta 10753. Outros hosts exigem ajuste do manifesto.
- Mudanças nos componentes do WebApp podem exigir atualização dos seletores; consulte implementação e testes.
