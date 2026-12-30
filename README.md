# protheus-luna

Extensão para Chrome/Edge com login assistido, busca de campos na tela do Protheus e que replica textos na aba **Informações** do editor de campos do Configurador TOTVS.

- O gatilho e **Tít. Português**. Ao colar, o texto completo é capturado antes do corte e as descrições/Help são preenchidos primeiro. Ao preencher e sair com Tab ou clique, copia o texto para **Tít. Espanhol**, **Tít. Inglês**, **Desc. Português**, **Desc. Espanhol**, **Desc. Inglês** e **Help**.
- Copia o mesmo texto, sem traducao, limitando os títulos copiados a 11 caracteres e respeitando o limite dos demais campos. Alterar ou apagar o titulo portugues atualiza todos esses destinos.
- Voce pode ajustar os destinos manualmente depois; eles nao disparam novas copias. Sair do titulo sem altera-lo preserva os ajustes manuais.
- Nao preenche nada ao abrir a janela nem clica em **Salvar**. Revise os valores e salve normalmente.

## Ir para um campo — versão 1.3.0

Na tela do Protheus, pressione **Ctrl+Shift+F** (ou abra o painel e clique em **Buscar campo na tela**), digite o título do campo e pressione **Enter**. A extensão abre a aba dele, rola até o campo ou a coluna da grade e o destaca por 3 segundos.

- Busca pelo título que aparece na tela, sem diferenciar acentos nem maiúsculas. O nome interno e a aba também servem para filtrar.
- Entende abreviações: "condição de pagamento" acha **Cond. Pagto** e "valor unitário" acha **Vlr.Unitario**.
- Alcança a janela que está na frente, com as abas fechadas e todas as colunas das grades.
- ↑↓ escolhem na lista e Esc fecha. O cursor continua no campo em que estava: clique no campo destacado para editar.
- Não lê, altera nem salva valores. Trocar de aba equivale a clicar nela.

O atalho funciona nos ambientes DGB e Hughes. Em outro Protheus, use uma vez o botão do painel; o atalho passa a valer naquela página até recarregá-la.

## Instalar

1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta: `/home/eliezer/Desktop/dev/dev/totvs/protheus/extensoes/protheus-luna`.
5. Reabra o WebApp depois de concluir ou cancelar a edição atual, para carregar a extensão.

O preenchimento automático está limitado ao WebApp de `dgbtecnologia219060.protheus.cloudtotvs.com.br`, incluindo sua porta 10753; a busca de campos também carrega em `hughes212466.protheus.cloudtotvs.com.br`. Usa armazenamento local da extensão para lembrar a opção de preenchimento e as credenciais que você decidir salvar. O login usa activeTab e scripting para atuar na aba ativa e nos frames acessíveis; o preenchimento automático do Configurador continua limitado ao WebApp indicado. Os eventos de edição seguem o tratamento normal do WebApp.

## Ativar ou desativar

Clique no ícone da extensão para abrir o painel. A checkbox **Preencher descrições automaticamente em “Informações” no Configurador?** vem marcada (**Sim**) por padrão. Desmarque para **Não**.

A escolha é salva automaticamente neste navegador e vale para as abas do WebApp. A mudança é aplicada nas páginas já carregadas; não altera os textos existentes nem preenche campos ao reativar. A próxima alteração de Tít. Português segue a opção escolhida.

Para atualizar uma instalação anterior, recarregue a extensão e reabra o WebApp depois de concluir ou cancelar a edição atual. A versão 1.1.0 acrescenta a permissão `storage` para guardar somente essa preferência.

## Teste

Na raiz desta pasta, rode `python3 -m http.server 8765 --bind 127.0.0.1` e abra `http://127.0.0.1:8765/tests/configurador.html`.
O cenário local reproduz os componentes `wa-text-input` com Shadow DOM observados no WebApp. Ele carrega `content.js` diretamente e verifica replicação, limites, edição manual, limpeza e escopo do formulário. Não altera o dicionário TOTVS.

## Documentação

Consulte [docs/README.md](docs/README.md) para uso, instalação, implementação, testes e limites da validação atual.

Testes da preferência: `node tests/preferences.test.cjs` (7 casos).

## Correção de foco — 1.1.1

Os títulos em espanhol e inglês recebem no máximo 11 caracteres para evitar completar o limite de 12 observado no Configurador. O título português digitado não é modificado pela extensão; descrições e Help recebem seu texto, respeitando os respectivos limites.

A cópia aguarda o processamento do Tab/change original e notifica os destinos com input de substituição de texto. Não dispara change artificial em cada destino. Atualize a extensão e reabra o WebApp após concluir/cancelar a edição atual. A preferência Sim/Não é preservada.

## Colagem completa — 1.1.2

Com a opção Sim, cole o texto completo em **Tít. Português**. A extensão lê a colagem antes do corte do WebApp e preenche primeiro as três descrições e o Help. Só depois preenche os títulos em espanhol, inglês e português, com até 11 caracteres.

Exemplo: `Situação do patrimônio` fica inteiro nas descrições e no Help; os títulos ficam `Situação do`. Sair com Tab após a colagem não reaplica o título curto às descrições. As descrições respeitam seu maxlength (25 no formulário inspecionado); o Help mantém o texto completo quando não há limite declarado.

Isso preserva texto **colado**. Texto já cortado pelo WebApp antes da atualização não pode ser recuperado: cole o original novamente. Ao digitar normalmente, a extensão só dispõe do conteúdo que o título português aceita.

## Tab no Configurador

No ambiente relatado pelo usuário, Tab avança e substitui o conteúdo do próximo input. O fluxo recomendado é concluir o preenchimento na própria colagem, sem depender de Tab. O teste local não garante que a navegação do WebApp preserve os valores. Consulte [docs/decisoes.md](docs/decisoes.md).

## Login integrado — versão 1.2.0

O antigo login-auto agora faz parte deste painel. Abra a página de login, informe usuário e senha e clique em **Logar**. O script aguarda os campos e o botão de entrada, preenche e envia um único clique. Confira o resultado no portal. Não executa login ao abrir o popup nem altera a preferência do Configurador.

**Salvar credenciais** é opcional: guarda usuário e senha no armazenamento local da extensão (sem criptografia adicional). Para apagar os valores salvos, deixe os dois campos vazios e clique nesse botão. **Logar** não salva credenciais automaticamente.

Dados de outra extensão não são migrados automaticamente: informe novamente as credenciais no painel da protheus-luna. Desative/remova a antiga login-auto no gerenciador do navegador; excluir sua pasta não remove uma instalação já carregada. Recarregue a protheus-luna para aplicar a atualização e suas permissões de aba ativa/injeção.

Testes locais: `node tests/login.test.cjs` e `node tests/preferences.test.cjs`.

Busca de campos: `node tests/navegar.test.cjs` e, no servidor local, `http://127.0.0.1:8765/tests/navegar.html`.
