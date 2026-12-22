/**
 * edges.js – handles "Bar mode" toggle. While active, clicking near an
 * edge of a cell toggles a divider bar on that edge (marks a word ending
 * without blocking either cell). No popover — single click = toggle.
 */
"use strict";

const Edges = (() => {
    const btnToggle = document.getElementById("btn-bar-mode");
    let active = false;

    function toggle() {
        active = !active;
        btnToggle.classList.toggle("active", active);
        Grid.setBarMode(active);
    }

    function onBarClick(col, row, side) {
        State.toggleBar(col, row, side);
        Grid.render();
    }

    function init() {
        btnToggle.addEventListener("click", toggle);
        Grid.setBarClickHandler(onBarClick);
    }

    function isActive() {
        return active;
    }

    return { init, isActive };
})();
