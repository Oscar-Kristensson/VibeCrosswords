/**
 * state.js – single source of truth for the crossword builder.
 * All modules read/write through this object.
 */
"use strict";

const State = (() => {
    const _state = {
        // Grid dimensions
        width: 18,
        height: 25,

        // Design settings
        settings: {
            hintFontSize: 9,
            letterFontSize: 18,
            fontFamily: "'Helvetica Neue', sans-serif",
            blockedColor: "#b0b0b0",
            hintBg: "#f2f2f2",
            hintColor: "#222222",
            lineColor: "#333333",
            letterColor: "#1a1a2e",
        },

        /**
         * cells: sparse map keyed "col,row"
         * Values: { state: 'empty'|'blocked'|'hint'|'letter', hint?: string, letter?: string }
         * 'hint' and 'letter' states are derived from word entries – not set manually.
         */
        cells: {},

        /**
         * arrows: sparse map keyed "col,row"
         * Value: { TL?: arrow, TR?: arrow, BL?: arrow, BR?: arrow }
         * arrow: { direction: 'right'|'left'|'up'|'down', _auto?: true }
         * Max one arrow per corner.
         */
        arrows: {},

        /**
         * bars: sparse map keyed "col,row,side" where side is 'right'|'bottom'.
         * A bar marks a thick divider on that edge of the cell, without blocking
         * either cell. Canonical form only — the left edge of a cell is represented
         * as the 'right' bar of its left neighbour, and the top edge as the
         * 'bottom' bar of its neighbour above.
         */
        bars: {},

        /**
         * words: array of word entry objects
         * {
         *   id, direction: 'across'|'down',
         *   col, row,        // coordinate of the FIRST LETTER (not the hint)
         *   word, hint,
         *   hintSide: 'left'|'right'|'up'|'down'  // which side of the first letter the hint cell sits on
         * }
         */
        words: [],

        // Next word ID counter
        _nextId: 1,
    };

    // ── Accessors ───────────────────────────────────────────────────────────────

    function getCell(col, row) {
        return _state.cells[`${col},${row}`] || { state: "empty" };
    }

    function setCell(col, row, data) {
        const key = `${col},${row}`;
        _state.cells[key] = { ...(_state.cells[key] || {}), ...data };
    }

    function clearCell(col, row) {
        delete _state.cells[`${col},${row}`];
    }

    function getArrow(col, row, anchor) {
        const arrow = _state.arrows[`${col},${row}`]?.[anchor];
        return arrow ? { ...arrow, anchor } : null;
    }

    function getArrows(col, row) {
        return Object.entries(_state.arrows[`${col},${row}`] || {}).map(
            ([anchor, arrow]) => ({ ...arrow, anchor }),
        );
    }

    // Pass null as arrow to remove the arrow in that corner.
    function setArrow(col, row, anchor, arrow) {
        const key = `${col},${row}`;
        const corners = _state.arrows[key] || {};
        if (arrow) corners[anchor] = arrow;
        else delete corners[anchor];

        if (Object.keys(corners).length) _state.arrows[key] = corners;
        else delete _state.arrows[key];
    }

    // Converts the old one-arrow-per-cell format ({ anchor, direction }).
    function migrateArrows(arrows) {
        const result = {};
        for (const [key, value] of Object.entries(arrows)) {
            if (value.anchor) {
                const { anchor, ...arrow } = value;
                result[key] = { [anchor]: arrow };
            } else {
                result[key] = value;
            }
        }
        return result;
    }

    function getBar(col, row, side) {
        return !!_state.bars[`${col},${row},${side}`];
    }

    function setBar(col, row, side, on) {
        const key = `${col},${row},${side}`;
        if (on) {
            _state.bars[key] = true;
        } else {
            delete _state.bars[key];
        }
    }

    function toggleBar(col, row, side) {
        setBar(col, row, side, !getBar(col, row, side));
    }

    function nextId() {
        return _state._nextId++;
    }

    // ── Grid manipulation ────────────────────────────────────────────────────────

    function resetGrid(width, height) {
        _state.width = width;
        _state.height = height;
        _state.cells = {};
        _state.arrows = {};
        _state.bars = {}; // ADDED
        _state.words = [];
        _state._nextId = 1;
    }

    // ── Serialisation ────────────────────────────────────────────────────────────

    function toJSON() {
        return JSON.stringify(
            {
                version: 5,
                width: _state.width,
                height: _state.height,
                settings: { ..._state.settings },
                cells: { ..._state.cells }, // This stores some unnecessary data and should be fixed
                arrows: { ..._state.arrows },
                bars: { ..._state.bars }, // ADDED
                words: _state.words.map((w) => ({ ...w })),
                _nextId: _state._nextId,
            },
            null,
            2,
        );
    }

    // Coordinate offset from the old hint position to the new first-letter
    // position, used only when migrating version <= 2 files.
    const LEGACY_FIRST_LETTER_OFFSET = {
        across: { dc: 1, dr: 0 },
        down: { dc: 0, dr: 1 },
    };

    function fromJSON(json) {
        const d = typeof json === "string" ? JSON.parse(json) : json;
        const version = d.version || 1;

        _state.width = d.width || 12;
        _state.height = d.height || 12;
        _state.settings = { ..._state.settings, ...(d.settings || {}) };
        _state.arrows = migrateArrows(d.arrows || {});
        _state.bars = d.bars || {}; // ADDED — defaults to empty for old files
        _state.words = (d.words || []).map((w) => ({ ...w }));
        _state._nextId = d._nextId || _state.words.length + 1;

        if (version <= 2) {
            // Old files stored the HINT position in col/row, with the first letter
            // immediately after it in the word's own direction (no hintSide concept
            // existed). Convert each word's col/row to the new first-letter
            // convention, and set hintSide to match the word's direction so the
            // hint lands back in the same spot it used to occupy.
            _state.words = _state.words.map((w) => {
                const offset =
                    LEGACY_FIRST_LETTER_OFFSET[w.direction] ||
                    LEGACY_FIRST_LETTER_OFFSET.across;
                return {
                    ...w,
                    col: w.col + offset.dc,
                    row: w.row + offset.dr,
                    hintSide: w.direction === "across" ? "left" : "up",
                };
            });
            // Derived cells/arrows from the old format don't match the new model —
            // discard them; they'll be fully recomputed by Words.rebuildGridFromWords()
            // right after load (see ui.js load handler).
            _state.cells = {};
        } else {
            _state.cells = d.cells || {};
        }
    }

    // Public API
    return {
        get width() {
            return _state.width;
        },
        get height() {
            return _state.height;
        },
        get settings() {
            return _state.settings;
        },
        get cells() {
            return _state.cells;
        },
        get arrows() {
            return _state.arrows;
        },
        get bars() {
            return _state.bars;
        }, // ADDED
        get words() {
            return _state.words;
        },

        getCell,
        setCell,
        clearCell,
        getArrow,
        getArrows,
        setArrow,
        getBar,
        setBar,
        toggleBar, // ADDED
        nextId,
        resetGrid,
        toJSON,
        fromJSON,
    };
})();
