# Decisões e comportamentos do Configurador

## 27/10/2026 — Tab pode substituir o conteúdo do próximo campo

**Relato do usuário:** no fluxo do Configurador utilizado, ao pressionar Tab, o Protheus avança para o próximo input e substitui seu conteúdo. O efeito também foi relatado ao atingir o limite de tamanho de um título, com avanço do cursor e limpeza do destino.

Esse comportamento deve ser considerado na automação. Não assumir que Tab apenas troca o foco ou que um campo preenchido continuará intacto após a navegação. Trata-se do comportamento relatado no ambiente do usuário, não de uma regra validada para todas as versões do Protheus.

**Diretriz:** completar o preenchimento na própria colagem de Tít. Português, sem depender de Tab. Capturar o texto completo antes do corte; preencher primeiro as três descrições e o Help, respeitando seus limites; por último preencher os três títulos com até 11 caracteres. Não reaplicar o título curto às descrições ao sair do campo.

**Exemplo:** ao colar `Situação do patrimônio`, as descrições e o Help recebem o texto completo e os títulos recebem `Situação do`. O texto longo não deve ser reconstruído a partir do título já truncado.

**Estado da implementação:** a versão 1.1.2 já trata a colagem diretamente e guarda o título curto como referência para evitar uma nova cópia ao sair dele. Ainda existem listeners change/focusout para edição digitada; eles não foram removidos por esta tarefa de documentação. O teste local confirma que a extensão não reaplica o título curto após colar, mas não comprova que o próprio WebApp deixará de substituir campos ao navegar com Tab.

**Validação necessária:** conferir no Configurador real a preservação do texto completo imediatamente após colar e, separadamente, após a navegação por Tab. Distinguir alterações feitas pela extensão das substituições feitas pelo WebApp. Não considerar o teste local uma confirmação do comportamento real de navegação ou de salvamento.
