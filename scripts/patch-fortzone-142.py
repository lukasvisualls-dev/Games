from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
def r(a,b):
 global s
 assert a in s,a[:100]
 s=s.replace(a,b,1)
r('<button id="eventTrainingExit" hidden>Encerrar treinamento</button>','')
gear='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 3 3 1 2 4-2 3v4l-4 2-3-2-3 2-4-2v-4l-2-3 2-4 3-1z"/><circle cx="12" cy="12" r="3"/></svg>'
play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>'
logout='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3H4v18h6M10 12h11m-5-5 5 5-5 5"/></svg>'
r('<div id="killsBox">','<div id="matchTopRow"><div id="killsBox">')
r('<canvas id="minimap"','<button type="button" id="matchOptionsBtn">'+gear+' OPÇÕES</button></div><div id="matchOptionsPanel" hidden><div data-options-menu><button class="matchAction" data-resume><span>'+play+'</span>CONTINUAR PARTIDA</button><button class="matchAction gold" data-settings><span>'+gear+'</span>CONFIGURAÇÕES</button><button class="matchAction" data-quit><span>'+logout+'</span><b data-quit-label>SAIR DA PARTIDA</b></button></div><div data-options-settings hidden><strong>CONFIGURAÇÕES</strong><label>Volume<input type="range" min="0" max="100" data-setting="volMenu"></label><label>Sensibilidade<input type="range" min="25" max="200" data-setting="lobbySensitivity"></label><label>Resolução<select data-setting="battleResolution"><option value="auto">Original</option><option value="1">100%</option><option value="0.75">75%</option><option value="0.5">50%</option></select></label><label>Mostrar FPS <input type="checkbox" data-setting="battlePerformanceToggle"></label><button class="matchAction gold" data-back>APLICAR E VOLTAR</button></div><div data-options-quit hidden><strong>SAIR DA PARTIDA?</strong><p>Você retornará ao lobby.</p><p data-quit-status role="status"></p><button class="matchAction" data-confirm>CONFIRMAR SAÍDA</button><button class="matchAction gold" data-back>CANCELAR</button></div></div><canvas id="minimap"')
r('Atirar / picaretar','Atirar')
r('atirar/picaretar','atirar')
r('T equipa a picareta; 1 e 2 voltam às armas.','1 e 2 equipam as armas coletadas.')
s=s.replace('FORTZONE · 1.5.41','FORTZONE · 1.5.42')
p.write_text(s)
