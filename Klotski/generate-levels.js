// Ús: node generate-levels.js [--check]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const rules = require('./klotski-rules');

// Omplir la primera casella lliure evita permutar peces iguals i espais buits.
function enumerate(visit) {
    const groups = [[0], [1, 2, 3, 4], [5], [6, 7, 8, 9]];
    const cells = Array(10);
    const used = [0, 0, 0, 0];
    function fill(board, holes) {
        let cell = 0;
        while (cell < 20 && (board & (1 << cell))) cell++;
        if (cell === 20) {
            visit(cells);
            return;
        }
        if (holes < 2) fill(board | (1 << cell), holes + 1);
        groups.forEach((group, g) => {
            if (used[g] === group.length) return;
            const i = group[used[g]];
            const mask = rules.masks[i][cell];
            if (!mask || (mask & board)) return;
            cells[i] = cell;
            used[g]++;
            fill(board | mask, holes);
            used[g]--;
        });
    }
    fill(0, 0);
}

function neighbors(key) {
    const cells = rules.decode(key);
    const board = rules.occupied(cells);
    const next = [];
    cells.forEach((start, i) => {
        for (const cell of rules.destinations(cells, i, board)) {
            cells[i] = cell;
            next.push(rules.encode(cells));
        }
        cells[i] = start;
    });
    return next;
}

function buildCatalogue() {
    const distance = new Map();
    const queue = [];
    enumerate(cells => {
        const key = rules.encode(cells);
        assert(!distance.has(key));
        const solved = cells[0] === rules.goal;
        distance.set(key, solved ? 0 : -1);
        if (solved) queue.push(key);
    });
    const goals = queue.length;
    // Els moviments són reversibles. La primera visita des de qualsevol
    // sortida dona la distància mínima fins a la victòria més propera.
    for (let head = 0; head < queue.length; head++) {
        const key = queue[head];
        for (const next of neighbors(key)) {
            assert(distance.has(next));
            if (distance.get(next) !== -1) continue;
            distance.set(next, distance.get(key) + 1);
            queue.push(next);
        }
    }

    const groups = [];
    for (const [key, depth] of distance) {
        if (depth <= 0) continue;
        const canonical = rules.canonical(rules.decode(key));
        assert.equal(distance.get(canonical), depth);
        if (canonical === key) (groups[depth - 1] ??= []).push(key);
    }
    // Diversificar els taulers del recorregut principal. La distància visual
    // compta les caselles que canvien de tipus respecte dels últims sis reptes.
    const recent = [];
    function colors(key) {
        const view = Array(20).fill('');
        rules.decode(key).forEach((cell, i) => {
            const mask = rules.masks[i][cell];
            for (let j = 0; j < 20; j++) if (mask & (1 << j)) view[j] = rules.shapes[i].type;
        });
        return view;
    }
    // Dispersar l'ordre lexicogràfic evita encadenar variants que només
    // canvien un soldat de lloc. L'ordre és reproduïble.
    function order(key) {
        let hash = 2166136261;
        for (const letter of key) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
        return hash >>> 0;
    }
    for (const group of groups) {
        assert(group.length);
        group.sort((a, b) => order(a) - order(b) || (a < b ? -1 : Number(a > b)));
        let index = group.indexOf(rules.classic);
        if (index < 0 && !recent.length) index = group.findIndex(key => rules.decode(key)[0] === 9);
        if (index < 0) {
            let best = -1;
            group.forEach((key, i) => {
                const view = colors(key);
                const difference = Math.min(...recent.map(other =>
                    view.reduce((sum, type, j) => sum + Number(type !== other[j]), 0)));
                if (difference > best) { best = difference; index = i; }
            });
        }
        group.unshift(...group.splice(index, 1));
        recent.push(colors(group[0]));
        if (recent.length > 6) recent.shift();
    }
    assert.equal(distance.size, 65880);
    assert.equal(distance.get(rules.classic), 90);
    console.log({ legal: distance.size, solved: goals, unreachable: distance.size - queue.length,
        playable: queue.length - goals, distinct: groups.flat().length, depths: groups.length });
    return groups;
}

const groups = buildCatalogue();
const output = '// Generat per generate-levels.js. Cada fila conté els reptes d’un mateix mínim.\n'
    + 'const LEVEL_GROUPS = [\n' + groups.map(group => '    "' + group.join('') + '"').join(',\n') + '\n];\n';
const target = path.join(__dirname, 'levels-data.js');
if (process.argv.includes('--check')) {
    assert.equal(fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n'), output);
    console.log('Catàleg verificat.');
} else {
    fs.writeFileSync(target, output);
}
