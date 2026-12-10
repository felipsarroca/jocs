# Propostes de millora — SlitherLink

Data de l'anàlisi: 10 de desembre de 2026  
Estat: Aplicades les propostes 2 a 16 (10-12-2026). La proposta 1 (caselles buides) es deixa descartada per ara per mantenir tots els números i els `0` visibles; mides fixades a 4×4, 5×5, 7×7, 9×9 i 11×11.

> **Criteri general:** No afegir funcions supèrflues que compliquin el joc original. Fer que el que ja hi ha funcioni molt millor en nivells, jugabilitat, ús tàctil al mòbil, adaptació a totes les pantalles, estètica i llengua.

---

## A. Nivells i generador de puzles

1. **Caselles buides i dificultat lògica real (no només graelles més grans)**
   - **Diagnòstic:** `generatePuzzle` (`index.html`, línies 406–425) posa número al **100 % de les caselles** (tot i que `loadPuzzle`, a la línia 457, ja preveia valors `null`), i als nivells alts el **51,2 % del tauler són `0`**. Amb totes les pistes visibles gairebé no cal raonament global: *Molt difícil* no és més exigent lògicament que *Fàcil*, només és més llarg i mecànic.
   - **Proposta:** Ocultar pistes deixant caselles en blanc (~65 % de pistes visibles a *Molt fàcil* fins a ~35–40 % a *Molt difícil*) i validar cada tauler amb un **solucionador lògic integrat** que garanteixi **solució única** i resolubilitat per deducció (sense haver d'endevinar a l'atzar).

2. **Generació instantània (< 30 ms) sense congelar el navegador**
   - **Diagnòstic:** El bucle síncron de fins a 1.000 arbres generadors de Wilson descartats (`index.html`, línia 408) bloqueja el fil principal del navegador. En proves empíriques en PC d'escriptori:
     - *Molt fàcil* (4×4 / 5×5): mitjana 2,4 ms (màx. 12 ms) · 35,2 % de zeros.
     - *Fàcil* (6×6 / 7×7): mitjana 15,4 ms (màx. 138 ms) · 43,0 % de zeros.
     - *Normal* (8×8 / 9×9): mitjana 32,0 ms (màx. 157 ms) · 47,1 % de zeros.
     - *Difícil* (10×10 / 11×11): mitjana 177,4 ms (**màx. 1.008 ms**) · 51,2 % de zeros.
     - *Molt difícil* (12×12 / 13×13): mitjana **1.335,7 ms** (**màx. 4.305 ms**) · 51,2 % de zeros. En un mòbil pot bloquejar la pàgina entre 8 i 10 segons.
   - **Proposta:** Generar el bucle fent créixer/deformar una regió interior connectada (sempre produeix un circuit ric i ben repartit pel tauler al primer intent, en pocs mil·lisegons) i podar pistes tot seguit.

3. **Mides de graella pensades també per al dit al mòbil**
   - **Diagnòstic:** A `difficultySettings` (`index.html`, línies 330–334), les mides 12×12 i 13×13 deixen les arestes a menys de 22 px d'amplada en pantalles de mòbil.
   - **Proposta:** Ajustar l'escala dels 5 nivells combinant mida còmoda i dificultat lògica real:
     - **Molt fàcil:** 4×4
     - **Fàcil:** 5×5
     - **Normal:** 6×6 o 7×7
     - **Difícil:** 8×8
     - **Molt difícil:** 9×9 o 10×10 (amb pistes escasses i deduccions encadenades).

---

## B. Jugabilitat

4. **Detecció automàtica de victòria en tancar el bucle**
   - **Diagnòstic:** El joc obliga a prémer «Comprovar» quan s'acaba el puzle, i `checkSolution` (`index.html`, línies 518–530) només compara literalment les arestes marcades contra l'array `solutionEdges`.
   - **Proposta:** Validar les regles reals del joc a cada moviment (totes les pistes numèriques satisfetes + tots els vèrtexs amb grau 0 o 2 + un únic cicle tancat connectat) i donar el puzle per resolt automàticament en traçar l'última línia correcta.

5. **«Comprova» no destructiu (que ajudi a corregir en comptes d'acabar la partida)**
   - **Diagnòstic:** Si falta una sola línia i es prem «Comprovar», `checkSolution` (`index.html`, línies 526–529) crida `showFinalSolution` i `setupForGameOver`: pinta tota la solució a sobre i bloqueja el tauler impedint rectificar.
   - **Proposta:** Que «Comprova» mantingui la partida oberta, indiqui quin és el problema concret (*números que no quadren*, *línies obertes*, *bifurcacions* o *més d'un bucle separat*) i ressalti els punts en conflicte. (Si l'usuari es vol rendir i veure la solució, oferir-ho només amb confirmació explícita).

6. **«Pista» útil de debò i estat visual subtil dels números**
   - **Diagnòstic:** `showHint` (`index.html`, línies 578–583) pinta de **vermell d'error** tots els números que encara no tenen el recompte final de línies (al principi de la partida, gairebé tot el tauler surt vermell durant 2,5 s) i no orienta sobre per on continuar.
   - **Proposta:**
     - Mentre es juga, atenuar discretament els números ja satisfets i marcar en vermell només les **contradiccions reals** (un número amb massa línies, un número sense prou arestes lliures per excés de `✕`, o un vèrtex amb 3–4 línies).
     - En prémer **Pista**: si hi ha alguna marca del jugador incompatible amb la solució, assenyalar-la; si tot el que porta és correcte, ressaltar **un sol pas lògic següent** (una casella o aresta deduïble).

7. **Botó «Desfés» i protecció de «Neteja»**
   - **Diagnòstic:** No hi ha manera de desfer un toc equivocat ni una prova de diverses línies, i `clearPuzzle` (`index.html`, línies 593–596) esborra tota la partida d'un sol clic accidental sense confirmació ni marxa enrere.
   - **Proposta:** Afegir **Desfés** (també amb `Ctrl+Z` / `Cmd+Z`) amb pila d'historial, de manera que fins i tot un «Neteja» es pugui desfer (o demani confirmació ràpida).

8. **Tocar un número satisfet per completar amb `✕` i traç per lliscament**
   - **Diagnòstic:** Envoltar els `0` amb quatre `✕` o rematar números ja completats obliga a fer desenes de clics repetitius.
   - **Proposta:** Sense afegir cap botó extra a la pantalla:
     - Tocar o clicar un número que ja té les seves línies fetes (qualsevol `0`, o p. ex. un `2` amb 2 línies) omple automàticament amb `✕` les seves arestes buides.
     - Mantenir premut i lliscar el ratolí o el dit permet marcar diverses arestes seguides d'una sola passada.

---

## C. Ús amb el mòbil i pantalles tàctils

9. **Poder marcar `✕` còmodament amb un sol dit**
   - **Diagnòstic:** Les `✕` depenen exclusivament de l'esdeveniment `contextmenu` / clic dret (`index.html`, línia 504). A iOS Safari no funciona de manera fiable sobre SVG i a Android exigeix pulsacions llargues molt lentes.
   - **Proposta:** Implementar **cicle al toc** (`Buit → Línia → ✕ → Buit`) **i/o** un commutador ràpid i net **`[ ━ Línia | ✕ Descarta ]`** per quan es volen posar moltes `✕` seguides d'un sol toc, conservant sempre el clic dret del ratolí a l'ordinador com a drecera directa per a `✕`.

10. **Zones tàctils en rombe sense solapament als vèrtexs**
    - **Diagnòstic:** A `createEdge` (`index.html`, línies 495–498), cada àrea clicable és una `<line>` amb `stroke-width: cellSize * 0.5` de vèrtex a vèrtex. Prop de cada cantonada se solapen fins a 4 àrees i les verticals (creades després de les horitzontals a la línia 467) roben els tocs a les horitzontals.
    - **Proposta:** Detectar l'aresta tocada per **partició geomètrica en rombe / distància exacta al segment més proper**. S'eliminen el 100 % dels falsos tocs a prop dels vèrtexs.

11. **Evitar zoom i seleccions accidentals en tocar ràpid al mòbil**
    - **Diagnòstic:** Dos tocs seguits sobre una aresta poden disparar el *double-tap zoom* del navegador mòbil o el ressaltat blau de toc.
    - **Proposta:** Aplicar `touch-action: none`, `user-select: none`, `-webkit-user-select: none` i `-webkit-tap-highlight-color: transparent` a `#gameContainer` i `#gameSVG`.

---

## D. Adaptació a les pantalles

12. **Zero desplaçament vertical (`100dvh`) en mòbil vertical, apaïsat i escriptori**
    - **Diagnòstic:** En mòbil vertical els controls queden tallats i cal fer scroll (títol gran, `#message` reservant espai buit, 6 botons apilats). A més, `#gameContainer` (`index.html`, línies 175–186) usa `width: clamp(280px, 85vw, 65vh)` amb `padding: 15px` sense `box-sizing: border-box`, i en mòbil apaïsat (< 800 px d'ample) es manté en una sola columna molt alta.
    - **Proposta:**
      - Aplicar `box-sizing: border-box` global i usar `100dvh`.
      - En **mòbil vertical**: capçalera compacta d'una sola línia (títol + selector de nivell + botó `?`), tauler maximitzat al centre i barra d'accions compacta a sota, tot visible sense scroll.
      - En **escriptori i mòbil/tauleta apaïsats**: dues columnes equilibrades amb el tauler ajustat a `min(amplada disponible, alçada disponible)`.

---

## E. Estètica, tauler i llengua

13. **Gruixos proporcionals, continuïtat del bucle i `✕` discretes al tauler SVG**
    - **Diagnòstic:** Tres defectes gràfics a `loadPuzzle` (`index.html`, línies 441–491):
      1. La graella de fons té `stroke-width="1"` fix, mentre que la línia del jugador és `cellSize * 0.1`: en 12×12 (`0.83`) i 13×13 (`0.77`), **el traç del jugador és més prim que la graella de fons (`1.0`)**.
      2. Els punts grisos `#aaa` es dibuixen **a sobre** del traç blau (línies 469–473), tallant visualment el bucle a cada vèrtex.
      3. Les `✕` són elements `<text>` en **vermell intens (`#dc3545`)**, que omplen el tauler de vermell com si tot fossin errors i es descentren verticalment segons el navegador (Safari vs. Chrome).
    - **Proposta:** Escalar la graella de fons proporcionalment a `cellSize`, acolorir els vèrtexs actius amb el mateix blau del bucle perquè formi un fil continu impecable, dibuixar les `✕` amb dos petits traços vectorials SVG centrats en **gris-blavós suau** (reservant el vermell només per als errors), i donar un suau tint translúcid a l'interior del bucle en resoldre'l.

14. **Jerarquia cromàtica neta als botons i icones de línia coherents**
    - **Diagnòstic:** Els 6 controls tenen 6 colors llampants diferents alhora (turquesa, blau, verd, lila, groc, cian) en majúscules que competeixen visualment amb el tauler, i l'SVG de `Nou Puzzle` (línia 291) té el traç trencat.
    - **Proposta:** Conservar l'estètica clara i translúcida del fons, però amb un sol color d'accent principal (blau-indi coherent amb el títol) i botons secundaris nets amb superfícies clares, vores fines i un joc homogeni d'icones de línia (`stroke`).

15. **Centrat i llegibilitat de `favicon.svg`**
    - **Diagnòstic:** A `favicon.svg` (línies 10–29), els punts van de `12` a `48` dins un `viewBox="0 0 64 64"` (marge de `12` a dalt i a l'esquerra, però `16` a baix i a la dreta: queda descentrat).
    - **Proposta:** Centrar exactament la graella i el bucle dins el `viewBox` i ajustar-ne les proporcions perquè es vegi equilibrat i nítid a 16×16 px.

16. **Correcció lingüística, títol de la pestanya i peu**
    - **Diagnòstic:**
      - `<title>` encara diu `"Slither Link - Estètica Aurora"` (`index.html`, línia 7).
      - A la interfície surt `"Nou Puzzle"` (en català normatiu és *puzle*), `"Com Jugar a Slither Link"` (majúscules a l'anglesa) i infinitius als botons (`Comprovar`, `Netejar`, `Jugar de nou`).
      - El peu no porta l'enllaç a `ja.cat/felipsarroca` ni la llicència coherent amb la resta del recull de jocs.
    - **Proposta:** Deixar `<title>SlitherLink</title>` (coherent amb el portal de jocs), normalitzar tots els textos de la interfície (**Nou puzle**, **Comprova**, **Pista**, **Desfés**, **Neteja**, **Com es juga a SlitherLink**), unificar el peu discret i actualitzar `README.md` d'acord amb les millores aplicades.
