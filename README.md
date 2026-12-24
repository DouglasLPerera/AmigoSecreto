# Amigo Secreto

Jogo de Natal para a família: o computador mostra a mesa e os celulares, no mesmo Wi-Fi, respondem pelo QR code.

## Como usar em um PC com Windows

1. Instale o [Python](https://www.python.org/downloads/) (3.8 ou mais novo) e marque **Add python.exe to PATH** na instalação.
2. Baixe o jogo: botão **Code > Download ZIP** e extraia a pasta, ou use `git clone`.
3. Abra `Jogar.bat` e deixe a janela preta aberta durante a partida.
4. Se o Windows perguntar sobre o firewall, permita o acesso.

Não é preciso instalar mais nada, e o jogo funciona sem internet.

## O celular não abre a página?

- Confira se ele está no mesmo Wi-Fi do computador, e não na rede de visitantes.
- Execute `Liberar celulares.bat`, que libera a porta 8123 apenas para a rede local.

## A partida salva

O andamento fica em `partida.json`, só no computador do jogo. Ele contém as respostas secretas e não vai para o GitHub.

## Créditos

QR code: [Segno](https://github.com/heuer/segno) (BSD). Fonte: Bricolage Grotesque (SIL OFL 1.1).
