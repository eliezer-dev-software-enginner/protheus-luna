# Login integrado (1.2.0)

Em 31/10/2026, o código e os testes da antiga login-auto foram incorporados à protheus-luna. login.js cuida exclusivamente do login; popup.js mantém a preferência do Configurador e content.js conserva sua automação. Os estados dos dois recursos são exibidos em elementos diferentes.

O login é acionado manualmente por Logar. Usa activeTab e scripting com allFrames e world MAIN para alcançar o iframe do WebApp. Mantém suporte ao formulário convencional e aos componentes wa-text-input/wa-button com Shadow DOM, espera a habilitação do botão, relocaliza campos recriados e confirma apenas uma vez. O retorno confirma o envio do clique, não o sucesso da autenticação.

Salvar credenciais mantém usuário e senha em chrome.storage.local, sem criptografia adicional. A preferência autoFillEnabled é preservada. Não há credenciais no código. Dados da extensão anterior não são acessíveis automaticamente pela nova extensão; precisam ser informados novamente. Excluir a pasta login-auto não desinstala a extensão no navegador.

Validação local: testes migrados de login (campos atrasados, botão desabilitado/ausente, Shadow DOM, recriação de controles e retorno de iframe) e testes existentes de preferências. Nenhuma autenticação real foi enviada durante a integração.

## Informações no painel

O painel explica que a extensão não coleta dados nem envia credenciais a serviços próprios: preenche o formulário da aba ativa e só persiste as credenciais quando o usuário aciona Salvar credenciais. O armazenamento local continua sem criptografia adicional, conforme descrito acima; o texto não representa garantia absoluta de segurança da página acessada.

Um balão de destaque orienta o uso do login na página do Protheus aberta pelo VS Code durante o debug, acionando Logar na aba de login.
