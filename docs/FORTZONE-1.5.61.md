# FORTZONE 1.5.61 · Costa Boreal

A base é o pacote `fortzone-1.5.60`, com quatro mapas e Rivais para dois participantes. A nova ilha tem geografia, localidades e edificações próprias. Os outros quatro mapas continuam disponíveis.

## Atualização no JARVIS

Quando o catálogo oferecer a versão 1.5.61, abra **Jarvis Games → Seus jogos → FORTZONE → Atualizar**. Mantenha a instalação existente e atualize nos dois PCs para jogar Rivais. Confira a versão no lobby após o download. Se a oferta demorar, reabra a seção de jogos. O menu do mapa mantém os quatro cenários anteriores e inclui Costa Boreal.

O aplicativo recebe os comandos personalizados, volume, estatísticas e perfil do jogo em disco. A câmera e a sensibilidade ficam no armazenamento do navegador local. O jogo recupera essas preferências de perfis anteriores. Se a rota de progresso ficar indisponível, a cópia local continua ativa. Em caso de resposta HTTP 404 as novas tentativas de gravar em disco aguardam um minuto.

## Como testar

1. Abra o [fluxo de validação](https://github.com/lukasvisualls-dev/Games/actions/workflows/fortzone-1.5.61-visual.yml) na branch `fortzone-1.5.61-visual`. Confira o commit e o resultado. O fluxo exige o pacote oficial de base com a soma conferida. Ele não altera o catálogo.
2. Baixe o artefato `FORTZONE-1.5.61-validado` da execução aprovada. Extraia a camada externa em uma pasta vazia, confirme a soma de `battle-royale.zip` com `SHA256.txt` e extraia o ZIP interno em uma subpasta `battle-package`. Preserve a instalação e os salvamentos do JARVIS.
3. Para o modo local, execute `python -m http.server 8080 --bind 127.0.0.1 --directory battle-package`. Abra [o endereço local](http://127.0.0.1:8080) em um perfil de teste com WebGL habilitado. Convites, carteira e serviços da conta dependem do aplicativo JARVIS.
4. Em **Trocar personagem**, escolha um dos soldados e abra **Rosto e corpo**. Ajuste o perfil, gire a prévia e use **Salvar aparência**. Confira a persistência após recarregar. A configuração fica no dispositivo em `br3d_setup`. O botão **Restaurar** permite reverter a edição antes de salvar.
5. Em **Alterar mapa**, selecione **Costa Boreal**. Experimente pousar em Ribeira, entrar pela porta com E, subir as escadas, recolher itens com F, abrir o inventário com Tab e trocar de câmera com V. Com a mira equipada na arma compatível, teste a roda do mouse durante a mira. A frota, o consumo de combustível e os postos seguem o sistema de veículos do jogo.

## Navegação na Costa Boreal

Há 52 veículos em terra e 12 lanchas Maré 520 com dois lugares. No mapa tático, habilite veículos e procure os marcadores azuis. Aproxime-se da lancha a nado. Use E para embarcar, W e S para acelerar ou dar ré, A e D para manobrar e Espaço para frear. Abaixo de 9 km/h, E permite desembarcar. Se o piloto sair, o passageiro assume o controle. A lancha abastece parada a até cinco metros de um ponto de fundeio inicial. Costões, baixios e tabuleiros de pontes impedem a passagem.

A malha da Maré 520 foi criada para o FORTZONE. O casco, o comando e o motor usam malhas compartilhadas por partida. As ondulações são visuais, com verificação de calado em quinze pontos para o movimento. Não há simulação hidrodinâmica completa. As plantas da Poly Haven foram separadas em nove arbustos e seis tipos de capim. Os dois modelos de árvore do arquivo original agora são instanciados individualmente sobre os troncos de colisão.

## Partidas entre amigos

O anfitrião executa a simulação no próprio computador. Os dois computadores precisam de versões compatíveis. O JARVIS faz a sinalização do convite. O jogo recebe os canais WebRTC e sincroniza o mapa do anfitrião, aparência dos jogadores, portas, itens, veículo e estado de partida. A versão de desenvolvimento usa o protocolo de conteúdo 16.

A validação automatizada liga dois clientes Chromium locais, descarta pacotes e interrompe o tráfego temporariamente. Testar também em dois PCs físicos com redes diferentes, primeiro com A convidando B e depois com B convidando A. Confirmar o carregamento dos dois lados, o mesmo mapa, movimento, coleta, entrada no carro, reconexão, fim da partida e novo convite. Em caso de falha, anotar horário, versão do JARVIS e do jogo, fase e mensagem dos dois lados. Não publicar dados pessoais ou informações privadas de conexão nos relatórios.

## Arte e licenciamento

- [Manifesto de Costa Boreal](../scripts/costa-lock.json) com URLs, autores, identificação dos originais, conversões, tamanhos e SHA-256. O pacote inclui uma cópia em `assets/costa/credits.json`. São 12 modelos GLB e sete superfícies com cor, normal e rugosidade em 1K, sob [CC0 da Poly Haven](https://polyhaven.com/license). Custo de aquisição dos novos arquivos de arte de R$ 0,00.
- Os créditos do jogo base são preservados. O tecido gerado no jogo usa um mapa de 1.024 × 1.024 para a jaqueta e outro de 1.024 × 2.048 para a calça. A árvore de 00amza mantém a atribuição CC BY 4.0 em `assets/credits.json`. As bases anatômicas MakeHuman usam CC0, com as fontes em `assets/fortzone-human/LICENSE.txt`. As referências visuais dos pacotes de planejamento e os recursos proprietários de outros jogos não entram na distribuição.
- Para reconstruir os novos arquivos a partir das fontes, use Python 3 e Pillow com `python scripts/import-costa.py --all`. O fluxo confere os 33 arquivos contra o manifesto antes de incluí-los. Arquivos adicionais baixados na pesquisa ficam fora da compilação. Uma divergência de hash exige revisão da fonte antes de alterar o manifesto.

## Validação técnica

O [workflow](../.github/workflows/fortzone-1.5.61-visual.yml) contém as etapas reproduzíveis de montagem e regressão. Execute os comandos na raiz do repositório depois de montar o pacote. Para os testes WebGL utilize Node 22, Playwright e Chromium conforme o fluxo.

```bash
node scripts/test-fortzone-expressions-61.cjs battle-package
node scripts/test-fortzone-coast-61.cjs battle-package
FZ_MAP=costa node scripts/test-fortzone-p2p-60.mjs battle-package
node scripts/test-fortzone-p2p-60.mjs battle-package
```

O teste de Costa Boreal usa uma pasta temporária com os quatro campos aceitos pelo servidor de progresso do Desktop. Verifica perfil antigo, gravação, restauração de uma cópia mais recente, resposta HTTP 404 e recuperação da cópia local. O teste de expressões informa mediana e percentil 95 de 24 edições após aquecimento, com os dois modelos. Ele também verifica o reaproveitamento da geometria, os pesos, o descarte das malhas e as junções das botas. Os tempos medem o cálculo das malhas na CPU. O teste do mapa registra a geração, triângulos e chamadas de desenho por cena. Uma amostra curta em terceira pessoa mede 12 intervalos de quadro, memória aproximada do JavaScript quando disponível e recursos do renderizador por software. As capturas com câmera de inspeção, as câmeras da partida e os retratos estão nos artefatos da execução. Medir FPS, tempo de quadro, memória de vídeo e carregamento em computadores reais antes de definir a qualidade de entrega.

## Escopo ainda aberto

- Ampliar diversidade de interiores e edifícios, vegetação, veículos, física, armas virtuais e acessórios. A frota atual ainda inclui modelos estilizados. Ainda faltam motos e ajustes de física e acabamento dos veículos.
- Refinar pele, cabelo, tecidos, roupas sobrepostas, interação corporal, sujeira e efeitos físicos. Os 30 controles atuais não representam um editor anatômico irrestrito.
- Completar os materiais 2K e 4K seletivos, a biblioteca de gravações e a mixagem espacial. Os novos efeitos sintetizados de passos, portas e mar não representam a meta de 1.250 sons. A meta de 450 objetos distintos também segue pendente.
- Validar convites e estabilidade no JARVIS Desktop, redes externas e hardware real. Manter o passe gratuito fora desta revisão até haver serviço autenticado e autorização para ativá-lo.

