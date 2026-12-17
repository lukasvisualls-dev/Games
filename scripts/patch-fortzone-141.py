from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text()
def r(a,b):
 global s
 assert a in s,a[:150]
 s=s.replace(a,b,1)
r('<h2>🎒 INVENTÁRIO','<h2 class="invRightTitle">🎒 INVENTÁRIO')
r('<section><h3>PROXIMIDADES</h3><div id="invNearby" aria-label="Itens próximos"></div></section>','<section id="invNearPanel"><h3>PROXIMIDADES</h3><div id="invNearby" aria-label="Itens próximos"></div><div class="nearDiscard">Solte aqui para descartar</div></section>')
r('Arraste para mover · solte fora para descartar','Arraste para mover · solte em Proximidades ou fora para descartar')
r('>↻ Jogar novamente</button>','>JOGAR NOVAMENTE</button>')
r('>⌂ Voltar ao lobby</button>','>VOLTAR AO LOBBY</button>')
r('>Assistir partida</button>','>ASSISTIR PARTIDA</button>')
r('<div id="airPrompt"','<div id="flightReadout" hidden><span data-alt></span><span data-speed></span></div><div id="airPrompt"')
r('>▶ JOGAR</button>','><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3L22 12 5 21Z" fill="currentColor"/></svg> JOGAR</button>')
s=s.replace('FORTZONE · 1.5.39','FORTZONE · 1.5.41').replace('FORTZONE · 1.5.40','FORTZONE · 1.5.41')
p.write_text(s)
