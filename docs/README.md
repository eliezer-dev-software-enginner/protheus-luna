# Documentação da protheus-luna

- [Uso e instalação](uso.md): instalação, gatilho, campos preenchidos e solução de problemas.
- [Implementação](implementacao.md): arquivos, seletores, Shadow DOM, eventos e limites.
- [Decisões e comportamento do Tab](decisoes.md): relato do usuário e diretriz de preencher na colagem.
- [Testes](testes.md): reprodução, casos cobertos e validações pendentes.

Estado em 27/10/2026: o usuário confirmou o preenchimento da versão inicial no WebApp real. A versão 1.1.1 adiciona checkbox persistida, com Sim por padrão. Passaram 23 testes locais de preenchimento e 7 de preferências; a opção foi conferida em prévia local. A nova preferência ainda precisa ser conferida na extensão instalada.

A correção 1.1.1 limita os títulos copiados a 11 caracteres e evita confirmar cada destino com change artificial. Sua validação no WebApp real está pendente.

A versão 1.1.2 preserva o texto da colagem antes do corte do título, preenche descrições e Help primeiro e limita os três títulos a 11 caracteres.

- [Login integrado](login.md): migração do login-auto, uso, armazenamento e testes.
- [navegar.md](navegar.md): busca de campos na tela, decisões e validação.
