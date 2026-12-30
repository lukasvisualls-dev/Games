# FORTZONE 2.11.0 — relatório de implementação e validação

Versão de origem: 2.10.0, commit de catálogo `0b6f346`. Cópia anterior preservada. Motor: JavaScript + Three.js, sem dependência paga adicionada. Apenas o mapa disponível no projeto atual (Costa Boreal, 32 × 32 km) foi alterado; treinamento usa uma área plana do mesmo mapa.

## Evidências de execução

| Item | Resultado observado |
|---|---|
| Equipamento níveis 1, 2 e 3 | Coleta de vest, helmet e backpack retornou true nos nove casos após remover a mochila inicial. Ancoragem Head/spine_03; capacidades de 19/24/29 slots. Matrizes finitas ao caminhar, correr e pular; inspecionadas imagens dianteiras/traseiras de todos os níveis. |
| Tanque | Entrada, ocultação do operador, torre, canhão, disparo e saída validados. Seis malhas de esteira; valor de morph mudou com deslocamento e giro. |
| Jato | Decolagem, saída em altitude, paraquedas e destruição após queda exercitados no treinamento. Três grupos de trem de pouso: retraíram e reapareceram no ciclo de voo. |
| Ferrovia | Mapa normal: percurso aproximado de 101,7 km, 11 estações utilizáveis, zero bloqueios no verificador de corredores, grade máxima 12%, 675 amostras sobre água. Treinamento: 520 m, 6 estações, zero bloqueios. Quatro grupos de rodas animados e distância real da pose do trem ao centroline (offset da carroceria): 0,12 m. Algumas estações candidatas foram excluídas pelo survey para não criar rotas inviáveis. |
| Estradas | 12/12 novos bairros alcançaram a rede viária existente no teste normal e treinamento; a rota é desenhada sobre a altura do terreno. |
| Casas e loot | Mapa normal 11.664 residências, 60 casas GLB de dois pisos; treinamento 11.665 residências, 62 casas GLB. Validação espacial no normal: 11.664/11.664 têm loot interno acessível; 130 drops deslocados de obstáculos, zero bloqueados, zero casas sem ponto válido. Nos testes, interação abre/fecha porta e atualiza colisão. |
| Janelas, cenário | Mapa normal 14.141 portas de arquitetura e 63.642 colisores de vidro, além das 60 portas das casas GLB. Quatro estruturas industriais integradas. A validação é por componentes e auditoria de mapa, não visita manual a cada objeto. |
| Animais | Raposa, javali e urso com esqueleto procedural. Em treinamento o animal se deslocou mais de 6 m em resposta à aproximação; 15 indivíduos (12 no normal). |
| Modo Desenvolvedor | F9 abre, voo livre e subida respondem (2,5 m em 0,1 s na velocidade padrão de 25 m/s); F6/F7/F8 setores e 52 armas de teste. |
| Multiplayer | Duas páginas independentes conectadas via BroadcastChannel, mesmo seed e identidade de mapa. Na versão final, remoção de pickup (35.597 → 35.596 nos dois clientes), abertura de porta e ângulo de torre 0,3 sincronizados; a sala chegou ao estado play em ambos os clientes. Snapshot inicial compacto cerca de 4,4 kB; mudança de um pickup e uma porta 4,435 kB. |
| Renderização | Chromium headless + SwiftShader (render por CPU, 640 × 400). Cena normal no preset alto: mediana de ~133 ms/quadro, incluindo passes de iluminação/pós, não é um benchmark de GPU. LOD, consultas espaciais e descarte de pickups distantes estão ativos. O FPS do Ryzen 7 5700G não pode ser garantido sem teste nessa máquina. Recomendação: preset Médio/Baixo se necessário. |

## Arquivos principais
- `field-kit.js`, `expedition.js`, `rail-network.js`, `wildlife-rig.js`, `battle-vehicles.js`: modelos, equipamento, veículos, transporte e fauna.
- `fortzone-coast.js`, `costa-districts.js`, `arena-content.js`: arquitetura, portas, janelas, móveis, estradas.
- `weapons.js`, `game.js`, `bots.js`: loot, consulta espacial, LOD, integração da simulação.
- `friend-multiplayer.js`, `multiplayer.json`, `menu.js`, `index.html`: multiplayer e versão.
- `audio.js`: sons sintetizados de animais.
- `assets/expedition/`: Tiger II e Gripen articulados; LODs Tiger/Gripen/trem/casa; janela adicional, portas, móveis, quatro estruturas industriais e créditos.
- `assets/field-kit/`: casa com aberturas e trem com eixos separados. Os modelos obsoletos não fazem parte do pacote de execução; a versão anterior permanece disponível.

## Limites de verificação
Os testes são reais no navegador local (WebGL por software), com 10 bots na partida normal e 8 no treino. Não foi possível testar a conectividade entre dois computadores usando o transporte proprietário do JARVIS, nem medir FPS em seu hardware específico. O servidor HTTP simples retorna 404 para alguns recursos opcionais e 501 em PUT de persistência do aplicativo; não foram observadas exceções JavaScript fatais nos testes concluídos. A validação de interiores, colisões e itens é algorítmica, com testes manuais amostrais nos componentes. Modelos sem animação nativa receberam rigs/animação procedural; não são animações capturadas de movimento. Os quatro novos elementos industriais são cobertura/scenery sólida, enquanto os galpões e containers exploráveis existentes continuam funcionais.

A distribuição utiliza as licenças declaradas pelos autores dos arquivos fornecidos; Gripen e pack de animais permanecem exclusivamente não comerciais até autorização adicional. Consulte LEIA-ME-TESTES.md.

## Integração de 2.10.1–2.10.5 antes da publicação
A versão pública avançou para 2.10.5 durante o desenvolvimento da 2.11.0. Foi preservado o código atualizado de locomoção, postura, apoio da arma e empunhadura (`anime-pilot.js`, `pilot-motion.js`, `game.js`), integrado sem retroceder a versão do lobby. Os três arquivos passaram na verificação de sintaxe.
