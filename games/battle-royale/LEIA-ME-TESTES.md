# FORTZONE 2.11.0 — correções e validação

## Como executar
Extraia a pasta inteira. No Windows, com Python 3 instalado, execute INICIAR-FORTZONE.bat. Ou, na pasta do jogo, use `python -m http.server 8765 --bind 127.0.0.1` e abra http://127.0.0.1:8765/ no Chrome ou Edge com WebGL. Mantenha o terminal aberto. O progresso da carteira e o transporte remoto do JARVIS dependem do aplicativo anfitrião, não do servidor HTTP estático.

- Treinamento: F6 garagem, F7 arsenal, F8 equipamentos e veículos, F9 Modo Desenvolvedor, F10 voo livre com modo ativo. WASD, Espaço e Ctrl. Para testar mochilas inferiores, retire a mochila inicial de nível 3 no inventário.
- F entra/sai de veículos; G embarca no trem parado. No tanque, mouse aponta a torre, clique dispara. No jato, W acelera, A/D curva, setas controlam altitude, S reduz velocidade, F ejeta, salto abre paraquedas. O pouso requer terreno livre.
- Multiplayer de dois jogadores: no navegador, selecione Dupla e abra a segunda janela pelo link local; no JARVIS, use o convite do aplicativo. O anfitrião é autoridade da simulação; ambos precisam da mesma versão (protocolo de conteúdo 36). O modo desenvolvedor permanece exclusivo do treinamento.

## Alterações
- Equipamentos originais dos três níveis, montados em Head e spine_03, com orientação, altura e escala corrigidas, durabilidade 80/150/230 e 200/220/250, reduções 30/40/55%; mochila 170/220/270 representada pelo inventário atual de 17/22/27 espaços de carga e dois de armas.
- Tiger II: torre e canhão articulados; seis malhas das esteiras com morph cíclico para deslocamento e giro diferencial. Gripen: três articulações de trem de pouso (nariz, esquerda e direita), retração/abertura acompanhando estado de voo. Os veículos mantêm entrada, física, disparos, efeitos e danos do sistema anterior.
- Ferrovia: survey A* sobre a malha de colisão e perfil de terreno, curvatura suavizada quando livre, grade limitada, apoio de pontes, trilhos e dormentes instanciados, quatro eixos animados no trem, estações e frenagem.
- Malha de estradas: eliminação do deslocamento vertical artificial, acessos novos de terra ligados à rede pré-existente. Placas orientadas junto às vias. A rede e os objetos originais continuam no mapa Costa Boreal.
- Casas: aberturas reais no GLB de concreto; segundo piso, escada, cama e acessórios. Janelas com vidro quebrável, portas articuladas e colisão coerente. Cabines rurais passam a ter móveis, portas, janelas e loot. Variações de modelos de mobiliário e de portas importadas.
- Loot: cobertura residência por residência, detecção de colisão e reposicionamento de itens obstruídos. Objetos próximos são consultados em índice espacial e instanciados/carregados sob demanda.
- Fauna: esqueleto inferido das patas dos modelos fornecidos de raposa, javali e urso; movimentos de repouso, marcha, corrida, cabeça, fuga, sons e dano. Os modelos existentes de outras espécies permanecem.
- Industrial: quatro estruturas selecionadas do pack, garagem e barris colocados de acordo com o entorno. Estruturas industriais decorativas sólidas não são apresentadas como interiores acessíveis; galpões e containers exploráveis existentes permanecem.
- Desempenho: índices espaciais de loot e instâncias de arquitetura, materiais/texturas comuns, LOD de veículo e casa derivado dos meshes originais, texturas de LOD até 256px, distância de renderização, redução do custo de atualização fora da região ativa e estado multiplayer enviado por diferenças.
- Multiplayer: reativado modo Dupla, removida referência a cache inexistente, sincronização do estado de veículos/torre/trem de pouso, animais, loot, portas e vidros. Snapshot inicial verifica a identidade do mapa; mensagens subsequentes são compactas.

## Créditos e limites de licenciamento
Os créditos em assets/expedition/credits.json e nos documentos anteriores registram autor, fonte e licença declarada. Os novos modelos derivados de Tiger II, Gripen, Intercity, concreto, mobiliário e portas preservam as licenças originais. Gripen é CC BY-NC-SA 4.0; raposa, javali e urso são do pack CC BY-NC 4.0. Não está autorizada utilização comercial desses modelos sem licenças adicionais; a redistribuição não comercial do Gripen derivado exige manter sua licença ShareAlike. A ficha do modelo original e a licença devem acompanhar as adaptações.

## Testes
Ver RELATORIO-2.11.0.md para evidências e limitações do ambiente de teste.
