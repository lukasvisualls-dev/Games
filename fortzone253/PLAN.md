# FORTZONE 2.5.3 — atualização de sistemas
Base de distribuição: release fortzone-2.5.2, SHA256 714246dc45de3ebbbbc4e935846bf81e8a227fe23ed4686fcb81a8e03958a096.
O ZIP local 2.5.0 serviu apenas para preparar e testar as alterações por âncoras. O CI aplica à release 2.5.2. Não publicar nesta etapa.
## Critérios de aceite e estado
| Item | Estado nesta etapa | Aceite adicional |
|---|---|---|
| Portas destrutíveis | Código; teste de estado local | Mapa real, portas abertas/fechadas, 2 PCs |
| Penetração | Código arcade para portas, contêineres, painéis marcados e caixas; concreto bloqueia | Conferir mapa e múltiplos impactos |
| Recuo individual | Complementação de presets existentes | Teste visual de cada arma e acessórios |
| Roupas molhadas | Transição gradual, cobertura | Conferir todos os modelos e primeira pessoa |
| Física das roupas | Pendente | Rig/tecidos, vento, LOD, sem atravessar corpo |
| Respiração | Código de cansaço nos dois animadores | Conferir corrida, descanso, poses e câmera |
| Sons ambientais 3D | Pássaros, insetos e vento sintetizados no mixer existente | Trovões posicionais e teste estéreo, volumes |
| Pneus furáveis | Já existentes; redução gradual de desempenho | Teste de cada roda e sincronização |
| Danos de carroceria | Pendente | Marcas e deformação limitada por modelo, preservar skins |
| Porta-malas | Pendente | Inventário por veículo, transferência atômica, host, persistência durante partida |
| Rádio | Pendente | Faixas originais/licenciadas gratuitas, estação, opção desligar, volume, créditos |
| Escalada | Já existente | Testar muros, janelas e obstáculos e ajustar regressões |
| Complexos industriais | Fábricas existentes | Novos interiores, máquinas, loot, colisões |
| Bunkers | Minas e passagens existentes | Layout original subterrâneo, entradas, equipamento |
| Trens e ferrovias | Pendente | Trilhos, rota determinística, embarque e colisão, multiplayer |
| Elevadores | Pendente | Acesso entre andares, portas, suporte, sincronia e emergência |
| Clima | Iluminação de raios reforçada, trovoada existente corrigida | Validar neblina, tempestade, interior e transições |
## Processo
1. CI testa o patch contra o ZIP oficial, não altera catálogo.
2. Implementar os itens pendentes na mesma branch; testes específicos por sistema.
3. Testar partida real, treinamento Costa Boreal, inventário, controles, desempenho, conexão em dois PCs, clima e preservação dos saves.
4. Somente após aprovação de todos os 17: gerar ZIP, checksum, release e atualizar catalog-v3.json de forma controlada; verificar GitHub Actions e re-download.
## Licença
Código próprio e reutilização do motor/recursos já presentes. Nenhum download de modelos ou música nesta etapa, nenhum custo de aquisição novo. Novos recursos futuros exigem registro da licença.
