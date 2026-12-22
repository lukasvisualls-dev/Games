# FORTZONE 1.5.74 RC1 — relatório de correções

Candidata independente baseada na 1.5.73 (commit 27ebcc15527597fa3765a1c8db4d52a35be77440), para reteste dos vídeos de 22/12/2026. Não é a release oficial.

## Alterações

- Movimento: cadência suavizada, largura de passo e balanço dos braços reduzidos, pés mantidos em apoio, crouch por blend, recuperação e postura deitada mais próximas do solo.
- Inclinação Q/E: amplitude do tronco e câmera reduzida; bloqueio por paredes e outros colliders antes de inclinar; animação contínua.
- Escalada: transferência para o topo antecipada, flexão progressiva e extensão dos pés, apoio das mãos preservado. Não altera física de vault dos quatro antigos.
- Postura armada: ajuste de dedos, balanço de arma e alcance da coleta; verificação de 44 armas nas duas variantes e mãos FPP.
- Calçados: removida sobreposição rígida nos novos modelos; superfície articulada original com detalhes PBR, preservando as opções cosméticas. Cabelo/rosto e malhas originais preservados.
- Bots: representação completa a 145–165 m com histerese, proxy humano mantido fora dessa distância, postura deitada no proxy, etiquetas menores. Sem troca dos quatro modelos.
- Compatibilidade: protocolo de conteúdo 26; ambas as instalações devem usar RC1. O banco CC0, texturas/arquivos dos operadores e controlador antigo são byte a byte iguais à 1.5.73.

## Testes

- node --check em todos os JS: OK.
- test-kiq: 2 variantes, 35 clips, 8 direções e quatro velocidades; contato de mãos em seis tipos de obstáculos; OK.
- test-posture-73: água, repouso, mergulho, salto, rastejo e retorno; OK.
- test-contact-74: inclinação e bloqueio lateral, agachamento, pé e quadril deitado, retomada em ambas as variantes; OK.
- test-ledge-70: vault, subida, teto, carro, queda, pouso bloqueado, obstáculo removido; OK.
- test-arsenal-67 e test-fortzone-movement-63: OK.
- test-costa-72 (Chromium WebGL, base local): 860 escadas, zero falhas no teste e zero veículos bloqueados, 177 garagens, 300 subidas simuladas, 88 checagens de arma, 44 armas, 14 carros, cinco slots e dois gêneros; OK.
- test-swim-73: superfície, mergulho, retorno, fôlego e câmera; OK.
- test-rivals-72: duas instâncias reais locais via convite, 75 bots, ambas variantes, movimentação, posição, postura, dança; OK. Houve dois avisos HTTP 404 no console, sem falha da asserção; a origem não foi determinada.
- Logs completos estão na pasta validation. Capturas WebGL reais de postura agachada e rastejo incluídas.

## Limites antes da release oficial

Ainda requer avaliação visual em movimento pelo jogador, teste em rede entre dois PCs via ponte JARVIS e revisão das demais lacunas: contato em todas as superfícies, transições de escalada irregulares, malhas de roupas/armas e texturas realistas adicionais, som multiplayer e pendências gerais do mapa/inventário não cobertas por esta revisão. A distância de bots pode aumentar o custo de renderização; não foi medida FPS em GPU do jogador. Não afirmar equivalência visual a outro jogo.
