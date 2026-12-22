/**
 * panel.js – resizable word panel. The chosen width is remembered.
 */
"use strict";

const Panel = (() => {
    const STORAGE_KEY = "vibecrosswords:panel-width";
    const DEFAULT_W = 530;
    const MIN_W = 420;
    const GRID_MIN_W = 480; // space reserved for the grid

    let preferred = DEFAULT_W;
    let frame = null;

    // Applies the width, clamped to what the window allows.
    function apply(px) {
        const max = Math.max(MIN_W, window.innerWidth - GRID_MIN_W);
        const width = Math.round(Math.min(max, Math.max(MIN_W, px)));
        document.documentElement.style.setProperty("--panel-w", width + "px");
        return width;
    }

    function save() {
        try {
            localStorage.setItem(STORAGE_KEY, preferred);
        } catch (err) {
            console.warn("Could not save panel width", err);
        }
    }

    function scheduleRender() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = null;
            Grid.render();
        });
    }

    function init() {
        const handle = document.getElementById("panel-resizer");

        try {
            preferred = Number(localStorage.getItem(STORAGE_KEY)) || DEFAULT_W;
        } catch (err) {
            console.warn("Could not read panel width", err);
        }
        apply(preferred);

        handle.addEventListener("pointerdown", (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            handle.setPointerCapture(e.pointerId);
            document.body.classList.add("resizing");
        });

        handle.addEventListener("pointermove", (e) => {
            if (!handle.hasPointerCapture(e.pointerId)) return;
            preferred = apply(window.innerWidth - e.clientX);
            scheduleRender();
        });

        handle.addEventListener("lostpointercapture", () => {
            document.body.classList.remove("resizing");
            save();
        });

        handle.addEventListener("dblclick", () => {
            preferred = DEFAULT_W;
            apply(preferred);
            save();
            Grid.render();
        });

        // main.js already re-renders the grid on window resize.
        window.addEventListener("resize", () => apply(preferred));
    }

    return { init };
})();
