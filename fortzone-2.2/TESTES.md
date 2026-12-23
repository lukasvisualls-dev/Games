# Verificação 2.2

- node testes/campo.cjs passou: sintaxe, filtros, loot, passos, skins, roda e navegação.
- node testes/mapas.cjs passou nos seis mapas: coordenadas finitas de casas, loot e colisores (mock de renderização).
- node testes/survival22.cjs passou: regra sem zona, pesca, madeira/pedra, fogueira, comida, roupa, hidratação, abrigo, persistência local e reinício após morte (simulação em objetos de teste).
- node testes/caixas22.cjs passou: caixas por partidas registradas, recompensas únicas, crédito após coleção, persistência e limite.
- Testes de sintaxe JavaScript, integridade do ZIP e disponibilização HTTP local dos scripts, CSS, áudios e novos GLB.
- **Não foi possível abrir uma partida 3D real neste ambiente: Chromium sem binário executável.** Renderização, animações, desempenho, colisões visuais e multiplayer precisam de teste no PC. A versão anterior e os dados de teste históricos permanecem abaixo, não certificam 2.2.

### Roteiro sugerido no PC
1. Abra o lobby em tela cheia e numa janela menor; navegue Vestiário, Arsenal e Garagem; gire e aproxime a prévia.
2. Conclua uma partida, abra Caixas e aplique o acabamento desbloqueado.
3. Selecione Terras do Exílio, explore uma casa, recolha recursos, pesque e construa. Volte ao lobby e inicie o mesmo mapa para continuar.
4. Teste armas, carros, bots e áudio em uma partida normal e em diferentes mapas.

--- 

# Verificação da versão 2.1 Campo

A partir da raiz do pacote, com Node.js recente, execute os dois testes independentes.

- `node testes/campo.cjs` verifica a sintaxe dos scripts carregados e exercita a troca de armas, o zoom, os cosméticos, os filtros de munição, a movimentação, a navegação e o descarte de itens. Usa objetos de teste no lugar de controles físicos e parte do cenário.
- `node testes/mapas.cjs` executa os planos dos seis mapas com substitutos para malhas e serviços gráficos. Verifica se as coordenadas de loot e dimensões dos colisores são finitas. Não detecta sobreposições visuais.
- O servidor Python foi verificado por HTTP local e os WAV foram lidos como PCM.
- Não foi possível executar a suíte 3D no Chromium por falta do navegador no ambiente. A qualidade percebida do som, o equilíbrio dos bots, a renderização, o desempenho e o multiplayer ainda precisam de teste em partida.

## Roteiro de teste no PC

1. Abra o treinamento, equipe duas armas e alterne com a roda. Mire com luneta variável e confira o zoom.
2. Caminhe, corra e recue sobre asfalto e vegetação. Pare, troque a arma e recarregue.
3. Inicie Solo e elimine um bot que já coletou itens. Abra Tab a menos de três metros dos objetos e selecione Itens dos bots.
4. No vestiário teste os novos conjuntos. Em Armas e Carro selecione uma das quatro novas paletas.

---

## Histórico recebido com a versão 2.0

Os resultados abaixo pertencem ao ZIP original e não validam a versão 2.1.

# Relatório de testes

Execução de 2026-12-22, em Linux, Chromium 159.0.8154.112 sem janela e **sem placa de vídeo**.
Resultado: **47 de 47 passaram**, com 0 erros de página.
Depois dessa execução, só o CSS mudou (tamanho da HUD em telas grandes).

O teste abre o jogo real e avança a simulação. Em vários casos ele posiciona personagens e aplica dano direto para chegar logo ao fim da regra. Ele confirma que a regra funciona, não que a partida está equilibrada.

| Teste | Resultado | Detalhe |
|---|---|---|
| abre o jogo e mostra o lobby | passou |  |
| mapa costa | passou | 75 bots, 210484 colisores, 123 baús, 84 veículos |
| mapa deserto | passou | 59 bots, 13052 colisores, 95 baús, 31 veículos |
| mapa cidade | passou | 63 bots, 131204 colisores, 204 baús, 24 veículos |
| mapa glacial | passou | 59 bots, 31951 colisores, 114 baús, 31 veículos |
| mapa ilhas | passou | 59 bots, 13798 colisores, 86 baús, 38 veículos |
| mapa industrial | passou | 23 bots, 2421 colisores, 42 baús, 10 veículos |
| modo classico inicia e roda 15 s | passou |  |
| modo dupla inicia e roda 15 s | passou |  |
| modo esquadrao inicia e roda 15 s | passou |  |
| modo hardcore inicia e roda 15 s | passou |  |
| modo noturno inicia e roda 15 s | passou |  |
| modo equipes inicia e roda 15 s | passou |  |
| modo ffa inicia e roda 15 s | passou |  |
| modo armas inicia e roda 15 s | passou |  |
| modo sniper inicia e roda 15 s | passou |  |
| modo pistolas inicia e roda 15 s | passou |  |
| modo veiculos inicia e roda 15 s | passou |  |
| modo sobrevivencia inicia e roda 15 s | passou |  |
| modo extracao inicia e roda 15 s | passou |  |
| objetivo: mata-mata em equipe chega a 40 | passou | 40 eliminações até a vitória |
| objetivo: todos contra todos chega a 20 | passou | 20 eliminações até a vitória |
| objetivo: corrida das armas termina na faca | passou | 15 eliminações até a vitória |
| objetivo: só sniper chega a 15 | passou | 15 eliminações até a vitória |
| objetivo: só pistolas chega a 20 | passou | 20 eliminações até a vitória |
| objetivo: combate de veículos chega a 12 | passou | 12 eliminações até a vitória |
| objetivo: sobrevivência completa 10 ondas | passou | 10 ondas |
| objetivo: extração com 3 malotes | passou |  |
| battle royale: vitória ao sobrar só o jogador | passou |  |
| battle royale: derrota e reinício | passou | colocação 24 |
| esquadrão: jogador reanima aliado segurando E | passou |  |
| esquadrão: aliado reanima o jogador | passou | em 5 s |
| todas as armas disparam e recarregam | passou | 41 armas |
| cura e escudo | passou | vida 100, escudo 50 |
| subsolo de deserto: anda e sobe a rampa | passou | 4.8 m de profundidade |
| subsolo de cidade: anda e sobe a rampa | passou | 4.6 m de profundidade |
| subsolo de glacial: anda e sobe a rampa | passou | 7.0 m de profundidade |
| subsolo de industrial: anda e sobe a rampa | passou | 4.4 m de profundidade |
| nado em costa | passou | 8.5 m em 3 s |
| nado em cidade | passou | 8.5 m em 3 s |
| nado em ilhas | passou | 8.5 m em 3 s |
| veículos aceleram em todos os mapas | passou | costa 94 m, deserto 75 m, cidade 86 m, glacial 61 m, ilhas 29 m, industrial 68 m |
| zona fecha e causa dano fora dela | passou | raio 468 → 350 m |
| progresso continua após recarregar a página | passou | 17622 XP, também restaurado só do IndexedDB |
| predefinições gráficas trocam sem erro | passou | muitobaixo, baixo, medio, alto, ultra |
| nenhum arquivo do jogo faltando | passou |  |
| funciona sem internet (nenhum pedido externo) | passou |  |

Para repetir: instale o Node.js e, dentro de `testes/`, rode `npm i playwright`, `npx playwright install chromium` e `node testes.cjs`.

## Não testado

- **FPS em placa de vídeo real.** Nenhuma meta de desempenho foi medida. O número de FPS que aparece nas imagens vem do relógio do teste e não vale como medida.
- Windows de verdade e os arquivos `.bat`. O `abrir.py` foi testado em Linux, inclusive com a porta ocupada.
- Edge e Firefox.
- Som ouvido por uma pessoa. Só foi verificado que ele não gera erros.
- **Rivais (multiplayer) na versão 2.0.** O código foi mantido, mas nenhuma partida entre dois jogadores foi feita.
- Uma partida inteira jogada por uma pessoa.

## Limitações conhecidas

- Alguns bots ainda ficam parados. Na última medição, cerca de 9 dos 59 nas Ilhas Perdidas, 3 na Fronteira Glacial e 1 na Cidade Zero.
- Na Costa Boreal, o mapa grande deixa o começo da partida lento, com poucos confrontos.
- Vidros quebrados e carcaças não são sincronizados no Rivais.

## Pedido e ainda não feito

- Personagens novos e personalização completa (cabelo, barba, roupas separadas, máscaras). Os personagens e quase todas as animações são os do RC7.
- Ragdoll, inspeção de arma e recarga cartucho a cartucho.
- Acessórios novos, como laser e quebra-chamas, e equipamento de nível 4.
- Helicópteros, jet skis e quadriciclos.
- Elevadores e destruição de paredes.
- Dividir pilhas de itens arrastando no inventário.
- Músicas e sons gravados. Tudo é sintetizado.
