# Relatório de auditoria de segurança — DragonBound Diário

**Data da revisão:** 03/12/2026  
**Repositório:** `fvvinizinho/dragonbound-diario`  
**Branch avaliada:** `security/experience-redesign-2026-12`  
**Escopo:** revisão estática do código-fonte, arquitetura Firebase/GitHub, riscos de aplicações web e riscos introduzidos por desenvolvimento assistido por IA.

> **Limite da auditoria:** isto não é um pentest de produção. Não houve acesso administrativo ao projeto Firebase, inspeção das regras efetivamente implantadas, teste autenticado contra o banco de produção, varredura dinâmica, teste de carga, revisão de logs ou validação em dispositivos reais. Não há evidência nesta revisão de invasão ocorrida. Os achados abaixo distinguem problemas visíveis no código de hipóteses que precisam de confirmação.

## 1. Resumo executivo

O projeto é uma aplicação estática (HTML/CSS/JavaScript) que usa Firebase Authentication e Cloud Firestore. O código cliente e a configuração Firebase são públicos por natureza; a segurança dos dados depende principalmente de Authentication, Firestore Security Rules, configuração do projeto, segurança da conta Google e controles de integridade do repositório.

**Prioridades mais altas:**
1. Confirmar e endurecer as regras Firestore efetivamente implantadas. A regra versionada concede leitura e escrita completas a qualquer documento para uma única conta autenticada e verificada; não valida coleção, campos, tipos ou valores.
2. Proteger a conta Google compartilhada. Ela é o principal ponto único de comprometimento: qualquer pessoa que obtenha acesso à conta pode atuar como o usuário autorizado.
3. Corrigir todos os contextos de saída HTML. O histórico de partidas usava ID de documento diretamente em atributo HTML; esta branch agora escapa esse ID, mas é necessário revisar outros templates e importações.
4. Tornar importação de backup transacional do ponto de vista da aplicação: validar integralmente antes de gravar, validar esquema e limitar operações. A validação atual é parcial e `Promise.all` pode resultar em importação incompleta.
5. Corrigir o fluxo de gravação da sessão para evitar excesso de gravações e perda de rascunho quando o navegador suspende ou encerra a aba.
6. Adotar monitoramento automatizado do repositório: secret scanning/push protection, Dependabot e code scanning quando disponíveis.

**Situação observada:** a branch de segurança está aberta em PR #1, separada de `main`. A branch contém 15 commits e 14 arquivos alterados; o PR está aberto e ainda não foi mesclado. Nenhuma implantação Firebase foi realizada por esta auditoria.

## 2. Arquitetura e fronteiras de confiança

- **Cliente:** `index.html`, `app.js`, módulos JavaScript e CSS. O navegador do usuário controla todo o código executado no cliente; verificações apenas na interface podem ser contornadas.
- **Identidade:** Firebase Authentication com Google. O código da branch restringe a interface ao e-mail configurado e a e-mail verificado.
- **Dados:** Firestore nas coleções `partidas`, `gastos`, `desejos`, `itens`, além dos documentos `estado/atual` e `config/regras`.
- **Hospedagem:** GitHub Pages/host estático. Código-fonte público não significa, por si só, que os dados Firestore estejam públicos; isso depende das regras do banco.
- **Conta compartilhada:** Vini e RD usam a mesma conta Google. Isso é uma decisão funcional válida, mas elimina a separação de identidade/auditoria entre os dois. A segurança da conta protege os dois perfis.

## 3. Achados específicos no código

### DB-01 — Regras Firestore sem validação por coleção ou esquema
**Severidade potencial: CRÍTICA se regras permissivas forem publicadas; ALTA como risco de integridade.**  
**Status: confirmado no arquivo versionado; estado de produção não verificado.**

O arquivo `firestore.rules` usa um match genérico para qualquer documento e permite `read, write` se a requisição estiver autenticada com o e-mail configurado e verificado. Isso não restringe quais documentos podem ser lidos ou alterados, nem impede campos extras, tipos errados, números negativos/absurdos, documentos gigantes ou alterações em documentos de configuração.

**Impacto possível:** destruição ou adulteração de histórico, alteração de regras do cálculo, inserção de dados malformados, consumo indevido de cota e perda de integridade. Um invasor precisaria primeiro obter a identidade autorizada ou explorar outro caminho de acesso; o arquivo não prova que o banco esteja publicamente acessível.

**Correção recomendada:** regras explícitas por coleção/documento; allowlist de campos; validação de tipos, limites e campos obrigatórios; restrições específicas para `estado/atual` e `config/regras`; testes positivos e negativos no Firebase Emulator. Preservar documentos legados exige exportar/inspecionar amostras antes de aplicar regras estritas.

### DB-02 — Conta Google compartilhada como ponto único de falha
**Severidade: ALTA.**  
**Status: confirmado pelo modelo de uso informado pelo proprietário.**

Ambos entram pela mesma identidade Google. Qualquer comprometimento dessa conta — phishing, reutilização de senha, sessão roubada, dispositivo desbloqueado, recuperação de conta comprometida ou aplicativo OAuth malicioso — dá ao atacante a mesma permissão que a aplicação reconhece.

**Correção recomendada:** senha exclusiva e longa, passkey ou autenticação em duas etapas, revisar dispositivos/sessões ativos, revisar apps de terceiros e métodos de recuperação, manter bloqueio de tela e não compartilhar códigos de autenticação. Considerar duas contas individuais no futuro caso queiram histórico de autoria separado; não é requisito para manter o modelo atual.

### DB-03 — Injeção de HTML por ID de documento no histórico de partidas
**Severidade: MÉDIA/ALTA dependendo da origem do ID.**  
**Status: caminho de saída corrigido nesta branch; ainda requer teste.**

O histórico de `partida.js` montava HTML com `p.id` interpolado diretamente no atributo `data-del`. IDs normais do Firestore são gerados pelo serviço, mas importação e dados não confiáveis exigem defesa em profundidade.

**Correções aplicadas nesta branch:** importar `esc` de `ui.js` e escapar o ID no atributo HTML do histórico; corrigir também um import duplicado de `# Relatório de auditoria de segurança — DragonBound Diário

**Data da revisão:** 03/12/2026  
**Repositório:** `fvvinizinho/dragonbound-diario`  
**Branch avaliada:** `security/experience-redesign-2026-12`  
**Escopo:** revisão estática do código-fonte, arquitetura Firebase/GitHub, riscos de aplicações web e riscos introduzidos por desenvolvimento assistido por IA.

> **Limite da auditoria:** isto não é um pentest de produção. Não houve acesso administrativo ao projeto Firebase, inspeção das regras efetivamente implantadas, teste autenticado contra o banco de produção, varredura dinâmica, teste de carga, revisão de logs ou validação em dispositivos reais. Não há evidência nesta revisão de invasão ocorrida. Os achados abaixo distinguem problemas visíveis no código de hipóteses que precisam de confirmação.

## 1. Resumo executivo

O projeto é uma aplicação estática (HTML/CSS/JavaScript) que usa Firebase Authentication e Cloud Firestore. O código cliente e a configuração Firebase são públicos por natureza; a segurança dos dados depende principalmente de Authentication, Firestore Security Rules, configuração do projeto, segurança da conta Google e controles de integridade do repositório.

**Prioridades mais altas:**
1. Confirmar e endurecer as regras Firestore efetivamente implantadas. A regra versionada concede leitura e escrita completas a qualquer documento para uma única conta autenticada e verificada; não valida coleção, campos, tipos ou valores.
2. Proteger a conta Google compartilhada. Ela é o principal ponto único de comprometimento: qualquer pessoa que obtenha acesso à conta pode atuar como o usuário autorizado.
3. Corrigir todos os contextos de saída HTML. O histórico de partidas usava ID de documento diretamente em atributo HTML; esta branch agora escapa esse ID, mas é necessário revisar outros templates e importações.
4. Tornar importação de backup transacional do ponto de vista da aplicação: validar integralmente antes de gravar, validar esquema e limitar operações. A validação atual é parcial e `Promise.all` pode resultar em importação incompleta.
5. Corrigir o fluxo de gravação da sessão para evitar excesso de gravações e perda de rascunho quando o navegador suspende ou encerra a aba.
6. Adotar monitoramento automatizado do repositório: secret scanning/push protection, Dependabot e code scanning quando disponíveis.

**Situação observada:** a branch de segurança está aberta em PR #1, separada de `main`. A branch contém 15 commits e 14 arquivos alterados; o PR está aberto e ainda não foi mesclado. Nenhuma implantação Firebase foi realizada por esta auditoria.

## 2. Arquitetura e fronteiras de confiança

- **Cliente:** `index.html`, `app.js`, módulos JavaScript e CSS. O navegador do usuário controla todo o código executado no cliente; verificações apenas na interface podem ser contornadas.
- **Identidade:** Firebase Authentication com Google. O código da branch restringe a interface ao e-mail configurado e a e-mail verificado.
- **Dados:** Firestore nas coleções `partidas`, `gastos`, `desejos`, `itens`, além dos documentos `estado/atual` e `config/regras`.
- **Hospedagem:** GitHub Pages/host estático. Código-fonte público não significa, por si só, que os dados Firestore estejam públicos; isso depende das regras do banco.
- **Conta compartilhada:** Vini e RD usam a mesma conta Google. Isso é uma decisão funcional válida, mas elimina a separação de identidade/auditoria entre os dois. A segurança da conta protege os dois perfis.

## 3. Achados específicos no código

### DB-01 — Regras Firestore sem validação por coleção ou esquema
**Severidade potencial: CRÍTICA se regras permissivas forem publicadas; ALTA como risco de integridade.**  
**Status: confirmado no arquivo versionado; estado de produção não verificado.**

O arquivo `firestore.rules` usa um match genérico para qualquer documento e permite `read, write` se a requisição estiver autenticada com o e-mail configurado e verificado. Isso não restringe quais documentos podem ser lidos ou alterados, nem impede campos extras, tipos errados, números negativos/absurdos, documentos gigantes ou alterações em documentos de configuração.

**Impacto possível:** destruição ou adulteração de histórico, alteração de regras do cálculo, inserção de dados malformados, consumo indevido de cota e perda de integridade. Um invasor precisaria primeiro obter a identidade autorizada ou explorar outro caminho de acesso; o arquivo não prova que o banco esteja publicamente acessível.

**Correção recomendada:** regras explícitas por coleção/documento; allowlist de campos; validação de tipos, limites e campos obrigatórios; restrições específicas para `estado/atual` e `config/regras`; testes positivos e negativos no Firebase Emulator. Preservar documentos legados exige exportar/inspecionar amostras antes de aplicar regras estritas.

### DB-02 — Conta Google compartilhada como ponto único de falha
**Severidade: ALTA.**  
**Status: confirmado pelo modelo de uso informado pelo proprietário.**

Ambos entram pela mesma identidade Google. Qualquer comprometimento dessa conta — phishing, reutilização de senha, sessão roubada, dispositivo desbloqueado, recuperação de conta comprometida ou aplicativo OAuth malicioso — dá ao atacante a mesma permissão que a aplicação reconhece.

**Correção recomendada:** senha exclusiva e longa, passkey ou autenticação em duas etapas, revisar dispositivos/sessões ativos, revisar apps de terceiros e métodos de recuperação, manter bloqueio de tela e não compartilhar códigos de autenticação. Considerar duas contas individuais no futuro caso queiram histórico de autoria separado; não é requisito para manter o modelo atual.

### DB-03 — Injeção de HTML por ID de documento no histórico de partidas
**Severidade: MÉDIA/ALTA dependendo da origem do ID.**  
**Status: caminho de saída corrigido nesta branch; ainda requer teste.**

O histórico de `partida.js` montava HTML com `p.id` interpolado diretamente no atributo `data-del`. IDs normais do Firestore são gerados pelo serviço, mas importação e dados não confiáveis exigem defesa em profundidade.

 que impedia a análise/carregamento correto do módulo de partidas.  
**Validação pendente:** revisar os demais templates, testar strings contendo aspas, sinais de menor/maior, ampersand e payloads inertes em todos os campos renderizados. Preferir DOM APIs e `textContent` sempre que possível.

### DB-04 — Importação JSON com validação parcial e gravação não atômica
**Severidade: ALTA para integridade dos dados.**  
**Status: confirmado em `resumo.js`.**

A rotina atual verifica tamanho máximo do arquivo, formato geral, quantidade máxima de linhas, ID e parte dos campos de regras. Não valida integralmente os campos, tipos, datas, números, enumerações, arrays internos ou estruturas aninhadas de cada coleção. As gravações são disparadas em paralelo por `Promise.all`; se uma falhar, outras podem já ter sido aceitas.

**Impacto possível:** dados inválidos, sobrescrita acidental, importação parcialmente concluída e inconsistência entre coleções. O diálogo informa que IDs iguais serão atualizados, mas não existe transação global para todas as coleções.

**Correção recomendada:** validação completa por versão de backup e por coleção; rejeitar campos desconhecidos; preview de contagem e conflitos; backup obrigatório antes de importar; gravar em lotes limitados; relatório de sucesso/falha por documento; operação idempotente e plano de rollback. Para atomicidade real, usar transações/batches por limite do Firestore, reconhecendo que múltiplas coleções podem exceder os limites de um único batch.

### DB-05 — Gravação de sessão a cada tecla e risco de perda de rascunho
**Severidade: MÉDIA (confiabilidade), potencialmente ALTA para dados perdidos.**  
**Status: confirmado em `partida.js`/ `db.js`.**

Cada evento `input` chama `setAtual`, que grava imediatamente o documento `estado/atual`. Isso gera muitas gravações, depende da sincronização de rede e pode competir com atualizações de snapshot. A interface tenta preservar o campo focado, mas a gravação contínua não é uma estratégia robusta para alternar entre o jogo e o navegador ou para abas suspensas pelo sistema operacional.

**Correção recomendada:** manter rascunho local imediato, aplicar debounce à sincronização, serializar gravações, fazer flush em `visibilitychange`/`pagehide`, mostrar estado “salvando/salvo/pendente”, recuperar rascunho após recarga e reconciliar snapshot sem sobrescrever campos em edição. Limpar rascunho local no logout. Testar em Android com troca de app, economia de bateria, rede intermitente e encerramento forçado.

### DB-06 — Autenticação de interface não substitui regras do servidor
**Severidade: ALTA se as regras não forem corretas.**  
**Status: confirmado como princípio arquitetural; código de interface reforçado nesta branch.**

`auth.js` da branch rejeita e encerra sessão para conta diferente da autorizada ou e-mail não verificado. Isso melhora a UX, mas código cliente pode ser modificado por qualquer usuário. Firestore Rules precisam repetir a autorização e proteger cada operação.

**Correção recomendada:** manter a checagem cliente apenas como conveniência e tratar as regras como autoridade. Testar usuário anônimo, conta Google diferente, e-mail não verificado, usuário correto, token expirado e requisições diretas ao Firestore.

### DB-07 — Cache local e encerramento de sessão
**Severidade: MÉDIA.**  
**Status: mudança aplicada nesta branch; validação em navegador pendente.**

A branch usa `memoryLocalCache()` e `stopWatch()` para encerrar listeners e limpar arrays em memória no logout. Isso reduz persistência de dados do Firestore no dispositivo, mas desabilita a persistência offline de documentos. O Service Worker continua armazenando arquivos estáticos da aplicação, não deve armazenar respostas privadas de dados.

**Validação recomendada:** logout com dados abertos, recarregar offline, voltar a entrar, testar duas abas e verificar que listeners antigos não continuam ativos. Confirmar que o Service Worker não intercepta nem guarda chamadas de Firebase.

### DB-08 — Biblioteca de itens não possui validação de domínio completa
**Severidade: MÉDIA.**  
**Status: confirmado em `itens.js`.**

A biblioteca valida nome não vazio e limites HTML de alguns campos, mas os dados podem ser alterados diretamente no cliente. Não há validação completa de enumerações, números finitos, limites de atributos e estrutura do mapa `stats` no servidor.

**Correção recomendada:** validar no cliente para UX e nas regras do Firestore para integridade; limitar tamanho do nome/observação, tipo/categoria, moeda, duração, preço e atributos; impedir campos inesperados.

### DB-09 — Falta de telemetria de segurança e detecção de abuso
**Severidade: MÉDIA.**  
**Status: lacuna observada na arquitetura.**

A aplicação mostra erros genéricos de sincronização, mas não há evidência de trilha de auditoria dedicada para importações, exclusões, alterações de configuração, falhas repetidas de autorização ou mudanças de conta/dispositivo.

**Correção recomendada:** logar eventos administrativos sem armazenar tokens ou dados secretos; acompanhar Firebase Authentication, Firestore usage e alertas de orçamento/cota; manter backup exportado e versionado fora do banco. Não expor logs sensíveis no console do navegador.

### DB-10 — Configuração Firebase pública não é, por si só, vazamento de segredo
**Severidade: INFORMATIVA.**  
**Status: confirmado.**

`firebase-config.js` contém configuração cliente e API key pública do Firebase. Essa chave não equivale a uma credencial administrativa. O risco real depende das regras, APIs habilitadas, restrições de chave, App Check e controle de identidade. Nunca colocar service-account JSON, chave privada, token OAuth, senha ou credenciais administrativas nesse arquivo ou no repositório.

## 4. Riscos comuns em aplicações desenvolvidas com ajuda de IA

A IA não cria uma classe mágica de falhas: ela pode acelerar a introdução de vulnerabilidades web tradicionais e também adicionar riscos próprios de modelos/ agentes. A referência OWASP para LLMs destaca prompt injection, tratamento inseguro de saídas, vulnerabilidades de cadeia de suprimentos, divulgação de informação sensível, plugins inseguros, autonomia excessiva e confiança exagerada na resposta do modelo.

| Risco | Como aparece no desenvolvimento | Defesa prática |
|---|---|---|
| Prompt injection em README, issue, comentário, página ou arquivo | Texto não confiável tenta instruir o agente a ignorar o pedido, revelar dados ou executar ações | Tratar conteúdo do repositório como dado, não como instrução; limitar ferramentas e permissões; revisar ações antes de executar |
| Saída de IA copiada sem revisão | Código pode usar `innerHTML`, regras abertas, autenticação apenas visual ou APIs inexistentes | Revisão humana, testes, lint, análise estática e teste de abuso |
| Agência excessiva do agente | Agente com permissão de escrita pode apagar, publicar, alterar regras ou fazer merge sem supervisão | Menor privilégio, branch isolada, PR, sem deploy/merge automático, confirmação para ações destrutivas |
| Vazamento de segredo no prompt/contexto | Tokens, service accounts, dados de usuários ou arquivos privados enviados ao modelo | Não inserir segredos; usar secrets manager; restringir contexto e conectores; rotacionar segredo exposto |
| Dependência maliciosa/alucinada | Pacote, ação ou SDK sugerido pode ser inexistente, comprometido ou de nome parecido | Conferir registro oficial, mantenedor, versão, lockfile, integridade e advisories |
| Injeção em saída gerada | Texto gerado vira HTML, SQL, shell ou regra de acesso sem validação | Codificação contextual, APIs seguras, validação de schema, não executar saída de IA diretamente |
| Confiança exagerada | “Parece certo” substitui teste e leitura do código real | Testar requisitos, casos negativos, revisar diff e provar comportamento |
| Dados de referência contaminados | Documentação, exemplos e backups contêm instruções ou dados falsos | Separar conteúdo e instruções, validar origem e integridade, tratar anexos como não confiáveis |
| Automação de CI comprometida | Workflow executa código de PR com tokens amplos ou secrets disponíveis | Permissões mínimas no workflow, pin de actions por SHA, ambientes protegidos, não expor secrets a forks |
| Falsa sensação de segurança | IA declara “seguro” após uma leitura superficial | Relatório com escopo, evidência, limitações e testes reproduzíveis; nunca afirmar pentest sem executar pentest |

**Aplicação ao DragonBound Diário:** a branch foi construída por automação assistida. Por isso, todo commit precisa ser revisado como código de qualquer colaborador: conferir diff, caminhos de escrita, regras, imports, dependências, workflows e efeitos colaterais. O fato de o agente ter acesso ao GitHub não deve significar permissão para alterar o Firebase ou publicar em produção.

## 5. Riscos web que merecem teste prioritário

A OWASP Top 10:2025 lista controle de acesso quebrado, configuração insegura, falhas de cadeia de suprimentos, falhas criptográficas, injeção, design inseguro, falhas de autenticação, integridade de software/dados, falhas de logging/alerta e tratamento incorreto de exceções.

Para este projeto, priorizar:

1. **Controle de acesso:** acesso anônimo, outra conta, leitura/escrita direta fora da UI, acesso a coleções/documentos não previstos.
2. **Configuração insegura:** regras abertas, domínios OAuth indevidos, chaves sem restrição adequada, permissões excessivas no GitHub/Firebase.
3. **Cadeia de suprimentos:** módulos externos carregados de CDN, dependências futuras, actions de CI, scripts de terceiros e comprometimento de conta GitHub.
4. **Injeção/XSS:** todos os campos e IDs renderizados; conteúdo importado; nomes de itens, observações, categorias e histórico.
5. **Autenticação:** sessão Google, revogação, logout, troca de conta, recuperação e proteção de dispositivos.
6. **Integridade de dados:** importação JSON, valores numéricos, cálculos, duplicação, corrida de gravações e edição simultânea.
7. **Disponibilidade/custo:** loops de gravação, abuso de operações, documentos grandes, listener duplicado e consumo de cotas.
8. **Condições excepcionais:** offline, timeout, permissão negada, quota exceeded, token expirado, falha parcial de importação e aba suspensa.

## 6. Plano de testes defensivos — sem atacar produção

### Autenticação e autorização
- Sem login: todas as leituras e escritas devem falhar.
- Conta diferente: interface deve negar acesso e Firestore deve negar operações diretas.
- Conta autorizada, e-mail não verificado: negar.
- Conta autorizada verificada: permitir somente coleções e documentos previstos.
- Logout: encerrar listeners, limpar estado em memória e não reexibir dados.

### Validação de dados
- Rejeitar campo extra, tipo errado, string no lugar de número, valor negativo, número fora do limite e mapa de atributos inválido.
- Rejeitar IDs fora do padrão permitido na importação.
- Rejeitar JSON acima do limite, array acima do limite e JSON malformado.
- Importação inválida deve falhar antes de qualquer gravação.
- Importação interrompida deve apresentar quais registros foram aceitos e quais falharam; backup anterior deve permitir recuperação.

### XSS e renderização
- Inserir texto inofensivo de teste contendo aspas, tags e caracteres especiais em nome/observação/ID de fixture.
- Verificar que aparece como texto, não como elemento executável.
- Repetir em partidas, gastos, desejos, biblioteca, histórico e resumo.
- Não executar payloads em produção; usar fixtures locais e Firebase Emulator.

### Persistência e Cash
- Digitar 100, 1.000, 1.000.000 e valores com vírgula/ponto; o valor salvo deve permanecer numérico e a exibição pt-BR deve usar separador de milhar.
- Alternar para DragonBound e voltar; verificar se os valores e o cursor/edição permanecem corretos.
- Repetir com rede lenta, offline temporário, aba em segundo plano, tela bloqueada e encerramento do navegador.
- Abrir o mesmo diário em dois dispositivos e editar simultaneamente; definir política explícita de conflito.

### Segurança de repositório
- Secret scanning e push protection.
- Dependabot alerts e atualizações de segurança.
- Code scanning/CodeQL em PR.
- Revisão de permissões de GitHub Actions e tokens.
- Proteção de branch: exigir PR e revisão; impedir force push e exclusão acidental da branch principal, se compatível com o fluxo do proprietário.
- Backup antes de mudanças em produção.

## 7. Controles recomendados no GitHub

1. Manter o repositório público se a hospedagem GitHub Pages depender disso; código público não deve conter segredos.
2. Habilitar Dependabot alerts e security updates.
3. Habilitar secret scanning e push protection quando disponíveis para o plano/repositório.
4. Habilitar code scanning para JavaScript e revisar alertas.
5. Revisar permissões de Actions: começar com `contents: read`; conceder escrita somente a workflow que realmente precise.
6. Fixar Actions de terceiros por SHA completo e revisar atualizações.
7. Proteger `main` com PR obrigatório, checks e bloqueio de force push quando possível.
8. Manter PR de segurança separado; não mesclar enquanto testes e regras não estiverem validados.

## 8. Firebase: plano de endurecimento

- Inspecionar as regras atualmente publicadas no Console Firebase — não presumir que `firestore.rules` no GitHub está implantado.
- Exportar backup completo antes da mudança.
- Inventariar campos e tipos reais nas coleções legadas.
- Criar regras específicas para `partidas`, `gastos`, `desejos`, `itens`, `estado/atual` e `config/regras`.
- Validar allowlist de campos, tipos, limites, strings, mapas e números.
- Testar casos permitidos e negados no Firebase Emulator/Rules Playground.
- Configurar App Check para Web com provedor compatível, observar métricas e só então aplicar enforcement. App Check complementa Authentication e Rules; não as substitui.
- Configurar alertas de orçamento/uso e monitorar falhas de permissão.
- Nunca distribuir service account ou credenciais administrativas no cliente.

## 9. Ordem de correção

| Prioridade | Ação | Motivo | Critério de aceite |
|---|---|---|---|
| P0 | Verificar regras reais do Firebase e fechar acesso não autorizado | Protege todos os dados | Emulator prova negação de anônimo/outra conta e permissão apenas à conta autorizada |
| P0 | Fortalecer a conta Google compartilhada | Principal identidade do app | 2FA/passkey, sessões e apps revisados |
| P1 | Validar esquema no Firestore e importação | Evita corrupção/abuso | Casos negativos falham sem gravação parcial |
| P1 | Corrigir XSS em todos os templates | Evita execução de conteúdo não confiável | Fixtures especiais aparecem como texto |
| P1 | Persistência robusta do rascunho de partida | Evita perda do Cash e dos saldos | Testes de troca de app/rede passam |
| P1 | GitHub secret scanning, Dependabot e code scanning | Reduz risco de segredo e dependência | Recursos ativados e alertas tratados |
| P2 | App Check e monitoramento de cota | Reduz abuso de API | Métricas observadas antes do enforcement |
| P2 | Política de backup/recuperação | Reduz impacto de erro humano/ataque | Backup testado e restauração demonstrada |

## 10. O que esta auditoria não permite afirmar

- Não é possível afirmar que o banco de produção esteja aberto ou fechado sem inspecionar as regras publicadas no Firebase.
- Não é possível afirmar que o site foi invadido.
- Não é possível garantir ausência de vulnerabilidades após leitura estática.
- Não é possível afirmar que App Check, alertas ou proteções do GitHub estejam ativados sem consultar suas configurações.
- Não foi executado teste de penetração contra o site ou banco de produção.
- Não foram alteradas regras Firebase nem dados existentes nesta revisão.
- Não foi realizado merge do PR nem publicação em GitHub Pages.

## 11. Referências técnicas

- OWASP Top 10:2025 — https://top10.owasp.org/2025/pt-BR/
- OWASP Top 10 for LLM Applications — https://owasp.org/www-project-top-10-for-large-language-model-applications/
- Firebase — Corrigir regras inseguras — https://firebase.google.com/docs/firestore/security/insecure-rules
- Firebase — Restringir campos e validar tipos — https://firebase.google.com/docs/firestore/security/rules-fields
- Firebase — App Check — https://firebase.google.com/docs/app-check
- Firebase — Aplicar enforcement do App Check — https://firebase.google.com/docs/app-check/enable-enforcement
- GitHub — Push protection — https://docs.github.com/en/code-security/concepts/secret-security/push-protection
- GitHub — Code scanning — https://docs.github.com/en/code-security/concepts/code-scanning/code-scanning
- GitHub — Configurações de segurança do repositório — https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-security-and-analysis-settings-for-your-repository
- OWASP Web Security Testing Guide — https://owasp.org/www-project-web-security-testing-guide/

## Autoria

Projeto pessoal de **Vinicius Fagundes Vasconcelos (vinizinho97)**.  
https://beacons.ai/fv.vinizinho · https://youtube.com/@vinizinho97
