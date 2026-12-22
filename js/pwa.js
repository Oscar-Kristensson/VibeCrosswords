/**
 * pwa.js – registers the service worker and announces updates.
 */
"use strict";

if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", async () => {
        const notify = () =>
            UI.showToast(
                "Update ready. Close all app windows and reopen.",
                6000,
            );

        try {
            const reg = await navigator.serviceWorker.register("sw.js");
            if (reg.waiting) notify();

            reg.addEventListener("updatefound", () => {
                const worker = reg.installing;
                worker.addEventListener("statechange", () => {
                    // A controller means this is an update, not the first install
                    if (
                        worker.state === "installed" &&
                        navigator.serviceWorker.controller
                    )
                        notify();
                });
            });
        } catch (err) {
            console.warn("Service worker registration failed", err);
        }
    });
}
