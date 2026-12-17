from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
assert '<div id="healBar" class="hidden"><div id="healFill"></div></div>' in s
s=s.replace('<div id="healBar" class="hidden"><div id="healFill"></div></div>','<div id="healBar" class="hidden" aria-label="Consumível em uso"><div class="healCircle"><svg class="healRing" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="67" fill="none" stroke="#ffffff30" stroke-width="3"/><circle id="healArc" cx="70" cy="70" r="67" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 70 70)"/></svg><div class="healContent"><span id="healIcon"></span><strong id="healName"></strong><b id="healTime"></b><small id="healStatus"></small></div></div><button type="button" id="healCancel"><kbd>F</kbd><span>Cancelar</span></button></div>',1)
assert '<button type="button" id="contractKey" aria-label="Aceitar contrato">J</button><span id="contractActionText"></span>' in s
s=s.replace('<button type="button" id="contractKey" aria-label="Aceitar contrato">J</button><span id="contractActionText"></span>','<button type="button" id="contractKey" aria-label="Aceitar contrato"><kbd id="contractKeyLetter">J</kbd><span id="contractButtonLabel">ACEITAR CONTRATO</span></button><span id="contractActionText" hidden></span>',1)
assert 'FORTZONE · 1.5.38' in s
s=s.replace('FORTZONE · 1.5.38','FORTZONE · 1.5.39',1)
assert '<p><strong>1.5.38</strong>' in s
s=s.replace('<p><strong>1.5.38</strong>','<p><strong>1.5.39</strong> · cura circular transparente, F cancela o consumível e contrato dourado.</p><p><strong>1.5.38</strong>',1)
p.write_text(s.replace('F pegar ·','F pegar / cancelar cura ·'))
