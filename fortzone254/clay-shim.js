// Only the upstream runtime's texture API is bridged to the existing browser engine.
const textures={};
export const assets={texture(path){const name=path.split('/').pop();return textures[name]??=(new window.THREE.TextureLoader().load('assets/anime-pilot/textures/'+name));}};
