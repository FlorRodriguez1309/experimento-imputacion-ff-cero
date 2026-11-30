"""Incluye resultados.json en el HTML para abrirlo también como archivo local.

Uso: python analysis/actualizar_datos_presentacion.py [--check]
No modifica métricas. --check verifica que los datos incluidos sean idénticos.
"""
import argparse
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[1]
PRESENTATION = ROOT / 'docs/presentacion'
DATA_BLOCK = re.compile(
    r'<script id="presentation-data" type="application/json">(.*?)</script>',
    re.DOTALL,
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    source = json.loads((PRESENTATION / 'resultados.json').read_text(encoding='utf-8'))
    path = PRESENTATION / 'index.html'
    html = path.read_text(encoding='utf-8')
    matches = list(DATA_BLOCK.finditer(html))
    if args.check:
        if len(matches) != 1 or json.loads(matches[0].group(1)) != source:
            raise SystemExit('ERROR: regenerar los datos con analysis/actualizar_datos_presentacion.py')
        print('OK: los datos del HTML son idénticos a resultados.json.')
        return
    if len(matches) > 1:
        raise SystemExit('ERROR: hay más de un bloque de resultados en el HTML.')
    # Escape HTML delimiters so source strings cannot close the inert data block.
    payload = json.dumps(source, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
    payload = payload.replace('&', r'\u0026').replace('<', r'\u003c').replace('>', r'\u003e')
    block = '<script id="presentation-data" type="application/json">\n' + payload + '\n</script>'
    if matches:
        html = DATA_BLOCK.sub(lambda _: block, html, count=1)
    else:
        if html.count('</body>') != 1:
            raise SystemExit('ERROR: no se encontró un único cierre de body.')
        html = html.replace('</body>', block + '\n</body>', 1)
    path.write_text(html, encoding='utf-8')
    print('OK: resultados incluidos en docs/presentacion/index.html.')


if __name__ == '__main__':
    main()
