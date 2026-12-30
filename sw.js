/**
 * sw.js - 「喵的粮仓」个人资产管理 PWA Service Worker
 * 实现网络优先(页面) + 缓存优先(静态资源) 的智能离线策略
 */

const CACHE_NAME = 'personal-asset-pwa-v245'; // upgraded from personal-asset-pwa-v41
const OCR_CACHE_NAME = 'ocr-cache-v1';

const STATIC_ASSETS = [
  './',
  './index.html',
  './styles/main.css',
  './styles/main.css?v=6.4.22',
  './data/changelog.js',
  './data/changelog.js?v=6.4.24',
  './utils/financeCalc.js',
  './utils/financeCalc.js?v=6.4.4',
  './utils/csvImporter.js',
  './utils/csvImporter.js?v=6.3.4',
  './utils/catButlerParser.js',
  './utils/catButlerParser.js?v=6.4.30',
  './db.js',
  './db.js?v=6',
  './icloudSync.js',
  './biometricLock.js',
  './components/AppIcon.js',
  './components/AppIcon.js?v=6.4.2',
  './components/CatButler.js',
  './components/CatButler.js?v=6.4.36',
  './components/GuideModal.js',
  './components/GuideModal.js?v=6.3.2',
  './components/GuideModal.js?v=6.4.18',
  './components/CsvImportModal.js',
  './components/CsvImportModal.js?v=6.4.4',
  './components/SettingsModal.js',
  './components/SettingsModal.js?v=6.4.26',
  './components/AnalyticsTab.js',
  './components/AnalyticsTab.js?v=6.4.23',
  './components/TxModals.js',
  './components/TxModals.js?v=6.4.27',
  './components/AccountModals.js',
  './components/AccountModals.js?v=6.4.11',
  './manifest.json',
  './public/icon-192.png',
  './public/icon-512.png',
  './public/screenshot-1.png',
  './public/screenshot-2.png',
  './icons/app-logo.jpg',
  './icons/app-logo.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  './icons/category/借出应收.png',
  './icons/category/私借欠款.png',
  './icons/category/未来现金流预警雷达.png',
  './icons/category/粮仓.png',
  './icons/category/月度预算.png',
  './icons/category/常付订阅.png',
  './icons/category/物记实体资产.png',
  './icons/category/带薪摸鱼.png',
  './icons/category/待报销小账本.png',
  './icons/category/email.png',
  './icons/category/临近扣费.png',
  './icons/category/会员订阅.png',
  './icons/category/刚性支出.png',
  './icons/category/图表.png',
  './icons/category/日历.png',
  './icons/category/行情看板.png',
  './icons/category/总览设置.png',
  './icons/category/记账xx天.png',
  './icons/category/还款与借贷到期提醒.png',
  './assets/bg-orange.png',
  './assets/bg-cow.png',
  './assets/lock-bg.jpg',
  './assets/guide/guide-1.jpg',
  './assets/guide/guide-2.jpg',
  './assets/guide/guide-3.jpg',
  './assets/guide/guide-4.jpg',
  './assets/guide/guide-5.jpg',
  './assets/guide/guide-7.jpg',
  './assets/guide/guide-8.jpg',
  './assets/guide/guide-9.jpg',
  './assets/guide/guide-10.jpg',
  './assets/guide/guide-11.jpg',
  './vendor/vue.global.prod.js'
];

// 安装阶段：预缓存核心静态外壳资源并立即跳过等待
self.addEventListener('install', (event) => {
  console.log('[SW] Installing new Service Worker version:', CACHE_NAME);
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Pre-caching offline assets...');
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Some assets failed to precache:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// 激活阶段：立即清除所有旧缓存，并接管当前客户端 (保护 ocr-cache-v1 缓存池)
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating new Service Worker version:', CACHE_NAME);
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== OCR_CACHE_NAME) {
            console.log('[SW] Purging old cache version:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 请求拦截阶段
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // 仅处理 GET 请求
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 策略 0: Tesseract.js OCR 资源动态拦截缓存 (Cache-First -> ocr-cache-v1)
  // 涵盖 tesseract 脚本、worker、wasm、chi_sim.traineddata 等大文件
  const isOcrResource =
    (url.hostname.includes('jsdelivr.net') && (url.pathname.includes('tesseract') || url.pathname.includes('tessdata'))) ||
    (url.hostname.includes('unpkg.com') && url.pathname.includes('tesseract')) ||
    url.hostname.includes('projectnaptha.com') ||
    url.pathname.includes('tesseract') ||
    url.pathname.includes('.traineddata') ||
    url.pathname.includes('tessdata') ||
    url.pathname.endsWith('.wasm');

  if (isOcrResource) {
    event.respondWith(
      caches.open(OCR_CACHE_NAME).then(async (cache) => {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch (fetchErr) {
          console.warn('[SW-OCR] Network fetch failed for OCR resource:', request.url, fetchErr);
          if (cachedResponse) return cachedResponse;
          throw fetchErr;
        }
      })
    );
    return;
  }

  const isHtml = request.mode === 'navigate' ||
    (request.headers.get('accept') && request.headers.get('accept').includes('text/html')) ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html');

  const isCodeAsset = url.origin === self.location.origin &&
    (url.pathname.endsWith('.js') || url.pathname.endsWith('.css')) &&
    !url.pathname.includes('/vendor/');

  // 策略 1: 页面 HTML 与应用 JS/CSS 采用 Network-First (网络优先)
  // 在线时永远获取最新页面与脚本代码，保证修改即刻生效；离线时无缝降级读取本地缓存
  if (isHtml || isCodeAsset) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => {
          console.warn('[SW] Network unreachable, serving cached asset:', request.url);
          return caches.match(request).then((cached) => cached || (isHtml ? caches.match('./index.html') : undefined));
        })
    );
    return;
  }

  // 策略 2: 静态资源采用 Stale-While-Revalidate
  // 极速读取本地缓存，并在后台向网络拉取更新
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request).then((networkResponse) => {
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, responseClone));
        }
        return networkResponse;
      }).catch(() => null);

      return cachedResponse || fetchPromise;
    })
  );
});
