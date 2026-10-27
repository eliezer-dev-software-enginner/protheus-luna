# Implementação

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `manifest.json` | Manifest V3, domínio autorizado e carregamento automático do script. |
| `popup.html`, `popup.css`, `popup.js` | Painel acessível com checkbox, leitura e gravação da preferência. |
| `content.js` | Identificação do formulário e cópia dos valores. |
| `tests/configurador.html` | Reprodução local dos componentes e suíte de testes. |

Não há dependências, etapa de build, background worker ou chamadas de rede próprias. O popup usa `chrome.storage.local` e a permissão `storage` para guardar apenas a preferência booleana `autoFillEnabled`. Os eventos de edição podem ser tratados pelo WebApp conforme seu funcionamento normal.

## Identificação do formulário

A inspeção do Configurador em 27/10/2026 encontrou inputs dentro do Shadow DOM de componentes `wa-text-input` e um textarea em `wa-multi-get` para o Help. Os nomes `M->X3_*` identificam os campos; IDs `COMP...` são dinâmicos e não são usados.

A origem precisa ser um `wa-text-input` com `name="M->X3_TITULO"`, dentro de `wa-tab-page` cuja legenda normalizada seja Informações e de `wa-dialog` cujo título contenha a palavra Campo. Isso atende títulos como Novo Campo e Editar Campo - ZA4_RESP.

## Eventos e valores

1. `focusin`, capturado no documento, registra o valor inicial da origem em um WeakMap.
2. `change` ou `focusout` agenda a cópia para o próximo frame, após o processamento da interação original; eventos repetidos são agrupados.
3. `composedPath()` encontra o host do componente através do Shadow DOM.
4. A origem e os seis destinos são verificados antes de iniciar: precisam estar disponíveis, visíveis e editáveis.
5. O setter nativo de input ou textarea atualiza cada valor, limitado pelo `maxlength` do host quando presente; os dois títulos copiados têm teto adicional de 11 caracteres.
6. Um `InputEvent` de tipo `insertReplacementText`, com propagação entre Shadow DOM e documento, notifica cada componente. Não é emitido `change` artificial nos destinos para evitar interferência na navegação.
7. Uma trava evita recursão durante a cópia, e o WeakMap evita repetições sem mudança do título.

Os destinos são localizados a cada evento, permitindo componentes recriados dinamicamente. Não há polling nem observador permanente de mutações.

## Limites de validação

Os testes locais comprovam a manipulação de inputs e eventos nos componentes reproduzidos. Ainda é necessário confirmar na instalação real que o WebApp reconhece e persiste todos os destinos ao salvar. A extensão não realiza salvamento nem contém uma integração com o servidor Protheus.

A cópia não é uma transação: a verificação inicial impede iniciar com destinos indisponíveis, mas o WebApp pode reagir aos eventos e alterar o formulário durante o processo.

## Preferência (versão 1.1.0)

Sem valor salvo, autoFillEnabled vale true. O content script aguarda a leitura inicial antes de copiar e escuta chrome.storage.onChanged para aplicar alterações na mesma sessão e em outras abas. Uma revisão local impede que uma leitura inicial atrasada sobrescreva uma mudança mais recente. Em falha de leitura, a automação permanece desativada nessa página.

O painel bloqueia a checkbox durante leitura/gravação. Ao salvar, apresenta Sim/Não; se a gravação falha, restaura o valor anterior e informa o erro. Em falha de leitura, permanece bloqueado e pede reabertura. No teste HTML fora de uma extensão, content.js mantém a automação ativa quando a API de armazenamento não existe.

## Captura da colagem — 1.1.2

O listener paste, em captura no documento, usa apenas clipboardData fornecido por esse evento; não solicita leitura geral do clipboard. Antes de impedir a colagem normal, verifica a preferência, origem, escopo, visibilidade e disponibilidade de todos os destinos. Fora desse caso, não interfere.

A seleção do input e o texto colado formam a string completa. preventDefault e stopImmediatePropagation impedem o tratamento original daquela colagem no WebApp. Cancela uma cópia pendente e preenche os destinos em ordem: três descrições, Help e dois títulos traduzidos. Atualiza por último o título português, também com teto de 11. Notifica por input de substituição, sem change artificial e sem chamar focus().

O WeakMap guarda o valor curto efetivamente escrito na origem. Assim, change/focusout após colar não confunde o título curto com uma edição nova nem sobrescreve as descrições completas. O cursor é ajustado dentro do título sem transferir foco. Não há armazenamento persistente do texto original; só a preferência booleana é persistida.
