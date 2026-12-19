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

## Implementação visual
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
Por autorização explícita do proprietário, esta versão é uma atualização visual
independente e incremental. O Passe de Temporada Gratuito foi separado na branch
fortzone-season-candidate para posterior implantação de serviço/autenticação
e autoridade de partidas. Não alterar o JARVIS Desktop nem outros jogos.
A publicação deve depender da aprovação dos testes de regressão e integridade
do ZIP; atualizar apenas a entrada battle-royale do catálogo v3 utilizado pelo
JARVIS 2.1.280. A validação automatizada não substitui uma sessão em dois PCs
nem um teste de desempenho com GPU real em todos os mapas.
