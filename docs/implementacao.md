# Implementação

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `manifest.json` | Manifest V3, domínio autorizado e carregamento automático do script. |
| `content.js` | Identificação do formulário e cópia dos valores. |
| `tests/configurador.html` | Reprodução local dos componentes e suíte de testes. |

Não há dependências, etapa de build, background worker, popup, armazenamento ou chamadas de rede próprias. Os eventos de edição podem ser tratados pelo WebApp conforme seu funcionamento normal.

## Identificação do formulário

A inspeção do Configurador em 27/10/2026 encontrou inputs dentro do Shadow DOM de componentes `wa-text-input` e um textarea em `wa-multi-get` para o Help. Os nomes `M->X3_*` identificam os campos; IDs `COMP...` são dinâmicos e não são usados.

A origem precisa ser um `wa-text-input` com `name="M->X3_TITULO"`, dentro de `wa-tab-page` cuja legenda normalizada seja Informações e de `wa-dialog` cujo título contenha a palavra Campo. Isso atende títulos como Novo Campo e Editar Campo - ZA4_RESP.

## Eventos e valores

1. `focusin`, capturado no documento, registra o valor inicial da origem em um WeakMap.
2. `change` ou `focusout` verifica se esse valor mudou.
3. `composedPath()` encontra o host do componente através do Shadow DOM.
4. A origem e os seis destinos são verificados antes de iniciar: precisam estar disponíveis, visíveis e editáveis.
5. O setter nativo de input ou textarea atualiza cada valor, limitado pelo `maxlength` do host quando presente.
6. Eventos `input` e `change`, com propagação entre Shadow DOM e documento, notificam os componentes.
7. Uma trava evita recursão durante a cópia, e o WeakMap evita repetições sem mudança do título.

Os destinos são localizados a cada evento, permitindo componentes recriados dinamicamente. Não há polling nem observador permanente de mutações.

## Limites de validação

Os testes locais comprovam a manipulação de inputs e eventos nos componentes reproduzidos. Ainda é necessário confirmar na instalação real que o WebApp reconhece e persiste todos os destinos ao salvar. A extensão não realiza salvamento nem contém uma integração com o servidor Protheus.

A cópia não é uma transação: a verificação inicial impede iniciar com destinos indisponíveis, mas o WebApp pode reagir aos eventos e alterar o formulário durante o processo.
