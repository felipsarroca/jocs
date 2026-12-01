// Una casella és un enter de 0 a 19, d'esquerra a dreta i de dalt a baix.
const Klotski = (() => {
    const cols = 4;
    const rows = 5;
    const main = { type: 'main', width: 2, height: 2 };
    const vertical = { type: 'vertical', width: 1, height: 2 };
    const horizontal = { type: 'horizontal', width: 2, height: 1 };
    const small = { type: 'small', width: 1, height: 1 };
    const shapes = [main, vertical, vertical, vertical, vertical, horizontal, small, small, small, small];
    const goal = 13;

    // Una màscara per posició permet comprovar tot el rectangle en un sol pas.
    const masks = shapes.map(({ width, height }) => Array.from({ length: cols * rows }, (_, cell) => {
        if (cell % cols + width > cols || Math.floor(cell / cols) + height > rows) return 0;
        let mask = 0;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) mask |= 1 << (cell + y * cols + x);
        }
        return mask;
    }));

    function encode(cells) {
        const letters = cells.map(cell => String.fromCharCode(65 + cell));
        return letters[0] + letters.slice(1, 5).sort().join('') + letters[5] + letters.slice(6).sort().join('');
    }

    function decode(key) {
        return Array.from(key, ch => ch.charCodeAt(0) - 65);
    }

    function canonical(cells) {
        const key = encode(cells);
        const mirror = encode(cells.map((cell, i) => cell - 2 * (cell % cols) + cols - shapes[i].width));
        return key < mirror ? key : mirror;
    }

    function occupied(cells) {
        return cells.reduce((board, cell, i) => board | masks[i][cell], 0);
    }

    // Totes les parades legals (també les intermèdies) d'un lliscament recte.
    function destinations(cells, i, board = occupied(cells)) {
        const start = cells[i];
        const others = board ^ masks[i][start];
        const result = [];
        for (const step of [-1, 1, -cols, cols]) {
            for (let cell = start + step; cell >= 0 && cell < cols * rows; cell += step) {
                if (Math.abs(step) === 1 && Math.floor(cell / cols) !== Math.floor(start / cols)) break;
                const footprint = masks[i][cell];
                if (!footprint || (footprint & others)) break;
                result.push(cell);
            }
        }
        return result;
    }

    const classic = canonical([1, 0, 3, 8, 11, 9, 16, 13, 14, 19]);
    return { cols, rows, goal, shapes, masks, encode, decode, canonical, occupied, destinations, classic };
})();

if (typeof module !== 'undefined') module.exports = Klotski;
