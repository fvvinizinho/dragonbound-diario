# DragonBound Diário · Vini & RD

Painel pessoal compartilhado para registrar partidas, saldos, gastos, desejos e uma biblioteca própria de itens. Aplicação PWA em HTML, CSS e JavaScript, sem etapa de build, com Firebase Authentication e Cloud Firestore.

## Recursos
- Registro de sessões com saldos iniciais/finais, Gold, GP, Cash, eventos e duração.
- Formatação brasileira de valores (ponto como separador de milhar).
- Histórico, resumo por período, exportação CSV e backup JSON.
- Lista de desejos e histórico de gastos.
- Biblioteca compartilhada de itens, categorias, preços, atributos, conjuntos e estado de posse.
- Biblioteca de replays DragonBound: cadastro de links oficiais, vínculo opcional com partidas, edição, remoção e prevenção de duplicatas. Os replays podem ser avulsos e entram no backup JSON. Exportação experimental dos metadados e da sequência de turnos para JSON quando o navegador consegue ler a página do DragonBound; isso não equivale a um vídeo e pode ser bloqueado pela política CORS do site.
- Interface responsiva, tema claro/escuro, navegação por abas e instalação como PWA.

## Configuração
1. Configure o projeto Firebase e preencha `firebase-config.js`.
2. Ative Authentication > Google e autorize o domínio de hospedagem.
3. Crie o Firestore.
4. Publique as regras de `firestore.rules` no Console do Firebase e confirme que o e-mail permitido é o da conta compartilhada de vocês.
5. Publique a aplicação no GitHub Pages ou em outro host estático HTTPS.

**Importante:** as regras do Firestore são a barreira de segurança dos dados. A configuração cliente em `firebase-config.js` não é uma senha administrativa. Não compartilhe credenciais administrativas. A conta Google autorizada é compartilhada por Vini e RD; qualquer pessoa com acesso a essa conta poderá acessar os dados do diário.

## Dados e compatibilidade
As coleções antigas `partidas`, `gastos` e `desejos` são mantidas. A nova coleção `itens` é aditiva. Faça e guarde um backup JSON antes de qualquer importação. A importação valida tamanho, estrutura e IDs e atualiza documentos com IDs iguais; não apaga automaticamente documentos que não constem no backup.

## Cache e funcionamento offline
O cache do app armazena apenas os arquivos estáticos. Os dados do Firestore usam cache em memória nesta versão, para evitar que dados pessoais permaneçam no dispositivo depois do logout. Isso significa que a leitura dos dados depende de conexão ativa; as gravações são enviadas ao Firestore e devem ser confirmadas pela sincronização.

## Segurança e implantação
- A autenticação no cliente rejeita contas diferentes da conta compartilhada configurada.
- As regras do Firestore também exigem autenticação, e-mail exato e e-mail verificado.
- A versão das regras no repositório só passa a valer no Firebase depois de ser publicada manualmente no Console.
- Não foi feita implantação de regras nem configuração de App Check automaticamente.
- A integração de dados não deve ser considerada auditada em produção até testar as regras no Emulator/Rules Playground e conferir as regras efetivamente publicadas no Firebase.

## Testes
Para teste local, sirva a pasta por HTTP (por exemplo, `python -m http.server`) porque os módulos ES e o Service Worker não funcionam corretamente via `file://`. Teste login, duas sessões/dispositivos, criação/edição/exclusão, importação/exportação e retorno à aba do navegador.

## Pesquisa de referência
- [Guia oficial — Stats](https://dragonbound.net/guide/stats)
- [Guia oficial — Avatars](https://dragonbound.net/guide/avatars)
- [Guia oficial — Mobiles](https://dragonbound.net/guide/mobiles)
- [Guia oficial — Shop Screen](https://dragonbound.net/guide/shop)

Os atributos descritos pelo jogo incluem Popularity/Star, Speed/Delay, Attack, Defense, Life, Item Delay, Dig e Shield. As categorias de avatar incluem Head, Body, Glass, Flag, Background, Foreground e Ex-Items. O catálogo pessoal aceita atributos e valores anotados manualmente; não consulta automaticamente o inventário do servidor DragonBound.

## Autoria
Projeto de **Vinicius Fagundes Vasconcelos (vinizinho97)** · [Beacons](https://beacons.ai/fv.vinizinho) · [YouTube](https://youtube.com/@vinizinho97)
