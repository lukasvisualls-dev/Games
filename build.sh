set -eu
echo '3a8deafad5abe94c41e9183e1a4c44c5d6bcd7a0c29d8d8adf86751c2c69985e  base.zip'|sha256sum -c
files='campo23.css fortzone-models.js game.js index.html multiplayer.json player.js weapons.js'
base64 -d changes.b64 > changes.patch
mkdir update
unzip -q base.zip $files -d update
(cd update && git apply --whitespace=nowarn ../changes.patch)
cp base.zip battle-royale.zip
zip -qd battle-royale.zip $files
export TZ=UTC
(cd update && touch -t 202612261200 $files && zip -qX0 ../battle-royale.zip $files)
sha256sum battle-royale.zip
