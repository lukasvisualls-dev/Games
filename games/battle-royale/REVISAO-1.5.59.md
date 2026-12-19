# FORTZONE 1.5.59 — revisão recuperada das capturas

As capturas de 19/12/2026 mostram defeitos da versão instalada anterior e uma
ilustração de acabamento aprovada. A ilustração não é captura do motor.
A lista recuperada contém os seguintes grupos, não uma reconstrução inventada
dos 23 itens numerados originalmente:

- Mãos, punhos e antebraços: transição contínua, dedos/polegares, mãos livres,
  defesa/soco, armas/granadas, luvas com reforços e costuras.
- Roupas: cintura, gola, mangas, bolsos, volume, costuras, dobras e espessura.
- Pernas/botas: proporções, articulações, biqueira, cadarços, solado, contato.
- Operadores masculinos/femininos/bots: vértices, pesos, anatomia, rosto/cabelo,
  aparência em todos os ângulos e poses.
- Sombras e câmera: eliminar círculo, projeção de silhueta, 1ª/3ª pessoa sem cortes.
- Validação: animações, equipamentos, quatro mapas, 75 bots, multiplayer, FPS,
  ZIP/SHA256 e atualização independente no JARVIS Games.

## Implementação candidata
O rig de 120 ossos e malhas de origem permanecem. Mãos em primeira pessoa
continuam com 24 ossos; nenhuma troca de modelo. Camisa/calça derivam da
superfície anatômica contínua, com relevo geométrico de tecido e bolsos
atenuado até zero nas junções, mantendo índices/pesos originais. As botas
mantêm a malha existente, com biqueira arredondada, rigidez na região dos dedos
e acabamento; a sombra usa os ossos do personagem e projeção na direção da
luz, uma geometria pequena e textura compartilhada, não um shadow map completo.
O acabamento ainda é aproximação procedural; não é equivalente fotográfico
à ilustração. A validação inclui costuras em diferentes roupas e posturas,
renderização WebGL, treinamento real e regressões anteriores.

## Distribuição
A branch é candidata, não release. Não altera o desktop JARVIS nem outros jogos.
O passe gratuito ainda depende do serviço/autenticação/autoridade de partidas,
como descrito em games/fortzone-season-server/README.md. Não publicar a 1.5.59
definitiva ou avançar os catálogos estáveis antes da validação visual e das
dependências reais do passe. O multiplayer P2P direto não constitui autoridade
independente de XP permanente.
