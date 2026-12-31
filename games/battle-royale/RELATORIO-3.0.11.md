# FORTZONE 3.0.11 — relatório técnico
Atualização incremental sobre FORTZONE 3.0.10; o projeto e os recursos existentes foram preservados.

## Sistemas e correções
- Estradas: deduplicação de segmentos, recorte da união geométrica em cruzamentos, UV e altura coerentes com o pavimento; correção de conflitos de profundidade.
- Terreno: cada mapa regional usa sua extensão real, com grade compartilhada de renderização/altura física e índices de setores sem colisões de chave. Clima de uma única fase não produz mais NaN na exposição; grade de relevo é renovada ao mudar o mapa.
- Casas: fachadas existentes e mobiliário procedural ampliado (camas, TVs, geladeiras, fogões, sanitários, pias, luminárias, tapetes e modelos de mobiliário), verificação espacial, corredor livre e móveis destrutíveis nos módulos territoriais.
- IA: população padrão aumentada em cerca de 25%, até 110 configuráveis, distribuição de pousos por setores e pontos de saque, aproximação de parte dos bots da área frequentada; cadência por distância, decisões por perfis, cobertura, saques, reação, direção e pilotagem com as regras físicas do jogo.
- Veículos: tanque, jato, avião e helicóptero pilotáveis; mira, ataques, danos, destruição e áreas de decolagem. Rotação de rotor e sistema de voo; pista industrial reservada para a aeronave existente.
- Guerra Territorial A vs. B: mapa exclusivo de 640 m, 20 integrantes por equipe, dois postos, oito casas, barricadas e dois conjuntos de seis veículos (3 tanques, 2 jatos, 1 helicóptero). Captura contestável, alertas, minimapa, indicadores de vagas e vida, respawn de infantaria e de veículos somente após destruição, temporizador e área livre, registro de vitória e recomeço.
- Dano estrutural exclusivo da Guerra Territorial: partes com vida, portas e vãos reais, paredes, telhados, janelas, barreiras e mobiliário, remoção dos respectivos colisores, atualização das rotas e fragmentos reaproveitados; reconstrução no reinício.
- Desempenho: instâncias, setores, frustum/distance culling, visibilidade de baús/saques, níveis de detalhe, consultas de colisão e navegação por índice espacial, temporização de IA, reaproveitamento de fragmentos e modelos.
- Removidos laboratório e teclas de desenvolvedor, trapaças e teleportes de teste. O modo de treinamento e ajustes normais permanecem.
- Modelos fornecidos: kit médico, Smoke, RPG e helicóptero integrados no carregamento, uso, chão e interface quando aplicável. O usuário autorizou manter o avião já existente, agora pilotável.

## Validação automatizada
- Commit de código validado: `4581425dce6c45c0da34672b6ff7ef8c297e8457`. [Execução do GitHub Actions](https://github.com/lukasvisualls-dev/Games/actions/runs/52945753160): 11/11 grupos aprovados, sem falhas. 14/14 testes unitários.
- Sete mapas com inicialização do jogo real e renderização não vazia: Costa, Cidade, Deserto, Industrial, Glacial, Ilhas e Guerra Territorial.
- Treze modos anteriores inicializados sem erro: dupla, esquadrão, hardcore, noturno, equipes, FFA, armas, sniper, pistolas, veículos, sobrevivência, terra e extração; modo clássico verificado nos seis mapas anteriores.
- Verificações geométricas: união dos cruzamentos e segmentos sobrepostos, mobiliário sem interseção e com corredor central, colisores e posicionamentos, distribuição de bots e ausência do laboratório no jogo.
- Guerra Territorial: 20 integrantes por equipe e os 12 veículos corretos (6 por equipe); entrada/movimento do tanque, destruição e eliminação do ocupante, espera, bloqueio da vaga ocupada e substituição no mesmo slot; conquista, contestação e restauração. Helicóptero e jato decolaram, dispararam, pousaram e permitiram a saída do piloto.
- Equipamentos: coleta, cura, granada lançada e fumaça ativa, munição e recarga do RPG, projétil e miniaturas dos modelos reais. Avião existente: decolagem, pouso sem destruição e saída do piloto, após corrigir a geração tardia de galpão na trajetória.
- Renderização territorial: 1.029 chamadas no quadro medido em ambiente CI (comparação com 75.191 chamadas durante a medição anterior às otimizações; cenas e condições de jogo não são uma medição idêntica de FPS). Costa: 228 chamadas no quadro amostrado; terrenos dos sete mapas renderizados em 1.024 setores.

## Escopo e limitações de verificação
O ambiente de CI utiliza Chromium/WebGL por software e resolução reduzida. A quantidade de chamadas de renderização é uma medida do trabalho gráfico do teste, não uma garantia de FPS em computador real. Os testes funcionais exercitam mecanismos e estados de partida, e a compatibilidade dos modos é verificada por inicialização e renderização; não equivalem a inspeção manual de cada objeto, cada possível rota ou cada combinação de configuração gráfica, nem a uma sessão de rede com dois JARVIS reais.

## Arquivos
- Modificado: `games/battle-royale/LEIA-ME-TESTES.md`
- Criado: `games/battle-royale/RELEASE-NOTES-3.0.11.md`
- Criado: `games/battle-royale/assets/fortzone311/hind_attack_helicopter.glb`
- Criado: `games/battle-royale/assets/fortzone311/pubg_mobile_smoke_grenade.glb`
- Criado: `games/battle-royale/assets/fortzone311/rpg-7.glb`
- Criado: `games/battle-royale/assets/fortzone311/soviet_medical_kit.glb`
- Modificado: `games/battle-royale/battle-events.js`
- Modificado: `games/battle-royale/battle-lobby.js`
- Modificado: `games/battle-royale/battle-tactical-map.js`
- Modificado: `games/battle-royale/battle-vehicles.js`
- Modificado: `games/battle-royale/bots.js`
- Modificado: `games/battle-royale/build.js`
- Modificado: `games/battle-royale/costa-camp.js`
- Modificado: `games/battle-royale/expedition.js`
- Modificado: `games/battle-royale/field-kit.js`
- Modificado: `games/battle-royale/fortzone-coast.js`
- Modificado: `games/battle-royale/fx300.js`
- Modificado: `games/battle-royale/fz2-bosque.js`
- Modificado: `games/battle-royale/fz2-bots.js`
- Modificado: `games/battle-royale/fz2-combat.js`
- Modificado: `games/battle-royale/fz2-destroy.js`
- Modificado: `games/battle-royale/fz2-hud.js`
- Modificado: `games/battle-royale/fz2-maps.js`
- Modificado: `games/battle-royale/fz2-modes.js`
- Modificado: `games/battle-royale/fz2-render.js`
- Modificado: `games/battle-royale/fz2-terrain.js`
- Criado: `games/battle-royale/fz311-assets.js`
- Criado: `games/battle-royale/fz311-systems.js`
- Criado: `games/battle-royale/fz311-war.js`
- Modificado: `games/battle-royale/game.js`
- Modificado: `games/battle-royale/index.html`
- Modificado: `games/battle-royale/jarvis-progress.js`
- Removido: `games/battle-royale/lab308.js`
- Modificado: `games/battle-royale/menu.js`
- Modificado: `games/battle-royale/style.css`
- Criado: `games/battle-royale/tests/fz311-browser.cjs`
- Criado: `games/battle-royale/tests/fz311-extra.cjs`
- Criado: `games/battle-royale/tests/fz311.test.cjs`
- Modificado: `games/battle-royale/weapons.js`
- Criado: `games/battle-royale/RELATORIO-3.0.11.md` (este relatório).
- Modificado: `catalog-v3.json` (entrada FORTZONE; outros jogos preservados).

## Modelos enviados — atribuição CC BY 4.0

Os quatro arquivos são mantidos sem alterações em `assets/fortzone311/`. A licença informada abaixo provém dos metadados do próprio GLB. O código aplica uma transformação no carregamento (escala, centrar e rotação), não modifica a malha original.

- `soviet_medical_kit.glb` — Soviet medical kit, GoldGryphon — https://sketchfab.com/3d-models/soviet-medical-kit-d029c6fb447444eea273eeb382e48f03
- `pubg_mobile_smoke_grenade.glb` — PUBG Mobile Smoke Grenade, Rex — https://sketchfab.com/3d-models/pubg-mobile-smoke-grenade-1d884d6b55744258a222c3ac574227f1
- `rpg-7.glb` — RPG-7, paolinorenzo — https://sketchfab.com/3d-models/rpg-7-6c8683f0dbc04d75b610a2e656e639a8
- `hind_attack_helicopter.glb` — Hind Attack Helicopter, Ashley Aslett — https://sketchfab.com/3d-models/hind-attack-helicopter-bb65bdfde2c54007a52dfbe1d91d930d

Licença declarada nos arquivos: https://creativecommons.org/licenses/by/4.0/

