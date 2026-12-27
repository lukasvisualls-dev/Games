# FORTZONE 2.5.3 — expansão
Base: release 2.5.2, SHA256 714246dc45de3ebbbbc4e935846bf81e8a227fe23ed4686fcb81a8e03958a096.
Não publicar antes da integração e validação.
## Entregas e critérios
- Recuo visual individual: preservar alinhamento ADS e testar todas as armas.
- Tecidos: deformação visual por vento, preservar malhas e rig; opção de qualidade.
- Respiração: animação aditiva por esforço, sem deslocar mira.
- Áudio 3D: fontes posicionais, distância, volume e limites de vozes.
- Pneus: estado por roda, perda de controle simulada e sincronização.
- Carroceria: danos visuais graduais sem destruir materiais/skins.
- Porta-malas: transferência atômica, capacidade, validação pelo host, sem duplicação.
- Escalada: colisão, espaço livre, animação e sincronização.
- Indústrias: interiores acessíveis, máquinas, loot e colisão.
- Bunkers: acesso subterrâneo sem atravessar terreno, iluminação e saída.
- Ferrovias: trilhos, trem móvel, colisão e sincronização.
- Elevadores: portas, plataforma, seleção de andar, proteção contra atravessamento.
- Clima: transições, chuva, neblina, trovões, iluminação, sincronização e qualidade.
## Fases
1. Recuperar e verificar ZIP base; identificar pontos de integração.
2. Implementar sistemas de personagem e veículos.
3. Integrar cenário, transporte, clima e áudio.
4. Testes unitários, integração em Chromium, regressão HUD/inventário/miras/abastecimento, multiplayer e desempenho.
5. Publicar ZIP e SHA256 somente após aprovação dos testes; atualizar apenas FORTZONE no catálogo.
## Recursos
Modelos próprios ou CC0/CC BY compatível, registrar autor e licença. Sem recursos pagos ou extraídos de outros jogos.
https://polyhaven.com/ ; https://ambientcg.com/ ; https://freesound.org/ ; https://threejs.org/docs/
Status inicial: planejamento; nenhuma integração validada.