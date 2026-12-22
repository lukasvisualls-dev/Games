# FORTZONE 1.5.72 · Principal experimental

No Vestiário, escolha **Principal** e depois **Masculino** ou **Feminino**. São as variantes `soldier-kiqm` e `soldier-kiqf` de um espaço. Cada uma guarda seu visual. Uma instalação sem preferência começa no masculino. Um perfil com Caio, Ren, Lia ou Nara mantém a seleção. Os quatro personagens conservam seus IDs, malhas e controlador. A distribuição dos bots continua usando esses quatro modelos.

## Em campo

Use WASD para se deslocar. Segure C para caminhar devagar e Shift para correr em velocidade máxima. Ctrl agacha, X deita e Espaço salta ou transpõe o obstáculo à frente se houver apoio e espaço para sair. Durante a escalada, a arma sai da vista sem sair do inventário. O apoio em veículos só começa com o veículo parado. A subida é cancelada se ele se deslocar. V alterna a câmera. Toque em N para o gesto favorito ou segure N, mova o mouse e solte para escolher um dos sete gestos. Uma atribuição personalizada em C ou N tem precedência.

O convite de Rivais exige as duas instalações atualizadas. O protocolo JARVIS permanece em 1 e a versão interna de conteúdo passa a 24. O anfitrião valida movimento e ações. A rede transmite estado e fase da escalada, postura, coleta, mira, gesto e tempo restante. Cada cliente calcula os ossos localmente. O teste automatizado usa a opção de convite para segunda janela no servidor HTTP local. A ponte nativa de amigos, dois PCs e a rede externa exigem teste separado.

## Origem e créditos

- [KinemIQ v1.0](https://github.com/Kinemiq/free-game-animations/releases/tag/v1.0). Animações da Universal Animation Library de Quaternius, retargeting e exportação por KinemIQ. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). CC0.json registra URL do pacote, versão, autor, licença e SHA256 do ZIP e de cada GLB. As 35 sequências foram convertidas com Blender. O manequim foi inspecionado para o esqueleto de referência. O jogo não depende do estúdio online. O catálogo de 460 itens tem termos variados e não foi incorporado em bloco.
- [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9), © 2020 Microsoft, MIT. Consulte ../operators/LICENSE.txt e ../operators/kiq-lock.json. O manifesto traz repositório, revisão e SHA256 de cada FBX e textura. A URL de cada entrada é https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/ seguida da revisão, barra e caminho. Adult_03 masculino e feminino, com superfícies complementares Sports_Male_01 e Sports_Female_02. Os materiais usam mapas de cor e normal, rugosidade, detalhes da pele, tecidos e luvas. Cabelo, acessórios e roupas usam o sistema modular do jogo. Alguns acabamentos são máscaras sobre a malha. Não há simulação de tecido ou cabelo fio a fio.

## Movimento e limites

O manequim de origem tem 66 ossos. O rig ativo de cada operador nesta base expõe 95 ossos de deformação. Não foi encontrada uma exigência de 120 ossos no carregador ou nos pacotes de rede. O personagem principal usa o rig de 95 com controlador independente. As posições de 27 marcos e a flexão de dez dedos são amostradas a 30 Hz, em espaço Y para cima. O exportador converte metros em milímetros. A pose de referência e os comprimentos dos segmentos vêm de cada FBX. O deslocamento horizontal é controlado pela física. A pose de braços e pernas é reconstruída por direção de segmento, com correção de contato e de torção.

O controlador usa diretamente clipes de repouso, braços cruzados, marcha, corrida, sprint, agachamento, salto, aterrissagem, subida, recuperação, assento, socos e dança. Deslocamentos laterais e para trás adaptam as passadas. Rastejo, rolamento lateral, nado, mergulho, paraquedas, coleta, gestos adicionais e interação com equipamento recebem poses e ajustes calculados no jogo. A dança importada é Action_dance. Nem todas as sequências importadas têm uma ação jogável. Os assentos usam a entrada e a saída do veículo já existentes e transição de postura. O encaixe pode variar nas extremidades de terreno irregular ou entre acessórios. Não há garantia de contato perfeito em toda combinação. Nenhum recurso de jogos de referência foi importado.

## Reproduzir

O fluxo .github/workflows/fortzone-1.5.72-kinemiq.yml monta o jogo sobre o pacote oficial 1.5.71 verificado. O ZIP de fontes inclui esse fluxo, os scripts e os arquivos do jogo mantidos pelo Git. Texturas e malhas geradas e a base de recursos estão no ZIP jogável. Para abrir localmente, extraia o ZIP jogável, inicie `python -m http.server 8080 --bind 127.0.0.1` nessa pasta e acesse http://127.0.0.1:8080 em um navegador com WebGL2.

Para refazer o banco, baixe o arquivo indicado por CC0.json como input/motion.zip e execute na raiz das fontes:

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/bake-kinemiq.py -- input/motion.zip games/battle-royale/assets/kiq
python3 scripts/kiq-models.py human battle-package/assets/operators
node scripts/test-kiq.cjs battle-package
node scripts/test-costa-72.cjs battle-package
node scripts/test-rivals-72.cjs battle-package
node scripts/test-ledge-70.cjs battle-package
node scripts/test-arsenal-67.cjs battle-package
node scripts/test-fortzone-movement-63.cjs battle-package
```

Use Blender com NumPy, Python com Pillow, Node 22 e Playwright com Chromium, conforme o fluxo. A pasta human recebe os arquivos originais do manifesto. Os testes registram os contatos, deslocamento do pé por quadro de apoio, custo de atualização da pose, colisões, câmera, empunhadura e entrada na sala. O custo da pose em Node não é uma medida de FPS em uma GPU real.

## Revisão 1.5.73

As duas variantes do quinto personagem continuam com os 35 clipes CC0, as mesmas malhas e o rig de 95 ossos. O controlador restringe a torção de quadril, coluna e braços, reduz a elevação dos joelhos, corrige a postura no ar sem estender os braços em T e reorganiza os apoios no rastejo. As quatro malhas anteriores não foram substituídas. O nado de superfície usa postura horizontal em movimento e sustentação em repouso; o mergulho altera o eixo do corpo e a câmera. A água é visível dos dois lados e a visão submersa tem neblina própria. O som de nado e mergulho foi separado dos passos. Use Espaço para subir e Ctrl para mergulhar na água. Há 25 segundos de fôlego e perda de vida após esgotamento (exceto o jogador no treinamento). A versão interna de conteúdo é 25; atualize os dois clientes.

Os testes adicionais são scripts/test-posture-73.cjs e scripts/test-swim-73.cjs. As poses de nado e rastejo são adaptações procedurais, não novas capturas. Testes de regressão não garantem ausência de deslizamento em todos os terrenos ou equivalência visual a outro jogo. Não há novos modelos faciais, roupas ou materiais nesta revisão.

## Candidata 1.5.74 RC1 — correções dos vídeos de 22/12

O Principal mantém 35 clipes gratuitos já licenciados e as duas variantes, IDs e rig de 95 ossos. Revisão incremental de cadência, apoio dos pés, agachamento, alinhamento do tronco, inclinação Q/E com limite de colisão, posição deitada e rastejo, trajetória de vault/mantle e recuperação, braços com arma, dedos e coleta. O calçado usa a superfície original articulada no lugar dos cilindros e elipsoides rígidos sobrepostos nos dois novos modelos; o material PBR recebe detalhes de couro e sola. Mãos em primeira pessoa menos curvadas quando livres. A distância de representação completa dos bots passa de 100 m para 145–165 m com histerese; o modelo distante mantém a simplificação, inclusive na posição deitada. Etiquetas menores. O protocolo de conteúdo agora é 26: as duas instalações precisam da mesma versão.

Esta é uma candidata para testes, não uma declaração de realismo final nem uma reprodução de outro jogo. O clip de escalada original possui 1 m; alturas maiores continuam usando a adaptação procedural do jogo. Não houve nova captura para rastejo, salto ou armas. Os quatro modelos antigos e seu controlador permanecem intactos. Não houve reconstrução completa facial nem de roupas/armas; os materiais aproveitam os recursos existentes. Os testes automatizados não cobrem todo cenário irregular e não substituem a avaliação em vídeo do jogador e multiplayer entre dois PCs.

## Publicação 1.5.74

Além da revisão RC1, o contexto WebAudio é retomado por entrada real do jogador e na entrada de uma partida/convite, inclusive no convidado. O volume zero salvo é respeitado pelo menu. O contador flutuante de coleta N deixa de sobrepor os controles; a coleta, o saldo e as recompensas continuam ativos. A versão oficial mantém o conteúdo 26. Atualize ambos os clientes no JARVIS e clique no jogo para liberar áudio, se necessário.

O fluxo `.github/workflows/fortzone-1.5.74-publicacao.yml` monta o pacote a partir da release 1.5.73 com SHA256 verificado, valida os testes (incluindo `test-contact-74.cjs` e a ativação WebAudio em ambas as instâncias de Rivais), publica ZIP, fontes e hashes e atualiza o catálogo v3 do JARVIS somente após as verificações. Não substitui a avaliação visual em movimento e a audição em dois computadores reais.

## 1.5.75 — referências enviadas pelo jogador

Walk_-_forwards.glb e Punch_-_jab_left_2.glb foram conferidos quadro a quadro contra os clipes CC0 já incluídos (mesmas 91 amostras por quadro). O primeiro permanece como a marcha frontal; o segundo é um jab, não uma dança, e o blend de entrada/saída do soco foi ajustado. Crouch_Bwd_L_Loop.glb foi acrescentado: reprodução normal para trás, inversão temporal para a marcha frontal e adaptação lateral. A marcha usa o plano do joelho derivado da captura, apoio dos pés e cadência dependente da velocidade. A marcha de costas e trecho de transição são derivados de Walk_-_backwards_turn_forward.glb, sem impor deslocamento nem rotação ao jogador. A animação de transição é adaptada ao controle de mira, não reproduz o giro inteiro com root motion. Ambos os gêneros do Principal usam as mudanças; os quatro anteriores e modelos existentes não são substituídos.

Créditos para Crouch_Bwd_L_Loop: Universal Animation Library, Quaternius, CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/), https://quaternius.itch.io/universal-animation-library; retarget KinemIQ 30 fps e adaptação FORTZONE. Walk_-_backwards_turn_forward: Open Motion Project, ACCAD / The Ohio State University, CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/), https://accad.osu.edu/research/motion-lab/mocap-system-and-data; retarget KinemIQ 30 fps, recorte e normalização local FORTZONE. Os hashes SHA256 dos GLBs fornecidos, duração e frames estão no arquivo reference-76.json. Apenas marcas de pose são redistribuídas, não as malhas dos GLBs. O banco contém 38 sequências. Conteúdo multiplayer 27; atualizar ambos os clientes.

Walk_-_like_SWAT.glb: The 100STYLE Dataset, Ian Mason (Mason, Starke, Komura, 2022), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), https://www.ianxmason.com/100style/. Trecho retargeted pelo KinemIQ, recorte de marcha e adaptação FORTZONE para caminhada com arma, sem afetar a empunhadura. O banco final tem 39 sequências (incluindo a marcha tática). A recuperação vertical da pelve foi suavizada durante caminhada, mantendo a compressão necessária ao apoio dos pés.
