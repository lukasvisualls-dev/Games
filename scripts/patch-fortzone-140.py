from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
assert s.count('FORTZONE · 1.5.39')==1
s=s.replace('FORTZONE · 1.5.39','FORTZONE · 1.5.40',1)
assert '<p><strong>1.5.39</strong>' in s
s=s.replace('<p><strong>1.5.39</strong>','<p><strong>1.5.40</strong> · postura natural ao correr e cabeça acompanha o olhar, sem alterar as dimensões do personagem.</p><p><strong>1.5.39</strong>',1)
p.write_text(s)
