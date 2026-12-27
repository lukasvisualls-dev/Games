# FORTZONE 2.5.4 • Anime Pilot

Em Inventário → Aparência, selecione Anime Pilot e escolha Primeira pessoa ou Terceira pessoa. A preferência é local e exclusiva da personagem a pé. No avião e no veículo valem as câmeras desses modos. Para voltar ao comportamento habitual, selecione outro operador.

## Fontes e montagem

- [Versão base](https://github.com/lukasvisualls-dev/Games/releases/tag/fortzone-2.5.3) com SHA-256 6a6af709f7653856aeb491bd124008403cacbacb840b0378da8d0ebf33b32897.
- [Anime Pilot de Andrew DiZenzo](https://github.com/andrewtdiz/anime-pilot/tree/acd77b1dc71295ae664a1c0c40779b85bf34cda2), MIT. O pacote contém a licença em assets/anime-pilot/LICENSE.txt. As referências em prompt/ ficam fora do build.
- [Workflow reproduzível](../.github/workflows/fortzone254-qa.yml). Extraia o ZIP da base em web e faça checkout da revisão indicada em pilot-source. Use Node 22 ou 24.

```sh
(cd fortzone254 && npm ci && node build.cjs ../pilot-source ../web && node bake.mjs ../pilot-source ../web/assets/anime-pilot/pilot.glb)
(cd web && python3 ../fortzone254/update.py)
```

O gerador TypeScript do autor cria o corpo, rosto, roupa, cabelo, esqueleto e 29 clipes. O adaptador usa Three.js e Manifold no lugar das operações de modelagem do Clay para os detalhes rígidos. Pequenas diferenças de acabamento e iluminação são possíveis. O runtime usa a física de cabelo e casaco, joelhos e shaders adaptados do original. A arma equipada é um objeto do inventário ligado à mão esquerda da piloto. A postura armada utiliza Run_Shot sobre a marcha original. Não há troca de mãos ou animações com outros operadores.

O jogo conserva regras de movimento, colisão, dano, equipamento e itens. A fonte não possui gestos próprios para todas as ações, como recarregar, rastejar e nadar. Nesses estados continua a animação disponível da piloto. Roupas e acessórios visuais dos demais operadores não são aplicados. As duas pontas do multiplayer precisam da mesma versão. A validação automática de treinamento não cobre dois PCs nem substitui a avaliação de desempenho em GPU física.
