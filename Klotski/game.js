const $ = id => document.getElementById(id);
const groups = LEVEL_GROUPS.map(row => row.match(/.{10}/g));
const locationByKey = new Map();
groups.forEach((group, d) => group.forEach((key, v) => locationByKey.set(key, { depth: d + 1, variant: v + 1 })));
const pageSize = 12;
const recordsKey = 'klotski-records-v2';
const sessionKey = 'klotski-session-v2';
const fmt = new Intl.NumberFormat('ca-ES', { useGrouping: 'always' });
const movement = n => n === 1 ? '1 moviment' : n + ' moviments';

function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Es pot jugar sense emmagatzematge. */ }
}

function formatTime(seconds) {
    return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

function minimum(a, b) {
    const values = [a, b].filter(n => Number.isSafeInteger(n) && n >= 0);
    return values.length ? Math.min(...values) : null;
}

function mergeRecord(records, key, time, moves) {
    if (!locationByKey.has(key)) return;
    const previous = records[key] || {};
    records[key] = { time: minimum(previous.time, time), moves: minimum(previous.moves, moves) };
}

function readRecords() {
    const records = {};
    for (const [key, record] of Object.entries(read(recordsKey) || {})) {
        if (record && typeof record === 'object') mergeRecord(records, key, record.time, record.moves);
    }
    return records;
}

function drawPreview(canvas, key) {
    canvas.width = 40;
    canvas.height = 50;
    const ctx = canvas.getContext('2d');
    const colors = { main: '#ff6575', vertical: '#66b6ec', horizontal: '#62d8a2', small: '#ffd36b' };
    Klotski.decode(key).forEach((cell, i) => {
        const { type, width, height } = Klotski.shapes[i];
        ctx.fillStyle = colors[type];
        ctx.fillRect(cell % 4 * 10 + 1, Math.floor(cell / 4) * 10 + 1, width * 10 - 2, height * 10 - 2);
    });
}

class SuperSlideGame {
    constructor() {
        this.records = readRecords();
        const legacy = read('superslide-data');
        // Diversos números antics poden identificar el mateix tauler reflectit.
        if (legacy && !read('klotski-migrated-v2')) {
            for (const number of Array.isArray(legacy.completed) ? legacy.completed : []) {
                mergeRecord(this.records, LEGACY_LEVELS[number - 1], legacy.bestTimes?.['l' + number], null);
            }
            write(recordsKey, this.records);
            write('klotski-migrated-v2', true);
        }
        this.board = $('board');
        this.startedAt = null;
        this.interval = null;
        this.drag = null;
        this.bindControls();
        const session = read(sessionKey);
        const initial = locationByKey.has(session?.key) ? session.key : LEGACY_LEVELS[legacy?.level - 1];
        this.load(locationByKey.has(initial) ? initial : groups[0][0], session);
        if (!this.won && !read('superslide-intro')) {
            this.show('modal-howto');
            write('superslide-intro', 1);
        }
    }

    bindControls() {
        $('btn-howto').onclick = () => this.show('modal-howto');
        $('btn-start').onclick = () => $('modal-howto').close();
        $('btn-undo').onclick = () => this.undo();
        $('btn-reset').onclick = () => this.load(this.key);
        $('level-btn').onclick = () => this.openLevels();
        $('btn-close-levels').onclick = () => $('modal-levels').close();
        $('prev-page').onclick = () => { this.page--; this.renderGrid(); };
        $('next-page').onclick = () => { this.page++; this.renderGrid(); };
        $('depth').onchange = () => { this.page = 0; this.renderGrid(); };
        $('btn-classic').onclick = () => this.select(Klotski.classic);
        $('btn-replay').onclick = () => { $('modal-win').close(); this.load(this.key); };
        $('btn-next').onclick = () => {
            $('modal-win').close();
            const next = this.nextDepth();
            if (next) this.load(next);
            else this.openLevels();
        };
        $('btn-variant').onclick = () => {
            const next = this.pendingVariant(this.depth);
            if (next) { $('modal-win').close(); this.load(next); }
        };
        groups.forEach((_, d) => $('depth').add(new Option(movement(d + 1), d + 1)));
        $('modal-win').oncancel = event => event.preventDefault();
        $('modal-levels').addEventListener('close', () => {
            if (this.won && !document.querySelector('dialog[open]')) this.showWin();
        });
        document.querySelectorAll('dialog').forEach(dialog =>
            dialog.addEventListener('close', () => this.syncClock()));
        this.board.onpointerdown = event => this.startDrag(event);
        this.board.onpointermove = event => this.previewDrag(event);
        this.board.onpointerup = event => this.finishDrag(event);
        this.board.onlostpointercapture = () => this.cancelDrag();
        this.board.onpointercancel = () => this.cancelDrag();
        this.board.onkeydown = event => this.keyboard(event);
        document.addEventListener('visibilitychange', () => {
            this.syncClock();
            if (document.hidden) this.save();
        });
        window.addEventListener('pagehide', () => { this.pauseClock(); this.save(); });
        window.addEventListener('pageshow', () => this.syncClock());
        window.addEventListener('storage', event => {
            if (event.key === recordsKey) {
                this.records = readRecords();
                if ($('modal-levels').open) this.renderGrid();
                if ($('modal-win').open) this.showWin();
            }
        });
    }

    show(id) {
        this.cancelDrag();
        this.pauseClock();
        if (!$(id).open) $(id).showModal();
    }

    openLevels() {
        $('depth').value = this.depth;
        this.page = Math.floor((this.variant - 1) / pageSize);
        this.renderGrid();
        this.show('modal-levels');
    }

    renderGrid() {
        const depth = Number($('depth').value);
        const group = groups[depth - 1];
        const completed = group.reduce((sum, key) => sum + Number(!!this.records[key]), 0);
        const start = this.page * pageSize;
        const pages = Math.ceil(group.length / pageSize);
        const grid = $('level-grid');
        grid.replaceChildren();
        group.slice(start, start + pageSize).forEach((key, index) => {
            const number = start + index + 1;
            const btn = document.createElement('button');
            btn.className = 'level-btn';
            const record = this.records[key];
            const active = this.key === key;
            if (active) { btn.classList.add('current'); btn.setAttribute('aria-current', 'true'); }
            if (record) btn.classList.add('completed');
            const parts = ['Variant ' + number];
            if (key === Klotski.classic) parts.push('Hua Rong Dao');
            if (active) parts.push('actual');
            if (record) parts.push('superada');
            if (record?.moves != null) parts.push('rècord de ' + movement(record.moves));
            btn.title = parts.join(' · ');
            btn.setAttribute('aria-label', btn.title);
            const canvas = document.createElement('canvas');
            canvas.setAttribute('aria-hidden', 'true');
            drawPreview(canvas, key);
            btn.append(canvas, String(number));
            btn.onclick = () => this.select(key);
            grid.append(btn);
        });
        $('level-summary').textContent = fmt.format(group.length) + ' variants · ' + fmt.format(completed) + ' superades';
        if (group.length === 1) $('level-summary').textContent = '1 variant · ' + (completed ? 'superada' : 'pendent');
        $('page-indicator').textContent = (this.page + 1) + ' / ' + pages;
        $('prev-page').disabled = this.page === 0;
        $('next-page').disabled = this.page + 1 === pages;
    }

    select(key) {
        $('modal-levels').close();
        if (this.key !== key || this.won) this.load(key);
    }

    pendingVariant(depth) {
        return groups[depth - 1].find(key => !this.records[key]);
    }

    nextDepth() {
        for (let d = this.depth + 1; d <= groups.length; d++) {
            const next = this.pendingVariant(d);
            if (next) return next;
        }
        return null;
    }

    load(key, session = null) {
        this.pauseClock();
        this.cancelDrag();
        this.key = key;
        Object.assign(this, locationByKey.get(key));
        this.cells = Klotski.decode(key);
        this.history = [];
        this.elapsed = 0;
        this.won = false;
        this.started = false;
        if (session?.key === key && Array.isArray(session.path)) {
            for (const entry of session.path) {
                if (!Array.isArray(entry) || this.won) break;
                const [id, to] = entry;
                if (!Number.isInteger(id) || id < 0 || id >= this.cells.length ||
                    !Klotski.destinations(this.cells, id).includes(to)) break;
                this.apply(id, to);
            }
            this.elapsed = minimum(session.elapsed, null) ?? 0;
            this.started = this.history.length > 0 || this.elapsed > 0;
        }
        this.renderBoard();
        this.updateStats();
        this.save();
        if (this.won) {
            this.recordWin();
            this.showWin();
        } else this.syncClock();
    }

    save() {
        write(sessionKey, { key: this.key, elapsed: this.elapsedNow(),
            path: this.history.map(({ id, to }) => [id, to]) });
    }

    elapsedNow() {
        return this.elapsed + (this.startedAt == null ? 0 : Math.floor(performance.now() - this.startedAt));
    }

    pauseClock() {
        if (this.startedAt == null) return;
        this.elapsed = this.elapsedNow();
        this.startedAt = null;
        clearInterval(this.interval);
    }

    syncClock() {
        if (!this.started || this.won || document.hidden || document.querySelector('dialog[open]')) {
            this.pauseClock();
        } else if (this.startedAt == null) {
            this.startedAt = performance.now();
            this.interval = setInterval(() => this.updateTime(), 250);
        }
    }

    updateTime() {
        $('timer').textContent = formatTime(Math.floor(this.elapsedNow() / 1000));
    }

    updateStats() {
        this.updateTime();
        $('moves').textContent = this.history.length;
        $('optimal').textContent = this.depth;
        $('btn-undo').disabled = !this.history.length || this.won;
        $('level-btn').textContent = this.depth + ' · ' + this.variant + ' ▾';
        $('level-btn').setAttribute('aria-label', 'Nivell ' + this.depth + ', variant ' + this.variant + '. Tria un repte');
    }

    renderBoard() {
        this.board.replaceChildren();
        const names = { main: 'Peça vermella', vertical: 'Peça blava', horizontal: 'Peça verda', small: 'Peça groga' };
        Klotski.shapes.forEach(({ type, width, height }, i) => {
            const button = document.createElement('button');
            button.className = 'piece ' + type;
            button.dataset.id = i;
            button.dataset.name = names[type];
            button.style.setProperty('--w', width);
            button.style.setProperty('--h', height);
            this.board.append(button);
            this.position(i);
        });
    }

    position(id, cell = this.cells[id]) {
        const el = this.board.children[id];
        const col = cell % 4;
        const row = Math.floor(cell / 4);
        el.style.setProperty('--x', col);
        el.style.setProperty('--y', row);
        el.setAttribute('aria-label', el.dataset.name + ', fila ' + (row + 1) + ', columna ' + (col + 1));
    }

    startDrag(event) {
        const piece = event.target.closest('.piece');
        if (!piece || !event.isPrimary || event.button !== 0 || this.won || this.drag) return;
        const id = Number(piece.dataset.id);
        const gap = parseFloat(getComputedStyle(this.board).columnGap);
        this.drag = { pointer: event.pointerId, id, x: event.clientX, y: event.clientY,
            step: (piece.getBoundingClientRect().width + gap) / Klotski.shapes[id].width,
            legal: Klotski.destinations(this.cells, id), target: this.cells[id] };
        piece.setPointerCapture(event.pointerId);
        piece.classList.add('dragging');
    }

    previewDrag(event) {
        const drag = this.drag;
        if (!drag || drag.pointer !== event.pointerId) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        const horizontal = Math.abs(dx) > Math.abs(dy);
        const delta = horizontal ? dx : dy;
        const step = (horizontal ? 1 : 4) * Math.sign(delta);
        const count = Math.round(Math.abs(delta) / drag.step);
        let target = this.cells[drag.id];
        for (let n = 0; n < count && drag.legal.includes(target + step); n++) target += step;
        drag.target = target;
        this.position(drag.id, target);
    }

    cancelDrag() {
        if (!this.drag) return;
        const { id, pointer } = this.drag;
        this.drag = null;
        const piece = this.board.children[id];
        if (piece.hasPointerCapture(pointer)) piece.releasePointerCapture(pointer);
        piece.classList.remove('dragging');
        this.position(id);
    }

    finishDrag(event) {
        if (this.drag?.pointer !== event.pointerId) return;
        this.previewDrag(event);
        const { id, target } = this.drag;
        this.cancelDrag();
        this.move(id, target);
    }

    keyboard(event) {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[event.key];
        if (!step || this.won || this.drag || !event.target.matches('.piece')) return;
        event.preventDefault();
        const id = Number(event.target.dataset.id);
        const legal = Klotski.destinations(this.cells, id);
        let target = this.cells[id];
        do {
            if (!legal.includes(target + step)) break;
            target += step;
        } while (event.shiftKey);
        this.move(id, target);
    }

    apply(id, to) {
        this.history.push({ id, from: this.cells[id], to });
        this.cells[id] = to;
        this.won = this.cells[0] === Klotski.goal;
    }

    move(id, target) {
        if (this.won || target === this.cells[id]) return;
        this.apply(id, target);
        this.position(id);
        this.started = true;
        this.syncClock();
        this.updateStats();
        this.save();
        if (this.won) {
            this.recordWin();
            this.showWin();
            this.launchConfetti();
            this.playWinSound();
        }
    }

    undo() {
        if (!this.history.length || this.won) return;
        this.cancelDrag();
        const { id, from } = this.history.pop();
        this.cells[id] = from;
        this.position(id);
        this.updateStats();
        this.save();
    }

    recordWin() {
        Object.assign(this.records, readRecords());
        mergeRecord(this.records, this.key, Math.floor(this.elapsed / 1000), this.history.length);
        write(recordsKey, this.records);
    }

    showWin() {
        $('win-title').textContent = this.key === Klotski.classic ? 'Hua Rong Dao superat!' : 'Nivell ' + this.depth + ' · Variant ' + this.variant + ' superada!';
        $('win-time').textContent = formatTime(Math.floor(this.elapsed / 1000));
        $('win-moves').textContent = movement(this.history.length);
        const record = this.records[this.key];
        $('win-result').textContent = (this.history.length === this.depth ? 'Solució òptima!' : 'Mínim del repte: ' + movement(this.depth) + '.') +
            ' Millors marques: ' + movement(record.moves) + ' i ' + formatTime(record.time) + '.';
        $('btn-variant').hidden = !this.pendingVariant(this.depth);
        $('btn-next').textContent = this.nextDepth() ? 'Nivell següent' : 'Tria un repte';
        this.show('modal-win');
    }

    launchConfetti() {
        const container = document.getElementById('confetti');
        container.innerHTML = '';

        const colors = ['#ff6b81', '#5dade2', '#58d68d', '#f7dc6f', '#bb8fce'];

        for (let i = 0; i < 80; i++) {
            const p = document.createElement('div');
            p.className = 'confetti-piece';
            p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            p.style.left = `${Math.random() * 100}%`;
            p.style.animationDelay = `${Math.random() * 0.5}s`;
            p.style.animationDuration = `${2 + Math.random() * 2}s`;
            if (Math.random() > 0.5) p.style.borderRadius = '50%';
            container.appendChild(p);
        }

        setTimeout(() => container.innerHTML = '', 4000);
    }

    playWinSound() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.frequency.value = freq;
                osc.type = 'sine';
                const t = ctx.currentTime + i * 0.12;
                gain.gain.setValueAtTime(0.15, t);
                gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
                osc.start(t);
                osc.stop(t + 0.25);
            });
        } catch (e) { }
    }


}

document.addEventListener('DOMContentLoaded', () => { window.game = new SuperSlideGame(); });
