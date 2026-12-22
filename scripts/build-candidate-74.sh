#!/usr/bin/env bash
# Rebuild the candidate on the exact official 1.5.73 game asset package.
set -euo pipefail
src="$(cd "$(dirname "$0")/.." && pwd)"
base="$(realpath "${1:?Informe battle-royale.zip oficial 1.5.73}")"
dest="${2:?Informe diretório novo de saída}"
test ! -e "$dest" || { echo "Diretório já existe"; exit 1; }
echo "cb416f6791bc0d38c457956b26704a7015db96c0c96ee3cef43d5de799742106  $base" | sha256sum -c -
mkdir -p "$dest"
unzip -q "$base" -d "$dest/game"
for f in kinemiq.js player.js game.js bots.js operator-gear.js operator-surface.js fortzone-models.js friend-multiplayer.js multiplayer.json index.html; do
 cp "$src/games/battle-royale/$f" "$dest/game/$f"
done
cp "$src/games/battle-royale/assets/kiq/README.md" "$dest/game/assets/kiq/"
for f in "$dest"/game/*.js; do node --check "$f"; done
for t in test-kiq test-posture-73 test-contact-74 test-ledge-70 test-arsenal-67 test-fortzone-movement-63; do
 node "$src/scripts/$t.cjs" "$dest/game"
done
(cd "$dest/game" && zip -qr ../FORTZONE_1.5.74_RC1_Jogo.zip .)
(cd "$dest" && sha256sum FORTZONE_1.5.74_RC1_Jogo.zip > SHA256.txt)
echo "Candidata criada. Execute também os testes WebGL e Rivais. Não publica automaticamente."
