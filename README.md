# Diário DragonBound

PWA (HTML, CSS e JavaScript, sem build) para Vini e RD registrarem partidas de [DragonBound](https://dragonbound.net), gastos com avatares e lista de desejos, com dados compartilhados via Firebase (Cloud Firestore, plano Spark).

## Configuração
1. Crie um projeto no [Firebase Console](https://console.firebase.google.com) e um app Web; cole a config em `firebase-config.js`.
2. Ative **Authentication > Google** e adicione seu domínio do GitHub Pages em *Domínios autorizados*.
3. Crie o **Firestore** e publique o conteúdo de `firestore.rules` (libera só `44ideias@gmail.com`).
4. Publique no GitHub Pages (Settings > Pages > branch `main`, pasta raiz).

Para testar localmente use um servidor estático (ex.: `python -m http.server`), pois o app usa módulos ES.

## Cálculo
`Gold farmado = saldo final − saldo inicial + gastos da sessão + perdas por morte` (o jogo já desconta as mortes; o app só registra). Regras de perda editáveis na aba Sobre.

## Autoria
Projeto de **Vinicius Fagundes Vasconcelos (vinizinho97)** · [Beacons](https://beacons.ai/fv.vinizinho) · [YouTube](https://youtube.com/@vinizinho97)
