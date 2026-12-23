# FORTZONE 2.2 — Terras do Exílio

Battle royale 3D para PC, com teclado e mouse. Roda no navegador, a partir do seu computador e sem internet.

## Novidades 2.2

- Lobby com navegação compacta, Vestiário, Arsenal, Garagem e Caixas. Prévia 3D separada dos controles, rotação por arraste e zoom pela roda. Busque modelos e selecione skins. No vestiário, alterne entre trajes, equipamentos e rosto.
- Caixas gratuitas por partida concluída (incluindo o histórico local). Cada caixa libera um dos quatro acabamentos para arma, paraquedas e veículo; após completar a coleção, recebe créditos locais.
- Três novas árvores, tábuas de janela, caixa de suprimentos e carro abandonado: malhas originais criadas no Blender. Os seis arquivos .blend e o gerador estão em modelos-blender/. Novas varandas, chaminés e fachadas. Os modelos de veículos dirigíveis e personagens anteriores foram preservados.
- Modo **Terras do Exílio**: em Modos, selecione Mundo aberto e escolha um dos seis mapas. Comece no solo; não há zona fechando. Encontre suprimentos nas casas, pegue loot com F e abra Tab para a bolsa de recursos. Coma, beba, pesque na margem (com vara), colete madeira perto de árvores e pedras perto de rochas. Construa abrigo/fogueira em terreno livre; cozinhe o peixe ao lado da fogueira. Equipe roupas coletadas pela bolsa. Os bots continuam usando a IA do jogo e podem deixar recursos adicionais.
- Progresso de sobrevivência salvo localmente por mapa a cada 15 segundos, ao realizar ações e ao sair ao lobby. A morte apaga o save daquela jornada. O save inclui mochila, armas, recursos, roupas, vida, fome, sede, posição e construções; bots, veículos e loot comum são regenerados ao retomar. Não há servidor persistente, multiplayer de sobrevivência ou sistema de infecção.
- Use a mesma versão em ambos os PCs para o modo Rivais. O mundo procedural foi alterado.

### Receita de construção e pesca

| Ação (Tab) | Requisito |
|---|---|
| Pescar | Vara e margem de água; fique parado por 7 segundos |
| Coletar madeira | Árvore próxima; fique parado por 3 segundos |
| Coletar pedra | Rocha próxima; fique parado por 3 segundos |
| Fogueira | 2 madeiras + 2 pedras |
| Cozinhar | Peixe cru + fogueira próxima |
| Abrigo | 8 madeiras + 3 pedras; chão desimpedido |
| Equipar roupa | Jaqueta, botas ou calça coletadas |

## Como abrir no Windows

1. Clique com o botão direito no ZIP e escolha **Extrair tudo**.
2. Entre na pasta extraída.
3. Dê dois cliques em **JOGAR-FORTZONE.bat**. O navegador abre sozinho.
4. Para parar, feche a janela preta do servidor.

Você precisa do **Python 3.8 ou mais novo**, o mesmo requisito do RC7, e do Chrome, Edge ou Firefox atualizado.
`INICIAR-SERVIDOR.bat` liga só o servidor, sem abrir o navegador.

Pelo PowerShell:

```powershell
Set-Location "$HOME\Downloads"
Expand-Archive ".\FORTZONE-2.2-EXILIO.zip" -DestinationPath ".\FORTZONE-2.2" -Force
Set-Location ".\FORTZONE-2.2"
.\JOGAR-FORTZONE.bat
```

## Controles

| Tecla | Ação |
|---|---|
| W A S D | Andar |
| Shift | Correr. Com a luneta aberta, prende a respiração |
| Ctrl | Agachar. Durante a corrida, desliza |
| X | Deitar |
| Espaço | Pular, saltar do avião e abrir o paraquedas |
| Q | Inclinar |
| Alt | Olhar em volta |
| Mouse esquerdo / direito | Atirar / mirar |
| R | Recarregar |
| H | Modo de tiro (automático ou único) |
| 1 e 2 ou roda do mouse | Alternar armas equipadas. Ao mirar com luneta variável, a roda ajusta o zoom. |
| G / U | Granada / trocar o tipo de granada |
| F | Pegar item, entrar e sair de veículo |
| E | Abrir portas e baús. Segure para reanimar um aliado |
| 0 / 9 | Usar cura / escudo |
| Tab | Mochila. Filtre itens ao redor por origem ou categoria. Clique esquerdo ou direito para recolher. |
| M | Mapa |
| V | Primeira ou terceira pessoa |
| L / K | Lanterna / visão noturna (só à noite) |
| Z / N | Roda rápida / gestos |
| T | Placar |
| J | Contrato |
| P | Jogar de novo |
| Esc | Configurações |

No carro: W e S aceleram e dão ré, A e D viram, Espaço freia. A maioria das teclas pode ser trocada nas configurações.

## Se o jogo ficar lento

Abra **Configurações → Gráficos** e escolha uma predefinição menor: Muito baixo, Baixo, Médio, Alto ou Ultra. No Chrome, confira também se a **aceleração gráfica** está ligada em `chrome://settings/system`.

## Se algo der errado

- **"Python não encontrado"**: instale por https://www.python.org/downloads/ e marque *Add python.exe to PATH*.
- **"Arquivos do jogo não encontrados"**: o ZIP foi aberto sem extrair. Refaça o passo 1.
- **Tela preta ou aviso de WebGL**: atualize o driver da placa de vídeo e ligue a aceleração gráfica.
- **O progresso sumiu**: ele fica no navegador, ligado ao endereço `127.0.0.1:8780`. Use o mesmo navegador e feche outros programas que ocupem essa porta.
- **Aviso azul do Windows ao abrir o .bat**: ele aparece em arquivos baixados. Clique em *Mais informações* e depois em *Executar assim mesmo*, se você confia no arquivo.

## Outros documentos

`CHANGELOG.md` lista o que mudou. `TESTES.md` separa o que foi testado, o que não foi e o que ficou de fora. `CREDITOS-E-LICENCAS.md` traz as licenças.
O código fica em `jogo/`. Os arquivos novos da versão 2.0 começam com `fz2`.
