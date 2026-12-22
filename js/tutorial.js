/**
 * tutorial.js – step-by-step help shown in a modal.
 */
"use strict";

const Tutorial = (() => {
    const STEPS = [
        [
            "Welcome",
            "In a Scandinavian crossword the clues sit inside the grid, in hint cells. This short guide shows how to build one. Your work is autosaved in this browser.",
        ],
        [
            "Add words",
            "Click “+ Add word” or double-click an empty cell. Set the direction, the column and row of the first letter, the word and the clue.",
        ],
        [
            "Place the hint",
            "“Hint side” chooses which neighbour of the first letter holds the clue. Keep it inside the grid, or the clue won’t show. Clashing letters turn red.",
        ],
        [
            "Block cells",
            "Right-click an empty cell to block it. Right-click again to clear it.",
        ],
        [
            "Arrows",
            "Arrows are added automatically for words. To add your own, click “↗ Arrows”, click a cell, pick a corner and direction, then “Place”. Click “↗ Arrows” again to finish.",
        ],
        [
            "Bars",
            "Click “▊ Bars”, then click near a cell edge to add or remove a word-ending bar. Click “▊ Bars” again to finish.",
        ],
        [
            "Design",
            "“⚙ Design” changes grid size, fonts and colours. Changing the size clears the puzzle. Drag the divider next to the word list to resize it.",
        ],
        [
            "Save and export",
            "“💾 Save” downloads a JSON file and “📂 Load” opens it again. “📄 Export PDF” makes a printable puzzle, with an optional answer key.",
        ],
    ];

    let step = 0;

    function show() {
        const [title, text] = STEPS[step];
        document.getElementById("tut-title").textContent = title;
        document.getElementById("tut-text").textContent = text;
        document.getElementById("tut-count").textContent =
            `${step + 1} / ${STEPS.length}`;
        document.getElementById("tut-back").disabled = step === 0;
        document.getElementById("tut-next").textContent =
            step === STEPS.length - 1 ? "Done" : "Next";
    }

    function init() {
        const modal = document.getElementById("modal-tutorial");

        document.getElementById("btn-help").addEventListener("click", () => {
            step = 0;
            show();
            modal.classList.remove("hidden");
        });

        document.getElementById("tut-back").addEventListener("click", () => {
            step = Math.max(0, step - 1);
            show();
        });

        document.getElementById("tut-next").addEventListener("click", () => {
            if (step === STEPS.length - 1) {
                modal.classList.add("hidden");
                return;
            }
            step++;
            show();
        });
    }

    return { init };
})();
