# Uso e instalação

## Instalar no Chrome ou Edge

1. Abra `chrome://extensions` ou `edge://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Escolha **Carregar sem compactação**.
4. Selecione `/home/eliezer/Desktop/dev/dev/totvs/protheus/extensoes/protheus-luna`.
5. Conclua ou cancele a edição atual no Configurador antes de reabrir o WebApp para carregar a extensão.

Após alterar a extensão, use **Recarregar** na página de extensões e reabra o WebApp.

## Preferência persistida

Clique no ícone da protheus-luna para abrir o painel. A checkbox pergunta **Preencher descrições automaticamente em “Informações” no Configurador?**:

- Marcada: **Sim**, padrão quando não há escolha salva.
- Desmarcada: **Não**, automação desativada.

A escolha é salva automaticamente no armazenamento local da extensão e restaurada ao abrir o painel ou o navegador. Vale para todas as abas desse perfil. A mudança chega às abas do WebApp já carregadas, sem recarregar a página. Ativar ou desativar não altera os textos existentes; ao reativar, é preciso modificar o título português para disparar uma nova cópia.

Na atualização da versão anterior para 1.1.0, recarregue a extensão e reabra o WebApp para carregar os novos arquivos. Pode haver uma solicitação de autorização da permissão de armazenamento.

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

A origem é `M->X3_TITULO`. Os títulos em espanhol e inglês são limitados a 11 caracteres, sem completar o limite de 12 do Configurador. Descrições e Help respeitam seus próprios limites; na colagem, o título português também é limitado a 11 caracteres depois de preservar o texto completo para descrições e Help. Apagar ou alterar o título atualiza os seis destinos, substituindo o conteúdo anterior. Espaços finais são removidos antes da cópia.

Você pode editar os destinos individualmente depois. Eles não acionam cópias. Entrar e sair do título sem mudar seu valor preserva esses ajustes. Abrir a janela não provoca preenchimento.

A extensão não clica em **Salvar**. Revise e confirme a edição normalmente.

## Se não preencher

- Confirme que a checkbox está marcada como Sim.
- Confirme que a extensão está ativa e que o WebApp foi reaberto após a instalação.
- Verifique se está na aba Informações de uma janela de inclusão ou edição de campo.
- Altere o título português e saia dele.
- Todos os seis destinos precisam estar visíveis, habilitados e editáveis. Se algum faltar, o preenchimento não começa.
- A extensão foi configurada para `https://dgbtecnologia219060.protheus.cloudtotvs.com.br/webapp/*`, incluindo a porta 10753. Outros hosts exigem ajuste do manifesto.
- Mudanças nos componentes do WebApp podem exigir atualização dos seletores; consulte implementação e testes.

## Colar textos maiores que o título (1.1.2)

Com Sim ativado, cole o texto original no título português. A colagem é interceptada antes da limitação do WebApp. A ordem é: descrições português/espanhol/inglês, Help, títulos espanhol/inglês/português. Descrições respeitam o limite declarado; Help recebe o texto completo, conforme seu limite se houver. Todos os títulos recebem até 11 caracteres.

O tratamento respeita a seleção atual: substituir todo o título ou inserir um trecho no cursor produz o texto completo correspondente antes de encurtar os títulos. Com Não, a extensão não intercepta a colagem.

Após atualizar, recarregue a extensão e reabra o WebApp sem descartar edições pendentes. Cole novamente o original; texto que já havia sido perdido não é recuperável pela extensão.

## Atenção ao Tab no Configurador

O usuário confirmou que, no fluxo deste ambiente, Tab avança e substitui o conteúdo do próximo input. Não use Tab como etapa necessária para concluir o preenchimento automático: prefira colar o texto completo em Tít. Português e conferir os valores imediatamente. A colagem é processada antes de sair do campo.

A extensão evita reaplicar o título curto após a colagem, mas isso não garante que o WebApp preserve os campos ao navegar. Consulte [o registro do comportamento](decisoes.md) para os limites da validação e os listeners que ainda existem para texto digitado.
