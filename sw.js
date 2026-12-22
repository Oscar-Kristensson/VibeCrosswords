"use strict";

// Bump this on EVERY deploy, otherwise users keep the old cached files.
const VERSION = "v2";
const PREFIX = "vibecrosswords-";
const CACHE = PREFIX + VERSION;

const ASSETS = [
    "./",
    "./index.html",
    "./manifest.webmanifest",
    "./css/styles.css",
    "./vendor/jspdf.umd.min.js",
    "./js/state.js",
    "./js/grid.js",
    "./js/words.js",
    "./js/arrows.js",
    "./js/edges.js",
    "./js/pdf.js",
    "./js/serialiser.js",
    "./js/ui.js",
    "./js/panel.js",
    "./js/tutorial.js",
    "./js/main.js",
    "./js/pwa.js",
    "./icons/icon.svg",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
    e.waitUntil(
        caches.open(CACHE).then((cache) =>
            // 'reload' bypasses the HTTP cache so a new version gets fresh files
            cache.addAll(
                ASSETS.map((url) => new Request(url, { cache: "reload" })),
            ),
        ),
    );
});

self.addEventListener("activate", (e) => {
    // Only delete our own old caches: github.io shares one origin across repos.
    e.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((k) => k.startsWith(PREFIX) && k !== CACHE)
                        .map((k) => caches.delete(k)),
                ),
            ),
    );
});

self.addEventListener("fetch", (e) => {
    if (e.request.method !== "GET") return;
    e.respondWith(
        caches
            .open(CACHE)
            .then((cache) => cache.match(e.request, { ignoreSearch: true }))
            .then((hit) => hit || fetch(e.request)),
    );
});
