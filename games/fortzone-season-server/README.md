# FORTZONE 1.5.59 — serviço do Passe Gratuito (candidato)

Este código é executável e usa o catálogo compartilhado do cliente. **Não é um serviço implantado.** Não altere o catálogo público nem anuncie o passe como disponível até a integração real ser validada.

## Contrato
- Node.js 22.13+ com SQLite nativo, disco de dados persistente e backup. Execute `node games/fortzone-season-server/http.cjs` em um servidor confiável, atrás de HTTPS. Configuração: `FZ_PASS_DB`, `FZ_SEASON_START` (data ISO UTC à meia-noite, definida uma vez na ativação), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `FZ_MATCH_CREDENTIAL` (segredo longo gerado no servidor, nunca no jogo), `PORT`.
- `GET /api/games/fortzone-season`: estado da conta autenticada; `POST /api/games/fortzone-season/claim` com JSON `{"level":1}`: resgate individual. A identidade vem do token verificado no Supabase Auth, nunca do corpo da requisição. O cliente usa apenas uma rota de mesma origem, com credenciais de sessão.
- Para o JARVIS, é necessário um proxy de mesmo domínio que **obtenha o token da sessão autenticada no servidor/bridge confiável** e o encaminhe à API. Não passe tokens pelo localStorage, parâmetros de URL, código HTML ou mensagens P2P. A autenticação de conta pode ser integrada com `createHandler({store,resolveAccount,matchCredential})`, usando a identidade verificada pelo servidor.
- `POST /api/games/fortzone-season/internal/result` aceita apenas a credencial da autoridade de partidas, não o token de jogador. O corpo deve conter `account` (ID de conta verificado pela autoridade) e `result` com `matchId,mode,endedAt,kills,seconds,placement`. A rota interna deve ficar restrita à rede privada/autoridade e não ser exposta pelo proxy de jogador.
- O protocolo atual do FORTZONE tem autoridade do host P2P: ele não constitui uma fonte confiável independente para XP permanente. **Não encaminhe os contadores do navegador ou os resultados do host P2P para a rota privilegiada.** É necessária uma autoridade confiável que verifique os resultados de partidas reais. Treinamento, arcade e personalizadas não pontuam.
- A API valida o período e valores do resultado, calcula XP no servidor, usa transações SQLite para unicidade por partida/conta e resgates, e conserva recompensas já resgatadas. O servidor não concede vantagens de combate, pagamentos ou itens de suprimento especial.

## Regras e decisões candidatas
- 100 níveis, 60 dias, 500 XP/nível; máximo de 50 mil XP. Partida 50, eliminação 25, sobrevivência 600s 100, top-10 150, vitória 300 (bônus cumulativos). Diárias: 2 partidas e 5 eliminações (+200 cada); semanais: 10 partidas e 25 eliminações (+1000 cada, balanceamento a confirmar). Janelas UTC desde o começo da temporada, XP automático quando a missão é completada; recompensa de nível resgatada individualmente. Recompensas já conquistadas continuam resgatáveis após o encerramento.
- 100 identificadores cosméticos próprios: luvas, blusa, botas, mochila visual, paraquedas, emblema. O cliente não inventa progresso se o serviço estiver ausente; o programa não depende de uma implantação para carregar o jogo normal.
- O cliente tem um painel real, com conexão, missões, resgate e equipar. O catálogo original permanece disponível; novas recompensas não entram na variedade dos bots. O armário de recompensas é o painel Passe. A proteção de posse do servidor não é um sistema de antitrapaça para mods locais puramente visuais.

## Testes
`node scripts/test-fortzone-season-59.cjs games/battle-royale games/fortzone-season-server`
e `node scripts/test-fortzone-season-ui-59.cjs games/battle-royale games/fortzone-season-server`
(O segundo usa Playwright, Chromium e conta de teste; não é uma partida nem sessão de produção.)
