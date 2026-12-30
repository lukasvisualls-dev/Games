# FORTZONE 2.9.0 — Equipamentos e transporte

Esta versão parte do pacote oficial 2.8.5, conferido pelo SHA-256 do catálogo anterior. O jogo, o mapa Costa Boreal (32 × 32 km) e os outros modos existentes continuam preservados.

## Controles padrão
- Tanque: F para entrar na direção ou G de passageiro; WASD; clique esquerdo dispara o canhão; F para sair parado.
- Jato: F, W para ganhar velocidade, seta para cima para decolar/subir, A/D para virar, seta para baixo para descer e S/Espaço para desacelerar. F em voo ejeta e abre o paraquedas; em solo, F com o veículo parado permite sair.
- Trem: G ou F para embarcar quando estiver parado na estação. Sem motorista; saída F na estação seguinte. O mapa tático M mostra trilhos, estações e posição do trem.
- Treinamento: F6 garagem norte, F7 arsenal sul, F8 área de equipamentos e veículos especiais. Os controles podem ser personalizados nas configurações.
- Inventário: cada célula de carga corresponde a 10 unidades. Os dois espaços de armas não contam para a capacidade da mochila.

| Nível | Colete (durabilidade / proteção) | Capacete (durabilidade / proteção) | Mochila (unidades) |
|---|---|---|---|
| 1 | 200 / 30% | 80 / 30% | 170 |
| 2 | 220 / 40% | 150 / 40% | 220 |
| 3 | 250 / 55% | 230 / 55% | 270 |

A armadura protege até a durabilidade restante e perde durabilidade pelo dano bruto recebido; o capacete protege a cabeça, o colete protege os demais impactos. O indicador de durabilidade representa o estado de proteção do equipamento. Os encaixes acompanham os ossos do personagem; desativados na primeira pessoa para não bloquear a câmera.

## Implementação
- 14 modelos GLB derivados exclusivamente dos arquivos enviados pelo responsável pelo projeto, armazenados em `assets/field-kit`. Os USDZ foram convertidos e os modelos/texturas otimizados. A porta da variante de edifício foi aberta, com piso e colisões próprias.
- Até 60 casas adicionais em 12 pequenos bairros, com loot interno. O mapa preserva a extensão original de 32 × 32 km.
- Três tanques e três jatos em pontos específicos; área de teste separada em treinamento. Trem autônomo e estações; som direcional sintetizado.
- Compartilhamento de geometria e materiais, trilho renderizado em blocos próximos ao jogador; revisão de protocolo de conteúdo multiplayer (34) para evitar versões incompatíveis.
- As técnicas seguem as orientações aplicáveis das skills de importação GLTF/Three.js, desempenho, level design, inventário e playtest fornecidas pelo usuário. O projeto existente é Web/Three.js, por isso não foi migrado para Godot.

## Créditos e licenças
Modelos de capacetes, coletes, mochilas, granada, jato, tanque, trem e prédio fornecidos pelo proprietário do projeto. A licença original de cada arquivo deve ser mantida e confirmada pelo responsável antes de qualquer redistribuição comercial. Os créditos anteriores permanecem no pacote.
