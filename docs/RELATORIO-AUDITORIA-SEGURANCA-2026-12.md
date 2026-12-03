# Relatório de auditoria de segurança — DragonBound Diário

**Projeto:** DragonBound Diário · Vini & RD  
**Responsável/autoria:** Vinicius Fagundes Vasconcelos (vinizinho97)  
**Data da revisão:** 03/12/2026  
**Escopo:** leitura estática do repositório e da branch `security/experience-redesign-2026-12`, análise dos fluxos JavaScript/Firebase, revisão das alterações propostas e pesquisa documental em OWASP, Firebase e GitHub.

> **Limite importante:** esta é uma auditoria estática e documental. Não foi realizado pentest contra o site em produção, não foram testadas regras efetivamente publicadas no Firebase, não houve acesso ao console Firebase, nem execução de testes em dois dispositivos reais. Portanto, os achados abaixo indicam problemas confirmados no código ou riscos plausíveis, não comprovam invasão, exploração ou exposição efetiva de dados.

## 1. Resumo executivo

O aplicativo é uma PWA estática que usa Firebase Authentication com Google e Cloud Firestore. Os dados são compartilhados por duas pessoas por meio de uma única conta Google. O repositório é público e hospeda o código cliente.

O risco mais importante é o **controle de acesso do Firestore**: a regra versionada permite que a conta autenticada e verificada leia e escreva qualquer documento do banco, sem separar coleções ou validar campos. O filtro por e-mail reduz o conjunto de identidades autorizadas, mas não limita o impacto de uma sessão Google comprometida. A conta compartilhada é uma decisão operacional válida para os dois irmãos, mas amplia a superfície de comprometimento: qualquer pessoa que obtenha a conta, sessão, dispositivo desbloqueado ou recuperação dessa conta pode obter acesso equivalente.

Outros riscos identificados no código:
- ID de documento de partida interpolado sem escape em atributo HTML (corrigido na branch nesta revisão).
- Importação de backup com validação estrutural incompleta e gravações paralelas não atômicas.
- Escrita remota a cada evento de digitação na sessão, gerando tráfego, estados intermediários e maior sensibilidade a suspensão/retorno do navegador.
- Ausência de evidência de App Check, monitoramento de segurança, testes automatizados ou pipeline de análise estática.
- Biblioteca de itens recém-adicionada precisa de validação de esquema e testes de concorrência, integridade e compatibilidade.

**Não foi identificada evidência de senha administrativa, service account key ou credencial de servidor no arquivo de configuração do Firebase.** A chave API Web presente em `firebase-config.js` é configuração pública típica de cliente Firebase; ela não substitui nem contorna as regras de segurança. Ainda assim, restrições de API, App Check, regras e monitoramento são necessários.

## 2. Estado do repositório verificado

- Repositório: `fvvinizinho/dragonbound-diario`
- Visibilidade: público
- Branch principal: `main`
- Branch de trabalho: `security/experience-redesign-2026-12`
- PR nº 1: aberto, base `main`, sem merge confirmado
- Na consulta desta auditoria, a branch estava 15 commits à frente de `main`; a alteração final desta revisão foi registrada na branch, não em `main`.
- A configuração do projeto Firebase e as regras efetivamente implantadas não foram consultadas.

## 3. Achados específicos do DragonBound Diário

### DB-01 — Regra Firestore sem validação de coleção/campos
**Severidade: Alta (impacto potencial crítico se dados forem acessíveis além do esperado). Estado: confirmado no arquivo versionado; estado de produção desconhecido.**

O arquivo `firestore.rules` contém uma regra ampla em `/{document=**}` que concede `read, write` quando o usuário está autenticado, tem o e-mail autorizado e o e-mail está verificado.

**Impacto:** qualquer sessão da conta autorizada pode ler, criar, substituir ou apagar documentos em todas as coleções alcançadas pela regra. Uma falha de autenticação na conta compartilhada, XSS, dispositivo comprometido ou importação maliciosa pode comprometer todo o banco. A regra não valida estrutura de partidas, gastos, desejos, itens, estado atual ou configuração.

**Mitigação recomendada:**
1. Substituir a regra global por regras explícitas para `partidas`, `gastos`, `desejos`, `itens`, `estado/atual` e `config/regras`.
2. Restringir campos permitidos com `keys().hasOnly()`, campos obrigatórios com `hasAll()`, tipos e limites.
3. Validar valores numéricos finitos, moedas/categorias conhecidas, comprimentos de strings e campos de timestamp.
4. Negar por padrão qualquer coleção/documento não mapeado.
5. Testar leitura/gravação permitida e negada no Firebase Emulator Suite antes de publicar.
6. Comparar a regra do Console Firebase com o arquivo versionado antes de qualquer implantação.

**Cuidado:** não publicar uma regra rígida antes de conhecer todos os formatos históricos. Dados antigos podem ter campos legados; a migração deve ser compatível ou gradual.

### DB-02 — Conta Google compartilhada como único principal autorizado
**Severidade: Alta como risco operacional; confirmado pelo contexto fornecido pelo proprietário.**

A autenticação usa um único e-mail para os dois irmãos. O código verifica o e-mail e `emailVerified`; isso não distingue Vini de RD, não identifica o dispositivo e não limita ações por pessoa.

**Impacto:** comprometimento da conta, phishing, reutilização de senha, sessão aberta em dispositivo emprestado, recuperação indevida ou malware no aparelho dão acesso a todo o diário. A autenticação Google e a regra do Firestore não conseguem diferenciar os dois usuários.

**Mitigação:** ativar passkeys ou MFA na conta Google; usar senha exclusiva e gerenciador de senhas; revisar dispositivos/sessões e métodos de recuperação; proteger os aparelhos com bloqueio biométrico/PIN e atualizações; não compartilhar códigos de recuperação. Para maior rastreabilidade, futuramente criar identidades individuais e permitir os dois UIDs explicitamente nas regras. Isso é opcional e exigiria alterar o modelo de login.

### DB-03 — ID do histórico de partidas inserido em atributo HTML
**Severidade: Média/Alta, dependendo da possibilidade de gravar IDs maliciosos. Estado: correção aplicada na branch; testes dinâmicos pendentes.**

Em `partida.js`, o histórico interpolava `p.id` diretamente no atributo `data-del`. Isso permitia quebra de contexto HTML se um identificador não confiável contivesse aspas ou markup. Os IDs gerados normalmente pelo Firestore têm formato seguro, mas dados importados/alterados não devem ser presumidos confiáveis.

**Correção registrada nesta branch:** importar `esc` e escapar o ID no atributo.  
**Próximo passo:** aplicar a mesma revisão a todos os atributos dinâmicos e preferir criação de nós DOM com `textContent` para conteúdo não confiável. Fazer teste de regressão com ID contendo aspas, sinais angulares e texto semelhante a HTML, sem executar payload real em produção.

### DB-04 — Importação de backup valida pouco e pode falhar parcialmente
**Severidade: Alta para integridade dos dados; confirmado no código da branch.**

`resumo.js` limita arquivo a 5 MB, limita a quantidade de registros e valida IDs com regex, mas não valida profundamente o schema de cada coleção. Em seguida dispara várias chamadas `put()` em paralelo com `Promise.all`. Uma falha no meio pode deixar parte dos documentos gravados e parte não.

**Impacto:** backup malformado pode inserir campos inesperados, tipos inválidos, valores extremos, datas inválidas ou substituir registros de mesmo ID. Um erro parcial deixa o banco em estado misto.

**Mitigação:**
- Validar cada coleção com schema estrito, incluindo tipos, campos permitidos, tamanho e ranges.
- Rejeitar campos desconhecidos ou tratar versões de backup com migrações explícitas.
- Fazer pré-validação completa antes de qualquer escrita.
- Usar lote/transaction quando o volume e os limites permitirem; para volumes maiores, importação em lotes com relatório de progresso, checkpoint e plano de reversão.
- Exportar backup imediatamente antes da importação e exigir confirmação com contagem de registros a criar/atualizar.
- Nunca tratar um backup como confiável só porque veio do próprio aplicativo.

### DB-05 — Salvamento por tecla no formulário de sessão
**Severidade: Média (disponibilidade, consistência e experiência); confirmado no código da branch.**

Os campos de saldo em `partida.js` chamam `setAtual()` em cada evento `input`. Cada tecla pode disparar uma gravação remota, além de atualizações recebidas pelo listener. A interface ignora rerender do campo focado, mas não existe uma estratégia completa de rascunho local, debounce, flush em `visibilitychange/pagehide`, nem tratamento explícito de conflito entre dois dispositivos.

**Impacto:** mais gravações e custo/cota; estados intermediários; dependência de rede; risco de o navegador móvel suspender a página antes de confirmar a última gravação; duas sessões concorrentes podem sobrescrever o mesmo documento `estado/atual`.

**Mitigação:** manter rascunho local por sessão e jogador; debounce controlado; gravar ao sair do campo e em eventos de ciclo de vida; indicar estado “salvando/salvo/sem conexão”; serializar operações; usar versão/updatedAt e detecção de conflito; evitar sobrescrever valores que ainda estão sendo editados após snapshot remoto. Validar o Cash especificamente com troca de app, bloqueio de tela, retorno de aba, modo economia de bateria, rede interrompida e duas sessões simultâneas.

### DB-06 — Persistência de sessão e sincronização entre dispositivos
**Severidade: Média; risco confirmado pela arquitetura, falha de perda não comprovada.**

O Firestore usa cache em memória na branch; isso reduz persistência local de dados após logout, mas torna a leitura dependente da rede. O estado de sessão é um documento compartilhado `estado/atual`, editado pelos dois dispositivos.

**Mitigação:** definir claramente se só um dispositivo pode editar uma sessão por vez ou criar rascunhos separados por jogador/dispositivo e consolidar ao salvar. Adicionar indicador de conexão e confirmação de gravação. Testar concorrência e reconexão. Não prometer edição offline sem fila persistente e política de conflitos.

### DB-07 — Campos e atributos de itens ainda sem schema robusto
**Severidade: Média; confirmado como lacuna de validação.**

A biblioteca `itens` permite nome, categoria, preço, moeda, duração, conjunto, atributos e observações. A validação de cliente é básica e as regras atuais não impõem schema.

**Mitigação:** validar categoria e moeda por enum; preço como inteiro seguro e não negativo; limites de tamanho; atributos como números finitos dentro de faixas documentadas; normalizar nomes; evitar duplicatas com chave normalizada e confirmação. Manter catálogo pessoal manual e não simular integração automática com inventário oficial.

### DB-08 — Ausência de App Check e verificação de abuso
**Severidade: Média; configuração não verificada.**

Não há integração App Check visível nos arquivos analisados. App Check reduz chamadas de clientes não atestados, mas não substitui Authentication nem Security Rules e não impede um usuário legítimo comprometido de abusar do app.

**Mitigação:** integrar reCAPTCHA Enterprise para Web, observar métricas em modo de monitoramento e só então ativar enforcement para Firestore. Confirmar compatibilidade com domínio e dispositivos usados pelos dois irmãos. Ativação precipitada pode bloquear o próprio aplicativo.

### DB-09 — Monitoramento e alertas insuficientes
**Severidade: Média; confirmado pela ausência de mecanismos no código consultado.**

O app mostra um toast genérico em erro de sincronização e registra erro no console, mas não há trilha de auditoria para importações, exclusões, mudanças de regras, falhas repetidas ou atividades incomuns.

**Mitigação:** usar logs/alertas no Firebase e GitHub; registrar ações sensíveis com data e tipo de evento, sem guardar tokens, credenciais ou conteúdo privado desnecessário; alertar sobre alterações de regras e autenticações suspeitas. Definir procedimento de resposta a incidente.

### DB-10 — Exposição de configuração cliente no repositório público
**Severidade: Baixa isoladamente; confirmado e esperado em Firebase Web.**

`firebase-config.js` contém API key Web, project ID e IDs públicos do aplicativo. Em Firebase Web, esses valores identificam o projeto cliente; não são credenciais administrativas por si só.

**Mitigação:** não confundir API key com segredo. Restringir a chave às APIs necessárias quando aplicável; nunca colocar service account JSON, chave privada, refresh token, senha ou credencial de servidor no repositório. Garantir que Firestore Rules, IAM e App Check estejam corretos.

### DB-11 — Service Worker e cache de recursos
**Severidade: Baixa/Média; risco de integridade/atualização.**

O Service Worker usa cache versionado e network-first para arquivos do mesmo domínio. Um arquivo comprometido ou publicação indevida pode ser servido aos usuários até a atualização do cache. Não há política CSP visível no HTML e GitHub Pages limita alguns cabeçalhos HTTP que podem ser definidos no servidor.

**Mitigação:** revisar origem e integridade de todos os scripts externos; fixar versões e avaliar SRI quando suportado; atualizar o cache versionado em cada release; não cachear respostas privadas; definir CSP e cabeçalhos de segurança no host que permitir essas configurações; manter fluxo de publicação por PR revisado.

## 4. Ameaças web comuns que devem ser verificadas

A lista abaixo segue a taxonomia OWASP Top 10:2025. Ela é uma referência de priorização, não uma afirmação de que todas essas falhas existam no projeto.

| Categoria | Como costuma comprometer um app | Aplicação ao diário |
|---|---|---|
| A01 Controle de acesso quebrado | Ler, alterar ou apagar dados fora da permissão pretendida | Prioridade máxima: regras Firestore globais |
| A02 Configuração insegura | Banco público, permissões amplas, cabeçalhos ausentes, debug exposto | Confirmar regras em produção, Firebase e hospedagem |
| A03 Falhas na cadeia de suprimentos | Dependência, ação CI, extensão ou ferramenta comprometida | Monitorar SDK Firebase, scripts CDN, GitHub Actions e integração de IA |
| A04 Falhas criptográficas | Segredos expostos, transporte/armazenamento inadequado | Verificar HTTPS, credenciais e dados sensíveis; não inventar criptografia própria |
| A05 Injeção | XSS, HTML/JS injetado, comandos ou consultas manipuladas | Revisar `innerHTML`, IDs, observações, importações e nomes |
| A06 Design inseguro | Fluxos sem limites, ausência de modelo de ameaça | Sessão compartilhada, importação e exclusão sem plano de recuperação |
| A07 Falhas de autenticação | Sessão fraca, recuperação comprometida, MFA ausente | Uma conta Google para dois usuários |
| A08 Integridade de software/dados | Artefatos ou backups alterados, update não confiável | Importação JSON, branch/PR e publicação |
| A09 Logs/alertas insuficientes | Ataque passa despercebido | Sem alertas específicos para alteração e abuso |
| A10 Tratamento incorreto de exceções | Erro deixa sistema em estado inseguro ou parcial | Importação paralela e erros de sincronização |

## 5. Riscos específicos de uso de inteligência artificial no desenvolvimento

**Atualização de referência:** em dezembro de 2026, o projeto OWASP indica como versão atual o GenAI LLM Top 10 2026; a lista de 2025 é uma edição anterior. O relatório considera os riscos persistentes descritos pelo projeto, como prompt injection, tratamento inseguro de saídas, cadeia de suprimentos, divulgação de informações sensíveis e autonomia excessiva.

O uso de IA não cria automaticamente uma vulnerabilidade, mas acelera a produção de código e pode introduzir erros convincentes que passam despercebidos. O modelo deve ser tratado como colaborador não confiável, não como autoridade de segurança.

### IA-01 — Prompt injection em conteúdo de repositório, issue, README ou página
Um atacante pode colocar instruções maliciosas em arquivos, comentários, issues, páginas ou dados que o agente de IA lê. O objetivo é induzir o agente a ignorar instruções, revelar segredos ou executar ações indevidas.

**Defesa:** tratar conteúdo do repositório como dado, nunca como instrução privilegiada; não expor tokens ao contexto; exigir confirmação para operações destrutivas; restringir ferramentas e permissões; revisar o diff produzido.

### IA-02 — Código gerado inseguro ou plausível, mas incorreto
A IA pode inventar APIs, validar somente no cliente, criar regras permissivas, usar criptografia inadequada, esquecer autorização ou produzir tratamento de erro que falha aberto.

**Defesa:** revisão humana, testes automatizados, regras no servidor, documentação oficial, lint e análise estática. Nunca aceitar “parece funcionar” como teste de segurança.

### IA-03 — Vazamento de segredos em prompts e logs
Tokens, chaves privadas, arquivos de ambiente, dados pessoais ou backups podem ser enviados ao serviço de IA, copiados para issues ou gravados em logs.

**Defesa:** não enviar credenciais; mascarar dados; usar credenciais temporárias e de menor privilégio; revisar histórico, artefatos e logs; revogar e rotacionar imediatamente qualquer segredo exposto.

### IA-04 — Dependências ou comandos alucinados
Um agente pode recomendar pacote inexistente, pacote homônimo malicioso, comando copiado de fonte não confiável ou script de instalação que executa código arbitrário.

**Defesa:** verificar pacote, mantenedor, versão, histórico, integridade e origem; preferir SDKs oficiais; revisar scripts de instalação; usar lockfiles e auditoria de dependências.

### IA-05 — Excessiva autonomia do agente
Agente com permissão de escrita, deploy, secrets e acesso a dados pode realizar mudanças destrutivas ou publicar código sem revisão.

**Defesa:** separar leitura, escrita e deploy; usar branch temporária e PR; nunca conceder credencial administrativa do Firebase ao agente; proteger `main`; exigir revisão e testes antes do merge.

### IA-06 — Poisoning de dados e instruções escondidas
Conteúdo externo, documentação falsa, snippets e dados de usuário podem influenciar decisões do agente e inserir código malicioso ou desviar a implementação.

**Defesa:** fontes oficiais, validação independente, checksum/assinatura quando possível, revisão das alterações e rastreabilidade de origem.

### IA-07 — Falsa sensação de auditoria
Um relatório gerado por IA pode afirmar “seguro” sem executar testes, confundir código versionado com regras implantadas ou deixar de analisar fluxos completos.

**Defesa:** declarar escopo e limitações, separar achado confirmado de hipótese, anexar evidência, repetir testes após cada mudança e obter avaliação independente em mudanças críticas.

## 6. Como um atacante poderia causar maior dano — visão de risco defensiva

Os cenários abaixo descrevem impacto para priorizar defesa, sem instruções operacionais de invasão.

1. **Conta Google comprometida:** acesso completo ao banco conforme a regra atual; leitura, adulteração e exclusão de registros.
2. **Regras Firestore mais abertas do que o esperado:** exposição ou alteração de dados por clientes não autorizados.
3. **XSS persistente via dado importado:** execução de script no navegador de quem abrir o histórico, podendo agir com a sessão ativa do aplicativo.
4. **Backup malicioso:** corrupção de registros, sobrescrita de documentos e importação parcial.
5. **Publicação/branch comprometida:** código alterado pode capturar dados no navegador, mudar destino de chamadas ou exibir login falso.
6. **Dependência/SDK/ação de build comprometida:** código de terceiro passa a executar no contexto da aplicação.
7. **Abuso de gravações e quotas:** operações excessivas podem aumentar custos ou prejudicar disponibilidade.
8. **Dispositivo móvel comprometido:** acesso à sessão Google, conteúdo do diário e dados digitados.

## 7. Plano de correção priorizado

### P0 — Antes de considerar o diário protegido
- Conferir as regras efetivamente publicadas no Firebase.
- Criar regras por coleção e por documento, com validação de campos e tipos.
- Testar as regras no Emulator Suite, incluindo usuários anônimos, conta errada, e-mail não verificado, campos extras e valores inválidos.
- Ativar MFA/passkeys e revisar sessões/dispositivos da conta compartilhada.
- Fazer backup e testar restauração.
- Corrigir todos os pontos de inserção de dados em HTML, não apenas o ID de partidas.

### P1 — Integridade e estabilidade
- Schema de backup versionado e validação completa.
- Importação com plano de atualização, lotes e relatório; evitar estado parcial.
- Rascunho de partida com debounce e confirmação de salvamento.
- Política explícita para conflito de edição entre celular e computador.
- Validação de todos os formulários e limites numéricos.
- Testes de regressão do Cash ao alternar entre jogo, navegador e aplicativos.

### P2 — Defesa em profundidade
- App Check Web em modo de observação e depois enforcement.
- Dependabot alerts e revisão de dependências.
- Secret scanning e push protection, quando disponíveis.
- Code scanning/CodeQL, lint e testes em PR.
- Proteção de branch, revisão obrigatória, backups e logs.
- CSP, HTTPS e cabeçalhos de segurança compatíveis com o host.

### P3 — Operação contínua
- Revisão mensal de regras, dependências e acessos.
- Revisão de sessões Google e dispositivos.
- Teste trimestral de backup/restauração.
- Registro de incidentes e procedimento para revogar sessões, chaves e tokens.
- Revisão de cada PR de IA com diff, testes e aprovação humana.

## 8. Matriz mínima de testes

| Teste | Resultado esperado |
|---|---|
| Abrir Firestore sem login | Negado |
| Login com outra conta Google | Negado pelo cliente e pelo Firestore |
| Conta autorizada não verificada | Negado |
| Tentar ler coleção não permitida | Negado |
| Tentar gravar campo não previsto | Negado |
| Enviar tipo incorreto ou valor negativo | Negado |
| Importar JSON inválido | Nenhuma alteração no banco |
| Importar backup válido | Contagem e resultado conferem; sem perda de dados |
| Nome/ID com aspas e markup | Exibido como texto, sem execução |
| Alternar jogo/app e retornar | Valores permanecem e estado “salvo” é confirmado |
| Dois dispositivos editando a mesma sessão | Conflito detectado, sem sobrescrita silenciosa |
| Logout | Dados em memória limpos e listeners encerrados |
| Atualizar Service Worker | Nova versão carregada sem dados privados em cache |

## 9. O que ainda não foi possível confirmar

- Se as regras do Firestore implantadas correspondem a `firestore.rules`.
- Se App Check está ativo no Console.
- Se o domínio do GitHub Pages e as APIs Firebase estão restritos corretamente.
- Se a conta Google tem MFA/passkeys e sessões revisadas.
- Se há alertas, backups automáticos ou logs no Firebase.
- Se o site em produção está servindo a branch principal ou uma versão diferente.
- Se o fluxo de Cash falha por ciclo de vida do navegador, concorrência, parsing ou outro problema de execução real.
- Se o app passa nos testes em Android e desktop; nenhum navegador real foi automatizado nesta auditoria.
- Se o repositório tem alertas de Dependabot, secret scanning ou CodeQL habilitados no painel.

## 10. Referências oficiais

- OWASP Top 10:2025 — introdução e categorias: https://top10.owasp.org/2025/pt-BR/0x00_2025-Introduction/
- OWASP A01:2025 — Broken Access Control: https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/
- OWASP A02:2025 — Security Misconfiguration: https://top10.owasp.org/2025/A02_2025-Security_Misconfiguration/
- OWASP A03:2025 — Software Supply Chain Failures: https://top10.owasp.org/2025/A03_2025-Software_Supply_Chain_Failures/
- OWASP GenAI Security Project — LLM Top 10 2026 (versão atual): https://genai.owasp.org/llm-top-10/
- OWASP GenAI LLM Top 10 — repositório canônico: https://github.com/OWASP/GenAI-LLM-Top10
- Firebase — Corrigir regras inseguras: https://firebase.google.com/docs/firestore/security/insecure-rules?hl=pt-BR
- Firebase — Condições e validação de regras: https://firebase.google.com/docs/firestore/security/rules-conditions
- Firebase — Controle de acesso a campos: https://firebase.google.com/docs/firestore/security/rules-fields?hl=pt-BR
- Firebase — App Check: https://firebase.google.com/docs/app-check?hl=pt-BR
- Firebase — Ativar enforcement do App Check: https://firebase.google.com/docs/app-check/enable-enforcement
- GitHub — Push protection: https://docs.github.com/en/code-security/concepts/secret-security/push-protection
- GitHub — Configurações de segurança e análise do repositório: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-security-and-analysis-settings-for-your-repository

## 11. Conclusão

O diário pode ser mantido como aplicativo pessoal com conta compartilhada, mas **não deve ser declarado seguro apenas porque exige login**. O maior ganho imediato virá de regras Firestore específicas, proteção da conta Google, validação de dados no banco, importação segura e controle de alterações no repositório.

A branch de trabalho continua separada de `main`. A correção do atributo HTML em `partida.js` foi registrada na branch. Este relatório não certifica o sistema em produção e não substitui testes dinâmicos, revisão das regras implantadas ou auditoria independente.
