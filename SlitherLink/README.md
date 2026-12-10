# SlitherLink

Joc de lògica clàssic en català jugable directament al navegador, tant en ordinador i Chromebook com en mòbil i tauleta, sense dependències ni compilació.

- **Enllaç directe:** https://ja.cat/slither
- **Codi font:** https://github.com/felipsarroca/jocs/tree/main/SlitherLink

## En què consisteix

L'objectiu de **SlitherLink** és dibuixar un **únic bucle tancat i continu** resseguint les arestes de la graella, sense bifurcacions ni extrems oberts, de manera que cada casella tingui exactament tantes arestes del bucle com indica el seu número (`0`, `1`, `2` o `3`).

## Nivells de dificultat

Tots els taulers es generen de manera instantània (< 2 ms) i tenen **solució única verificada**:

- **Molt fàcil:** `4×4`
- **Fàcil:** `5×5`
- **Normal:** `7×7`
- **Difícil:** `9×9`
- **Molt difícil:** `11×11`

## Com es juga i controls

1. **Marcar arestes:**
   - Selecciona el mode **Línia** o **Descarta** (`✕`) al commutador per marcar segments amb un sol toc o clic (drecera de teclat: `X`).
   - A l'ordinador, el **clic dret** posa o treu `✕` directament sense canviar de mode.
   - **Lliscament:** mantén premut i arrossega el dit o el ratolí per traçar o descartar diverses arestes seguides.
   - **Completar números amb `✕`:** toca o clica qualsevol `0` (o qualsevol número que ja tingui totes les seves línies fetes) per omplir automàticament amb `✕` les seves arestes buides.
2. **Ajuda i revisió:**
   - **Victòria automàtica:** la partida es dona per superada tan bon punt es tanca el bucle correcte.
   - **Desfés (`Ctrl+Z` / `Cmd+Z`):** reverteix l'última acció o traç (inclòs un *Neteja*).
   - **Pista:** indica si hi ha cap marca incompatible amb la solució o ressalta el següent pas lògic deduïble.
   - **Comprova:** informa de l'estat actual sense tancar la partida i ofereix l'opció discreta de mostrar la solució amb confirmació prèvia.
   - **Neteja:** buida el tauler amb protecció davant tocs accidentals i possibilitat de desfer.

## Característiques tècniques

- **Un sol fitxer autònom (`index.html`):** HTML5, CSS3 i JavaScript pur amb gràfics vectorials SVG.
- **Generador per creixement de regió + solucionador exacte:** crea circuits recargolats i equilibrats a l'instant i en comprova la unicitat matemàtica.
- ** Ergonomia tàctil i visual:** detecció geomètrica exacta en rombe (sense solapaments als vèrtexs), continuïtat visual del bucle i disseny adaptat a `100dvh` sense desplaçament vertical en mòbil vertical, apaïsat i escriptori.
- **Aplicació instal·lable (PWA):** inclou `manifest.webmanifest`, icones adaptables i `sw.js` per instal·lar el joc a la pantalla d'inici del mòbil i jugar a pantalla completa i sense connexió, amb suggeriment automàtic en obrir-lo des d'un telèfon o tauleta.

## Aplicació didàctica

- **Matemàtiques i lògica (ESO):** deducció a partir de restriccions locals i globals (grau dels vèrtexs, paritat i connexió d'un cicle simple), formulació d'hipòtesis i detecció de contradiccions.
- **Treball cooperatiu:** resolució en parelles verbalitzant la justificació de cada pas abans de marcar l'aresta (*«per què aquesta aresta ha de ser línia o ✕?»*).

## Estructura del projecte

- `index.html`: aplicació completa del joc.
- `manifest.webmanifest` i `sw.js`: metadades d'instal·lació PWA i memòria cau per jugar fora de línia.
- `favicon.svg` i `assets/`: icones de l'aplicació i distintiu de llicència Creative Commons.
- `LICENSE`: detall de la llicència doble del projecte.

## Crèdits i llicència

Joc creat per [Felip Sarroca](https://ja.cat/felipsarroca) amb assistència de la IA.

Aquesta obra té una llicència doble (vegeu [`LICENSE`](LICENSE)):
- **Codi (HTML, CSS i JavaScript):** [GNU AGPLv3 o posterior](LICENSE)
- **Continguts (textos, icones i disseny gràfic):** [Creative Commons BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ca)
