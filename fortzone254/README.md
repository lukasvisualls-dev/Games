# FORTZONE — Anime Pilot (branch de integração, NÃO é release)
Base: release oficial FORTZONE 2.5.3, SHA-256 6a6af709f7653856aeb491bd124008403cacbacb840b0378da8d0ebf33b32897.
Upstream: https://github.com/andrewtdiz/anime-pilot/tree/acd77b1dc71295ae664a1c0c40779b85bf34cda2 (MIT de Andrew DiZenzo, exceto imagens em prompt/). Arquivos originais de referência não são distribuídos.
O ZIP fornecido é fonte Clay 0.5.8, não contém GLB. Não substituir por modelos/rigs/animadores do FORTZONE.
O instalador oficial em https://clayengine.com/ foi localizado, mas o serviço de atualização respondeu HTTP 401; esta sessão não tem uma instalação autenticada do motor. Nenhum release está disponível no repositório da personagem.

## Continuação
1. No computador que tem Clay 0.5.8 instalado, abrir a pasta original e executar `clay run`; enviar `assets/models/pilot.glb` (saída original).
2. Colocar GLB verificado na pasta `web/assets/anime-pilot/pilot.glb`. O build adapta apenas a compatibilidade WebGL e copia os desenhos/physics do projeto MIT. 
3. Validar modelo, rig, materiais, animações de marcha, saltos, corrida, pistola, olhos, cabelo e casaco. Validar primeira e terceira pessoa em partida real, lobby, inventário e multiplayer. Há adaptação de câmera e de shader em desenvolvimento. Não há clipes próprios para todas as mecânicas do jogo (nado, recarga, deitar etc.); não usar clipes antigos. A arma na mão e a correspondência dos itens do inventário ainda precisam de integração e verificação com o modelo real.
4. Somente após aprovação, gerar ZIP, SHA256, release 2.5.4 e atualizar catálogo JARVIS. Não publicar o build sem asset ou validação gráfica.

O teste automático atual valida a compilação e a abertura da versão de desenvolvimento com Anime Pilot bloqueada se faltar o modelo. Não simula sucesso da personagem.
