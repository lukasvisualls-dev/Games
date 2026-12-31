# FORTZONE — 3.0.11-dev (candidato, não publicado no catálogo)

Trabalho incremental sobre a versão 3.0.10 do repositório Games. Esta ramificação é destinada à revisão e execução em ambiente 3D antes de mesclar a versão. O catálogo oficial e os pacotes instaláveis continuam intactos.

## Código implementado nesta etapa

- `fz311-systems.js`: parâmetros centrais; deduplicação de segmentos; recorte geométrico do asfalto em interseções com preservação de UV e atenuação das faixas; planejamento determinístico de mobília com AABB; contagem de bots e cadência por distância; máquina de estados de objetivos e veículos.
- `fortzone-coast.js`: integração da superfície sem duplicação nas interseções, profundidade de asfalto, exclusão de vias externas da Costa nos mapas temáticos, uso do sistema de instâncias existente, mobiliário complementar com consulta espacial e reserva de corredor.
- `game.js`, `bots.js`, `fz2-bots.js`, `fz2-modes.js`: aumento de aproximadamente 25% nos bots padrão (limite 110, respeitando regras explícitas e sessão de amigo), escopo da física/IA, RPG e munição, modo territorial com respawn de infantaria, times de tamanhos iguais, objetivo e tomada de decisões, integração a dano estrutural; melhora da precisão de profundidade em terceira pessoa.
- `fz311-assets.js`, `weapons.js`, `jarvis-progress.js`: quatro modelos GLB recebidos pelo usuário, carregados uma vez, normalizados, com geometria e materiais compartilhados; kit médico, smoke e RPG usam modelos no inventário/itens, em lugar de substitutos genéricos.
- `fz311-war.js`, `fz2-maps.js`: mapa exclusivo de 640 m, dois postos, oito casas modulares, barricadas, zonas de pouso e colisor vinculado à peça instanciada; dano e remoção de colisores específicos do modo, reinício pela reconstrução existente do mundo; estado de captura pausado enquanto contestado.
- `field-kit.js`, `battle-vehicles.js`, `expedition.js`: alocação de seis vagas por equipe (3 tanques, 2 jatos, 1 helicóptero), respawn apenas depois da destruição e temporizador, controle de helicóptero, arma de jato, mira de tanque dependente do condutor, lógica experimental de pilotagem por bot.
- `battle-tactical-map.js`, `battle-lobby.js`, `index.html`: integração de objetivos ao minimapa e modo ao menu. O mapa territorial não é exibido na seleção de mapas gerais.
- `fz2-combat.js`: classe semiautomática do lançador e parâmetros de jogabilidade.

## Validação realizada

- Node.js: verificação de sintaxe dos arquivos JavaScript obtidos e modificados.
- `node --test games/battle-royale/tests/fz311.test.cjs`: 10 casos passaram: deduplicação, área de união em interseções, vias separadas, sobreposição completa, layout de móveis, cadência de bots, 12 vagas e respawn, contestação e vitória, exclusão de mortos/veículos/altura, novo estado.
- Modelos: cabeçalhos glTF 2.0, dimensões, contagem de cenas e meshes verificados e hashes Git das quatro entradas conferidos com objetos remotos. Sem compressão ou alteração dos arquivos GLB.
- A rede deste ambiente não permitiu clonar o repositório completo nem baixar o pacote de release para teste de renderização. As verificações acima NÃO constituem teste de jogo integral.

## Pendências obrigatórias antes do lançamento

1. Rodar o jogo completo no navegador/JARVIS com todos os assets e todos os mapas; validar visualmente as vias, pontes, colisões, pisos, culling, sombras, fluidez, câmera, móveis e texturas. Fazer medição de FPS/frame time comparável. Ajustar posições e rotações reais dos quatro modelos, animar rotor e RPG e revisar o comportamento de aeronaves.
2. O novo avião não foi anexado pelo usuário. Preservar o existente até receber o modelo correto. O helicóptero e o RPG foram conectados ao fluxo experimental, ainda sem teste WebGL.
3. Finalizar IA de aeronaves e combate em equipe; cobertura, navegação de obstáculos e novas aberturas em partida real; melhorar tática, desempenho e distribuição em mapas grandes. Testar a compatibilidade de todos os modos, inclusive multiplayer.
4. Validar destruição e reinício em partida; completar portas/janelas, fragmentos com física simplificada, escombros, alertas, indicadores por vaga/respawn no HUD, placar e estatísticas. Completar variedade de móveis (banheiros, TVs, eletrodomésticos, luminárias etc.) e revisar casas especiais. Atualmente apenas mobília e módulos desenhados pelo fluxo territorial têm dano estrutural adicional. Demais modos mantêm o sistema anterior.
5. Confirmar o funcionamento dos novos itens no inventário, armas, recolhimento, recarga, transporte e HUD; testar balanceamento e regressões.
6. Só então criar ZIP, testar instalação, calcular SHA-256/tamanho, criar a release e atualizar os catálogos compatíveis. Não anunciar 3.0.11 como concluída antes disso.

## Modelos enviados — atribuição CC BY 4.0

Os quatro arquivos são mantidos sem alterações em `assets/fortzone311/`. A licença informada abaixo provém dos metadados do próprio GLB. O código aplica uma transformação no carregamento (escala, centrar e rotação), não modifica a malha original.

- `soviet_medical_kit.glb` — Soviet medical kit, GoldGryphon — https://sketchfab.com/3d-models/soviet-medical-kit-d029c6fb447444eea273eeb382e48f03
- `pubg_mobile_smoke_grenade.glb` — PUBG Mobile Smoke Grenade, Rex — https://sketchfab.com/3d-models/pubg-mobile-smoke-grenade-1d884d6b55744258a222c3ac574227f1
- `rpg-7.glb` — RPG-7, paolinorenzo — https://sketchfab.com/3d-models/rpg-7-6c8683f0dbc04d75b610a2e656e639a8
- `hind_attack_helicopter.glb` — Hind Attack Helicopter, Ashley Aslett — https://sketchfab.com/3d-models/hind-attack-helicopter-bb65bdfde2c54007a52dfbe1d91d930d

Licença declarada nos arquivos: https://creativecommons.org/licenses/by/4.0/

## Segunda etapa — revisão de integração

- Foram adicionados 3 testes de integração modular em Node (total 13), cobrindo o mapa real planejado, portas, colisores, exclusividade do dano e simetria dos pontos iniciais.
- O avião de transporte já presente no repositório foi conectado ao sistema de veículos pilotáveis. O último arquivo enviado pelo usuário tem hash idêntico ao helicóptero recebido inicialmente; **não é outro avião**.
- Foram adicionadas aeronaves aos mapas comuns, controles de voo lateral no helicóptero, áudio de motor, pilotagem por IA fora do modo territorial, pouso e comportamento de defesa/ataque no modo de equipe.
- As casas receberam mobiliário modular adicional (geladeira, TV, sanitário, pia, luminária, fogão, cama e tapete) com reserva de circulação e verificação por colisor.
- O mapa de guerra recebeu portas com estado aberto/fechado/destruído, fragmentos com física simples e reaproveitamento de até 72 objetos, invalidação de rotas, proteção contra duplicação e pistas de decolagem independentes.
- O HUD territorial agora exibe equipe, eliminações, cronômetro, barras de captura, alertas de invasão e situação/vida/respawn de cada veículo disponível.
- O GitHub Actions executa os testes com checkout integral e Chromium/WebGL. Não foi instalado nenhum novo fluxo automático permanente de publicação. A publicação será realizada especificamente para a versão validada. Nenhuma versão pública foi promovida sem evidência de testes.

## Terceira etapa
- Removidos os painéis de desenvolvimento F8/F9/F10, código de trapaças, teleportes e laboratório FPS; configurações normais e treinamento permanecem.
- Corrigida a carcaça de veículos militares que impedia o respawn: escombros e colisor expiram antes do tempo de reposição. Não há respawn se a vaga estiver ocupada.
- Integração WebGL separada por mapa para evitar esgotamento de recursos de renderização do Chromium.
