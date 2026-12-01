// Comprovació independent del generador i de les regles que fa servir el navegador.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function data(file, name) {
    return vm.runInNewContext(fs.readFileSync(path.join(__dirname, file), 'utf8') + '\n' + name);
}

const widths  = [2, 1, 1, 1, 1, 2, 1, 1, 1, 1];
const heights = [2, 2, 2, 2, 2, 1, 1, 1, 1, 1];
function keyOf(cells) {
    const letters = cells.map(p => String.fromCharCode(65 + p));
    return [letters[0], ...letters.slice(1, 5).sort(), letters[5], ...letters.slice(6).sort()].join('');
}

function footprint(id, x, y) {
    const result = [];
    if (x < 0 || y < 0 || x + widths[id] > 4 || y + heights[id] > 5) return result;
    for (let dy = 0; dy < heights[id]; dy++) {
        for (let dx = 0; dx < widths[id]; dx++) result.push(4 * (y + dy) + x + dx);
    }
    return result;
}

const tiles = widths.map((_, i) => Array.from({ length: 20 }, (_, cell) => footprint(i, cell % 4, cell >> 2)));

test('Tots els reptes resolubles, una vegada i amb el mínim exacte', () => {
    const distance = new Map();
    const queue = [];
    // Fixar la peça vermella a la sortida. Posar la resta de peces per ordre
    // de tipus i de posició deixa els dos buits de manera implícita.
    const cells = [13];
    const occupied = Array(20).fill(false);
    for (const p of tiles[0][13]) occupied[p] = true;
    function place(i) {
        if (i === 10) {
            queue.push(keyOf(cells));
            distance.set(keyOf(cells), 0);
            return;
        }
        const sameAsPrevious = (i >= 2 && i <= 4) || i >= 7;
        for (let p = sameAsPrevious ? cells[i - 1] + 1 : 0; p < 20; p++) {
            const tile = tiles[i][p];
            if (!tile.length || tile.some(j => occupied[j])) continue;
            cells[i] = p;
            tile.forEach(j => { occupied[j] = true; });
            place(i + 1);
            tile.forEach(j => { occupied[j] = false; });
        }
    }
    place(1);
    assert.equal(queue.length, 6795);

    for (let head = 0; head < queue.length; head++) {
        const key = queue[head];
        const positions = Array.from(key, ch => ch.charCodeAt(0) - 65);
        const board = Array(20).fill(-1);
        positions.forEach((p, i) => tiles[i][p].forEach(j => { board[j] = i; }));
        positions.forEach((p, i) => {
            for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
                let x = p % 4, y = p >> 2;
                for (;;) {
                    x += dx;
                    y += dy;
                    const dest = footprint(i, x, y);
                    if (!dest.length || dest.some(j => board[j] !== -1 && board[j] !== i)) break;
                    positions[i] = 4 * y + x;
                    const next = keyOf(positions);
                    if (!distance.has(next)) {
                        distance.set(next, distance.get(key) + 1);
                        queue.push(next);
                    }
                }
            }
            positions[i] = p;
        });
    }

    const groups = data('levels-data.js', 'LEVEL_GROUPS');
    const seen = new Set();
    groups.forEach((row, depth) => {
        assert(row.length > 0 && row.length % 10 === 0);
        for (const key of row.match(/.{10}/g)) {
            const reflected = keyOf(Array.from(key, (letter, i) => {
                const p = letter.charCodeAt(0) - 65;
                return (p >> 2) * 4 + 4 - widths[i] - (p % 4);
            }));
            assert(!seen.has(key) && !seen.has(reflected));
            for (const k of [key, reflected]) {
                assert.equal(distance.get(k), depth + 1);
                seen.add(k);
            }
        }
    });
    for (const [key, depth] of distance) assert.equal(seen.has(key), depth > 0);
    const legacy = data('legacy-levels.js', 'LEGACY_LEVELS');
    assert.equal(legacy.length, 400);
    assert(legacy.every(key => seen.has(key)));
    assert.equal(groups[89].slice(0, 10), legacy[399]);
    assert.equal(groups.length, 101);
});
