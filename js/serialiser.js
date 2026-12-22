/**
 * serialiser.js – save the current crossword to a downloadable .json file,
 * and load a previously saved .json file back into state.
 */
"use strict";

const Serialiser = (() => {
    function save(filename = "crossword.json") {
        const json = State.toJSON();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function load(file, onDone) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                State.fromJSON(e.target.result);
                if (onDone) onDone(true);
            } catch (err) {
                console.error("Failed to parse crossword JSON", err);
                if (onDone) onDone(false, err);
            }
        };
        reader.onerror = () => {
            if (onDone) onDone(false);
        };
        reader.readAsText(file);
    }

    // ── Autosave (localStorage) ─────────────────────────────────────────────
    const STORAGE_KEY = "vibecrosswords:autosave";
    let autosaveEnabled = false; // stays off until startup restore is done
    let timer = null;

    function writeAutosave() {
        clearTimeout(timer);
        timer = null;
        try {
            localStorage.setItem(STORAGE_KEY, State.toJSON());
        } catch (err) {
            console.warn("Autosave failed", err);
        }
    }

    function scheduleAutosave() {
        if (!autosaveEnabled) return;
        clearTimeout(timer);
        timer = setTimeout(writeAutosave, 300);
    }

    function restoreAutosave() {
        try {
            const json = localStorage.getItem(STORAGE_KEY);
            if (!json) return false;
            State.fromJSON(json);
            return true;
        } catch (err) {
            console.warn("Could not restore autosave", err);
            return false;
        }
    }

    function enableAutosave() {
        autosaveEnabled = true;
        // Flush a pending save if the app is closed or backgrounded
        const flush = () => {
            if (timer) writeAutosave();
        };
        window.addEventListener("pagehide", flush);
        document.addEventListener("visibilitychange", flush);
    }

    return { save, load, scheduleAutosave, restoreAutosave, enableAutosave };
})();
