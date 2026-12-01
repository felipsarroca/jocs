# Klotski

Joc de lliscament en una graella de 4 × 5. Mou la peça vermella fins a la
sortida inferior. Cada nivell correspon al nombre exacte de lliscaments que
necessita la variant per arribar-hi en una solució òptima.

## Nivells

El catàleg cobreix totes les configuracions legals resolubles del joc clàssic.
L'enumeració completa troba 65.880 taulers legals, 11.926 posicions sense
camí cap a la sortida i 6.795 posicions ja resoltes. Després d'excloure
simetries horitzontals, hi ha **23.623 reptes**, distribuïts pels nivells
d'1 a 101. Cada nivell del selector ofereix variants amb el mateix mínim.
El repte clàssic Hua Rong Dao, resoluble en 90 lliscaments amb les regles del
joc, forma part del nivell 90.

Cada peça intercanviable manté el seu tipus. Dins d'un mateix tipus, la
identitat individual de les peces equivalents no defineix un repte nou.
Tampoc no es compten dues vegades els reflexos esquerra-dreta.

## Controls

- Arrossega una peça amb el ratolí o el dit. Cada lliscament recte és un
  moviment, encara que recorri diverses caselles.
- Amb el teclat, fes Tab fins a una peça i prem una fletxa. Majúscules més
  una fletxa la fa lliscar fins a la casella més llunyana disponible.
- Desfés l'últim moviment, reinicia el repte o obre el selector per escollir
  un altre nivell, una altra variant o el Hua Rong Dao clàssic.

El joc desa automàticament la partida actual i les millors marques locals.
Migra el nivell, les marques i els reptes superats de la versió anterior.
Cada variant es registra amb la seva configuració, de manera que les seves
reflexions comparteixen el mateix repte.

## Regenerar i comprovar el catàleg

Cal Node.js. El generador enumera els taulers legals i aplica una cerca BFS
des de totes les posicions resoltes. L'ordre de les variants és reproduïble.

```sh
node generate-levels.js
node generate-levels.js --check
node --test catalogue.test.js
```

Obre `index.html` en un navegador o serveix aquesta carpeta amb un servidor
HTTP local.

## Fitxers

- `klotski-rules.js` defineix la graella, els moviments, la simetria i els
  tipus de peça.
- `generate-levels.js` enumera els taulers i construeix el catàleg.
- `levels-data.js` és el catàleg generat compacte.
- `legacy-levels.js` relaciona els números de l'edició anterior amb els
  seus taulers per conservar el progrés.
- `game.js` implementa el joc, els controls i l'emmagatzematge.
- `catalogue.test.js` comprova independentment la cobertura i els mínims.

## Crèdits

Felip Sarroca. El joc es distribueix amb llicència CC BY-NC-SA 4.0.
La interfície no envia dades a servidors: les partides i els rècords es
guarden localment al navegador.
