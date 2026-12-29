/*!
 * sw.js — 사주풀이 PWA Service Worker (오프라인 캐시)
 *
 * 모든 경로는 Service Worker 스크립트 위치 기준 상대 경로(./)다.
 * GitHub Pages 의 /<repo>/ 서브패스(예: /saju-app/)에서도 그대로 동작한다.
 *
 * 전략
 *  - 설치: 핵심 파일을 미리 캐시(precache)
 *  - 탐색(navigate): 네트워크 우선 → 실패 시 캐시된 index.html (오프라인에서도 열림)
 *  - 같은 출처 정적 파일: 캐시 우선 + 백그라운드 갱신(stale-while-revalidate)
 *  - Google Fonts: 캐시 우선, 없으면 네트워크 후 저장
 *
 * 배포 후 파일을 바꿨다면 CACHE_VERSION 을 올려 주세요.
 */
"use strict";

var CACHE_VERSION = "saju-pwa-v1.2.0";

var CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./saju.js",
  "./content.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) { return cache.addAll(CORE_ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== CACHE_VERSION) return caches.delete(key);
          return Promise.resolve();
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // 1) 페이지 탐색: 네트워크 우선, 오프라인이면 캐시된 index.html
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_VERSION).then(function (cache) { cache.put("./index.html", copy); });
          }
          return res;
        })
        .catch(function () {
          return caches.match("./index.html", { ignoreSearch: true }).then(function (cached) {
            return cached || caches.match("./");
          });
        })
    );
    return;
  }

  // 2) 같은 출처(앱 파일): 캐시 우선 + 백그라운드 갱신
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (cached) {
        var network = fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE_VERSION).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        }).catch(function () { return cached; });
        return cached || network;
      })
    );
    return;
  }

  // 3) Google Fonts 등 외부 정적 자원: 캐시 우선
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && (res.ok || res.type === "opaque")) {
            var copy = res.clone();
            caches.open(CACHE_VERSION).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
  }
});
