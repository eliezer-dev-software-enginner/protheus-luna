# Testes

## Reproduzir

Na raiz da extensão:

```bash
node --check content.js
python3 -m http.server 8765 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8765/tests/configurador.html` e clique em **Executar testes**. O resultado esperado é **12 testes aprovados**. Encerre o servidor com Ctrl+C.

A página carrega `content.js` diretamente e simula os componentes com Shadow DOM aberto. Ela não requer instalar a extensão e não se conecta ao TOTVS. Para repetir a suíte, recarregue a página antes de executá-la novamente.

## Casos verificados em 27/10/2026

1. Abrir o formulário não altera os valores.
2. Tít. Português preenche os seis destinos, incluindo Help.
3. Desc. Português não é gatilho.
4. Sair do título sem alterar preserva ajustes manuais.
5. Alteração seguida de saída do campo replica os valores.
6. Apagar o título limpa os destinos.
7. Limites dos títulos e descrições são respeitados.
8. Outras abas são ignoradas.
9. Destino desabilitado impede iniciar uma cópia parcial.
10. Componentes recriados dinamicamente continuam funcionando.
11. Outros formulários são ignorados.
12. A janela Novo Campo também é reconhecida.

Resultado observado: **12 testes aprovados**. O manifesto foi lido como JSON e o JavaScript passou na checagem de sintaxe.

## Validação pendente no WebApp real

Após instalar a extensão, validar inclusão e edição de campo: preencher o título, sair com Tab, conferir todos os destinos, ajustar um destino manualmente e confirmar que retornar ao título sem alterá-lo preserva o ajuste. Revisar antes de salvar e, quando o salvamento for desejado pelo usuário, reabrir o campo para confirmar persistência.

A sessão utilizada na implementação foi somente inspecionada; não houve salvamento de campo no Configurador.

## Preferências da versão 1.1.0

Execute `node tests/preferences.test.cjs`. Os sete casos verificam: Sim por padrão; Não salvo e restaurado ao reabrir; ativação/desativação em content script já carregado; página nova respeitando Não; falha de escrita mantendo o valor anterior; falha de leitura desativando a automação; leitura inicial atrasada sem perder a mudança mais recente.

Resultado em 27/10/2026: 7 testes de preferência e os 12 de preenchimento aprovados. A prévia em `http://127.0.0.1:8765/tests/popup-preview.html` usa o HTML e o script reais do painel com armazenamento simulado em localStorage, somente para teste. Foi verificado visualmente Sim inicial, mudança para Não, restauração após recarregar e retorno a Sim.

O usuário confirmou que o preenchimento original funciona no WebApp real. Após atualizar a extensão instalada para 1.1.0, conferir a checkbox real, fechar e reabrir o painel com Não, verificar que os destinos não mudam ao editar o título, voltar para Sim e confirmar uma nova cópia. A prévia local não substitui essa validação da API no navegador interno.

## Regressão de foco e limite — 1.1.1

O cenário local agora simula componentes que avançam o foco e limpam o próximo campo quando recebem change ou entrada convencional no limite. Foram adicionadas verificações de ausência desse avanço durante a cópia, preservação do foco e atualização dos seis valores (títulos com 11 caracteres, descrições com o texto completo da origem).

Resultado: 15 testes de preenchimento e 7 testes de preferência aprovados. Essa simulação cobre o risco dos eventos sintéticos, mas não confirma o comportamento exato do componente TOTVS. O WebApp estava na tela de parâmetros iniciais durante a correção; falta repetir o caso do usuário na extensão instalada, com título português de 12 caracteres e Tab, verificando os valores também após salvar quando desejado.

## Colagem e preservação do original — 1.1.2

23 testes de preenchimento aprovados e 7 de preferências aprovados. Os oito casos novos cobrem: interceptação antes do corte; preservação de Situação do patrimônio nas descrições e Help; três títulos com 11 caracteres; ordem de escrita das descrições/Help antes dos títulos; foco mantido; Tab sem reaplicar o título curto; Help com texto maior que 25 e descrições limitadas; colagem parcial respeitando seleção.

A preferência Não também é verificada bloqueando o tratamento de paste. A reprodução é local com componentes simulados; repetir o caso no WebApp instalado continua necessário. Não houve gravação no Configurador real durante essa validação.

## Distinção importante: teste local e Tab real

Conforme relato do usuário em 27/10/2026, o Tab do Configurador substitui o conteúdo do campo seguinte. O teste local de saída do título prova apenas que a extensão não recopia o título truncado às descrições; não reproduz integralmente a navegação e substituição do WebApp. Para o caso real, verificar os valores completos antes de Tab e depois de Tab, identificando quem os altera. Ver [decisão sobre o Tab](decisoes.md).
