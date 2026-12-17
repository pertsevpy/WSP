// ==UserScript==
// @name         WSP_pageoperator_ui
// @namespace    https://github.com/pertsevpy/WSP/
// @version      3.4.0
// @description  UI-улучшения оператора WSP: шрифт, аккордеон, клик по ленте, "Закрыть все" тревоги (с отменой), осветление фонов, индикация связи, запоминание вкладки, одноразовое включение скрывающих галочек, автоочистка фильтра объектов
// @author       Pavel P.
// @license      Unlicense
// @updateURL    https://raw.githubusercontent.com/pertsevpy/WSP/main/WSP_pageoperator_ui.user.js
// @downloadURL  https://raw.githubusercontent.com/pertsevpy/WSP/main/WSP_pageoperator_ui.user.js
// @match        *://192.168.1.100/*
// @match        *://127.0.0.1/*
// @match        *://localhost/*
// @grant        GM.xmlHttpRequest
// @connect      192.168.1.100
// @connect      127.0.0.1
// @connect      localhost
// @run-at       document-start
// ==/UserScript==

(function () {
    'use strict';

    // ─── Настройки ──────────────────────────────────────────────
    // LIGHTEN_ENABLED: включает/отключает блок осветления фонов
    // (перенесён из WSP_pageoperator_lighten). true — осветление
    // применяется, false — только базовые стили скрипта.
    const LIGHTEN_ENABLED = true;

    const FONT_SIZE       = '16px';
    const INPUT_FONT_SIZE = '15px';
    const ROOT_SELECTOR   = '#journal_event_list';

    const OBJECTS_PANEL_ID  = 'status_object_unknown';
    const OBJECTS_PANEL_ANY = `#${OBJECTS_PANEL_ID}, #status_object`;

    const CLOSE_ALL_BTN_ID = 'wsp-close-all-alarms';
    const CLOSE_ALL_DELAY  = 250;
    const CLOSE_ALL_TIMEOUT = 10000;
    const CLOSE_ALL_ORIGINAL_TEXT = 'Закрыть все';

    // Автоочистка поля фильтра объектов (.operator-object-filter):
    // через FILTER_CLEAR_DELAY мс после последнего клика по полю оно
    // очищается. Повторный клик сбрасывает таймер.
    const OBJECT_FILTER_SEL  = 'input.operator-object-filter';
    const FILTER_CLEAR_DELAY = 6 * 1000;

    // ─── Базовые стили (применяются всегда) ─────────────────────
    const CSS_BASE = `
        ${ROOT_SELECTOR} table th,
        ${ROOT_SELECTOR} table td { font-size: ${FONT_SIZE} !important; }
        ${ROOT_SELECTOR} .form-control {
            font-size: ${INPUT_FONT_SIZE} !important;
            height: auto !important; min-height: 28px;
        }

        /* ── Лента событий: кликабельные строки ── */
        ${ROOT_SELECTOR} tbody tr:not(:has(td.react-bs-table-no-data)) { cursor: pointer; }
        ${ROOT_SELECTOR} tbody tr:not(:has(td.react-bs-table-no-data)):hover {
            outline: 2px solid rgba(0, 123, 255, 0.35); outline-offset: -2px;
        }

        #journal_events_list_fire:has(#modalAlarm[style*="display: block"]),
        #journal_events_list_fire:has(#modalAlarm.in),
        #journal_events_list_fire:has(#modaleHandlingObj[style*="display: block"]),
        #journal_events_list_form_alarm_fail:has(#modalFailHandling[style*="display: block"]) {
            display: block !important; height: auto !important; overflow: visible !important;
        }
        .inner { transition: background-color 0.3s ease; }
        body.wsp-conn-lost .inner { background-color: #ffa3a3 !important; }
    `;

    // ─── Стили осветления (применяются при LIGHTEN_ENABLED) ─────
    const CSS_LIGHTEN = `
        /* ============================================================
           Блок осветления (перенесён из WSP_pageoperator_lighten)
           ============================================================ */

        /* ===== Общие серые фоны (×1.5) ===== */
        #wrap, .inner { background-color: #d6d6d6 !important; background: #d6d6d6 !important; }
        .outer { background-color: #a5a5a5 !important; }
        #footer { background-color: #bcbecf !important; }
        .panel-body--pageoperator,
        .panel-body--pagelogs { background: #d0d0d0 !important; }

        /* ===== Серые контейнеры таблиц (main.css: #8b8b8b) ===== */
        .table--pageoperator_alarm_class_container,
        .table--pageoperator_fails_class_container,
        .table--pageoperator_events_class_container,
        .table--pagelogs,
        .table--pagelogs .react-bs-table,
        .table--pagelogs .react-bs-container-header,
        .table--pagelogs .react-bs-container-body {
            background: #d0d0d0 !important;
        }

        /* ===== Заголовки таблиц ===== */
        .table--pageoperator_alarm_class_container thead th,
        .table--pageoperator_fails_class_container thead th,
        .table--pageoperator_events_class_container thead th,
        .table--pagelogs thead th,
        .table--pageoperator_alarm_class_header th,
        .table--pageoperator_fails_class_header th,
        .table--pageoperator_events_class_header th,
        .react-bs-container-header th {
            background-color: #d0d0d0 !important;
        }
        .react-bs-container-header th input.filter {
            background-color: #ffffff !important;
        }

        /* ===== Шапки блоков .box--pageoperator ===== */
        .box.box--pageoperator > header {
            background-color: #b8b8b8 !important;
            background-image: linear-gradient(to bottom, #aeaeae 0%, #bfbfbf 100%) !important;
            border-bottom: 1px solid #9a9a9a !important;
        }
        .box.box--pageoperator > header .icons {
            border-right: 1px solid #9a9a9a !important;
            box-shadow: 1px 0 0 #dcdcdc !important;
        }
        .box.box--pageoperator > header h5,
        .box.box--pageoperator > header h5 a,
        .box.box--pageoperator > header .nav > li > a {
            color: #1a1a1a !important;
        }

        /* ===== Верхнее меню .react_topSettings .box.dark ===== */
        .react_topSettings .box.dark > header {
            background-color: #b8b8b8 !important;
            background-image: linear-gradient(to bottom, #aeaeae 0%, #bfbfbf 100%) !important;
            border-bottom: 1px solid #9a9a9a !important;
            box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15) !important;
        }
        .react_topSettings .box.dark > header .icons {
            border-right: 1px solid #9a9a9a !important;
            box-shadow: 1px 0 0 #dcdcdc !important;
        }
        .react_topSettings .box.dark > header h5,
        .react_topSettings .box.dark > header h5 a,
        .react_topSettings .box.dark > header .nav-tabs > li > a,
        .react_topSettings .box.dark > header .nav > li > a {
            color: #1a1a1a !important;
        }
        .react_topSettings .box.dark > header .nav-tabs > li.active > a,
        .react_topSettings .box.dark > header .nav-tabs > li.active > a:hover,
        .react_topSettings .box.dark > header .nav-tabs > li.active > a:focus {
            color: #0a3d91 !important;
            background-color: #f0f0f0 !important;
            border-color: #9a9a9a !important;
        }
        .react_topSettings .box.dark > header .top-user-label,
        .react_topSettings .box.dark > header .top__user__info {
            color: #1a1a1a !important;
        }
        .react_topSettings .filter-checkbox__text {
            color: #1a1a1a !important;
        }
        .react_topSettings .operator-tile-size__btn {
            background: #e8e8e8 !important;
            border: 1px solid #9a9a9a !important;
            color: #1a1a1a !important;
        }
        .react_topSettings .operator-tile-size__btn.is-active {
            background: #337ab7 !important;
            border-color: #2e6da4 !important;
            color: #fff !important;
        }
        .react_topSettings .operator-tile-size__label {
            color: #1a1a1a !important;
        }

        /* ===== Шапки отчётов: .box внутри #content_admin, КРОМЕ .box--pageoperator =====
           Покрывает:
           - «Информация, принятая от приборов»
           - «Команды, отправленные приборам»
           - «Журнал событий»
           - «Журнал отработки тревог»
           - «Ведомость охраны объектов»
           - «Информация, отправленная удаленному АРМ / через транслятор / универсальному АРМ»
           Было: градиент #747474 → #7f7f7f.
           Стало: градиент #aeaeae → #bfbfbf (×1.5).
        */
        #content_admin .box:not(.box--pageoperator) > header {
            background-color: #b8b8b8 !important;
            background-image: linear-gradient(to bottom, #aeaeae 0%, #bfbfbf 100%) !important;
            border-bottom: 1px solid #9a9a9a !important;
        }
        #content_admin .box:not(.box--pageoperator) > header .icons {
            border-right: 1px solid #9a9a9a !important;
            box-shadow: 1px 0 0 #dcdcdc !important;
        }
        /* Текст заголовка отчёта — тёмный */
        #content_admin .box:not(.box--pageoperator) > header h5,
        #content_admin .box:not(.box--pageoperator) > header h5 a,
        #content_admin .box:not(.box--pageoperator) > header .nav > li > a,
        #content_admin .box:not(.box--pageoperator) > header .pagelogs-event-filter h5 {
            color: #1a1a1a !important;
        }
        /* Ссылки-стрелки сворачивания в шапке отчёта */
        #content_admin .box:not(.box--pageoperator) > header .accordion-toggle i {
            color: #1a1a1a !important;
        }
        /* Текст галочки «Убрать тестовые сообщения» в шапке отчёта */
        #content_admin .box:not(.box--pageoperator) > header .filter-checkbox__text {
            color: #1a1a1a !important;
        }
    `;

    // Итоговый CSS: базовые правила + блок осветления при LIGHTEN_ENABLED.
    const css = CSS_BASE + (LIGHTEN_ENABLED ? CSS_LIGHTEN : '');

    // Вставка общего <style> в head. Идемпотентна: повторный вызов
    // ничего не делает, если элемент #events-feed-font уже существует.
    function tryInject() {
        if (document.getElementById('events-feed-font')) return true;
        const head = document.head || document.getElementsByTagName('head')[0];
        if (!head) return false;
        const style = document.createElement('style');
        style.id = 'events-feed-font';
        style.textContent = css;
        head.appendChild(style);
        console.log('[OPERATOR-CSS] injected' + (LIGHTEN_ENABLED ? ' (with lighten)' : ' (lighten off)'));
        return true;
    }

    // ─── Аккордеон «Объекты в тревоге» ───────────────────────────
    // Приводит заголовок «Объекты в тревоге» к единому виду с другими
    // блоками: добавляет data-toggle и кнопку-сворачиватель в .toolbar.
    function ensureAlarmCollapse() {
        const header = document.querySelector('header#alarmTable');
        if (!header) return;
        const h5 = header.querySelector('h5');
        if (h5 && !h5.hasAttribute('data-toggle')) {
            h5.setAttribute('href', '#journal_events_list_fire');
            h5.setAttribute('data-toggle', 'collapse');
            h5.style.cursor = 'pointer';
        }
        if (!header.querySelector('.toolbar')) {
            const toolbar = document.createElement('div');
            toolbar.className = 'toolbar';
            const ul = document.createElement('ul');
            ul.className = 'nav pull-right';
            const li = document.createElement('li');
            const a = document.createElement('a');
            a.href = '#journal_events_list_fire';
            a.setAttribute('data-toggle', 'collapse');
            a.className = 'accordion-toggle minimize-box';
            a.innerHTML = '<i class="icon-chevron-up"></i>';
            li.appendChild(a); ul.appendChild(li); toolbar.appendChild(ul);
            header.appendChild(toolbar);
        }
    }

    // ─── Номера плиток ──────────────────────────────────────────

    // Нормализация номера: убирает NBSP, пробелы, переводы строк.
    // Нужна, чтобы "185\n" и "185" считались одним и тем же номером.
    function normNum(s) {
        return String(s || '')
            .replace(/\u00A0/g, ' ')
            .replace(/\s+/g, '')
            .trim();
    }

    // Извлекает номер объекта из плитки. Перебирает несколько
    // вероятных мест в разметке WSP; последний шанс — первое число
    // из всего текста плитки (на случай смены разметки сервером).
    function tileNumber(tile) {
        const candidates = [
            '.ProductName label.h5 b',
            '.ProductName label.h5',
            '.ProductName label',
            '.ProductName'
        ];
        for (const sel of candidates) {
            const el = tile.querySelector(sel);
            if (el) {
                const n = normNum(el.textContent);
                if (n) return n;
            }
        }
        const whole = normNum(tile.textContent);
        const m = whole.match(/\d+/);
        return m ? m[0] : '';
    }

    // Поиск плитки объекта по номеру среди всех .ProductTile страницы.
    // Возвращает первый подходящий элемент или null.
    function findProductTile(objNum) {
        const target = normNum(objNum);
        if (!target) return null;
        const tiles = document.querySelectorAll('.ProductTile');
        for (const tile of tiles) {
            if (tileNumber(tile) === target) return tile;
        }
        return null;
    }

    // Собирает уникальные номера всех плиток, присутствующих в DOM.
    // Используется кнопкой «Закрыть все» и диагностикой.
    function collectTileNumbers() {
        const set = new Set();
        for (const tile of document.querySelectorAll('.ProductTile')) {
            const n = tileNumber(tile);
            if (n && /^\d+$/.test(n)) set.add(n);
        }
        return [...set];
    }

    // Раскрывает все свёрнутые секции .box--pageoperator, чтобы React
    // смонтировал их содержимое (в т.ч. плитки) до поиска.
    function expandAllSections() {
        const toggles = document.querySelectorAll(
            '.box--pageoperator .accordion-toggle.minimize-box'
        );
        for (const t of toggles) {
            const target = t.getAttribute('href');
            if (!target) continue;
            const panel = document.querySelector(target);
            if (panel && !panel.classList.contains('in')) {
                try { t.click(); } catch (_) {}
            }
        }
    }

    // ─── Клик по строке «Ленты событий» → карточка ──────────────

    // Открывает карточку объекта по плитке.
    // Клик выполняется по самому .ProductTile — серверный обработчик
    // React обычно навешен именно на него. MouseEvent создаётся без
    // 'view', т.к. в Firefox/Tampermonkey передача window в view
    // приводит к TypeError. Ошибки jQuery от серверного обработчика
    // (getElementById('')) подавляются в консоли — это не наш вызов.
    function doOpenTile(tile) {
        try { tile.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}

        // Попытка 1: нативный клик по ProductTile.
        try { tile.click(); } catch (_) {}

        // Попытка 2: явный MouseEvent без 'view' (Firefox-friendly).
        try {
            tile.dispatchEvent(new MouseEvent('click', {
                bubbles: true, cancelable: true
            }));
        } catch (_) {}

        // Попытка 3: клик по вложенному .prduct_tile_div (старая разметка).
        const inner = tile.querySelector('.prduct_tile_div');
        if (inner) { try { inner.click(); } catch (_) {} }
    }

    // Ждёт появления плитки с номером num до timeoutMs (по умолчанию 8 с),
    // затем вызывает callback(tile) или callback(null), если не дождались.
    function waitForTile(num, callback, timeoutMs = 8000) {
        const started = Date.now();
        const tryFind = () => {
            const tile = findProductTile(num);
            if (tile) return callback(tile);
            if (Date.now() - started >= timeoutMs) return callback(null);
            setTimeout(tryFind, 200);
        };
        tryFind();
    }

    // Открывает карточку объекта по номеру: сначала прямой поиск,
    // затем раскрытие секций и ожидание; при неудаче — диагностика
    // (список номеров плиток и список секций) в консоль.
    function openObjectByNumber(num) {
        const target = normNum(num);
        if (!target) {
            console.warn('[EVENTS-CLICK] пустой номер объекта, пропуск');
            return;
        }

        const direct = findProductTile(target);
        if (direct) { doOpenTile(direct); return; }

        expandAllSections();
        waitForTile(target, (tile) => {
            if (tile) { doOpenTile(tile); return; }
            console.warn('[EVENTS-CLICK] ProductTile не найден для объекта №', target);
            const all = [...document.querySelectorAll('.ProductTile')]
                .map(t => tileNumber(t));
            console.warn('[EVENTS-CLICK] все номера плиток на странице:', all);
            const sections = [...document.querySelectorAll('.box--pageoperator')]
                .map(box => {
                    const h = box.querySelector('header h5');
                    const panel = box.querySelector('.panel-collapse');
                    return {
                        title: h ? h.textContent.trim() : '',
                        panelId: panel ? panel.id : '',
                        collapsed: panel ? !panel.classList.contains('in') : null
                    };
                });
            console.warn('[EVENTS-CLICK] секции:', sections);
        });
    }

    // Делегированный обработчик клика по ленте событий.
    // Capture-фаза: React-таблицы могут останавливать всплытие.
    document.addEventListener('click', (e) => {
        if (e.target.closest('button, a, input, select, textarea')) return;
        const row = e.target.closest('#journal_event_list tbody tr');
        if (!row) return;
        if (row.querySelector('.react-bs-table-no-data')) return;
        const numCell = row.querySelector('.tableColumnNumObj');
        if (!numCell) return;
        const num = normNum(numCell.textContent);
        if (!num || !/^\d+$/.test(num)) return;
        console.log('[EVENTS-CLICK] row → object', num);
        openObjectByNumber(num);
    }, true);

    // ─── «Закрыть все» тревоги ──────────────────────────────────

    // POST /api/objectClearAlarms/{num} — снимает тревогу по объекту.
    // Через GM.xmlHttpRequest, чтобы обойти CORS и иметь таймаут.
    function clearAlarm(num) {
        const url = `${location.origin}/api/objectClearAlarms/${encodeURIComponent(num)}`;
        return new Promise((resolve, reject) => {
            GM.xmlHttpRequest({
                method: 'POST',
                url,
                timeout: CLOSE_ALL_TIMEOUT,
                headers: { 'Accept': 'application/json' },
                onload: (r) => {
                    if (r.status >= 200 && r.status < 300) resolve(r);
                    else reject(new Error(`HTTP ${r.status} ${r.statusText}`));
                },
                onerror:   () => reject(new Error('Ошибка сети/CORS')),
                ontimeout: () => reject(new Error('Таймаут'))
            });
        });
    }

    // Пауза между запросами, чтобы не перегружать сервер.
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    // Состояние операции «Закрыть все».
    //   closeAllRunning          — сейчас идёт цикл (клик по кнопке = «Остановить»);
    //   closeAllCancelRequested  — пользователь нажал «Остановить», цикл завершится
    //                              после текущего запроса и выйдет из for.
    let closeAllRunning = false;
    let closeAllCancelRequested = false;

    // Цвета кнопки «Закрыть все» в разных состояниях:
    //   обычное — красное (опасная операция);
    //   во время работы — оранжевое (визуальная подсказка «можно остановить»).
    const CLOSE_ALL_BG_IDLE    = '#dc3545';
    const CLOSE_ALL_BG_RUNNING = '#fd7e14';

    // Обработчик кнопки «Закрыть все»/«Остановить»:
    //   - первый клик: собирает номера плиток, подтверждает, запускает цикл;
    //   - клик во время работы: взводит флаг отмены (btn не disabled — иначе
    //     пользователь не смог бы остановить операцию);
    //   - по завершении (или отмене): показывает сводку и возвращает кнопку
    //     в исходное состояние.
    async function onCloseAllClick(e) {
        const btn = e.currentTarget;

        // Уже идёт — этот клик означает «Остановить».
        if (closeAllRunning) {
            closeAllCancelRequested = true;
            btn.textContent = 'Остановка...';
            btn.style.backgroundColor = CLOSE_ALL_BG_IDLE;
            console.log('[CLOSE-ALL] запрошена отмена пользователем');
            return;
        }

        // Старт новой операции: подтверждение и список номеров.
        const numbers = collectTileNumbers();
        if (numbers.length === 0) {
            alert('Плитки объектов не найдены.');
            return;
        }

        if (!confirm(`Закрыть тревоги для ${numbers.length} объектов?\n\n${numbers.join(', ')}`)) {
            return;
        }

        closeAllRunning = true;
        closeAllCancelRequested = false;
        btn.style.backgroundColor = CLOSE_ALL_BG_RUNNING;
        btn.textContent = `Остановить (0/${numbers.length})`;

        const ok = [];
        const fail = [];

        for (let i = 0; i < numbers.length; i++) {
            if (closeAllCancelRequested) {
                console.log(`[CLOSE-ALL] прервано на ${i}/${numbers.length}`);
                break;
            }

            const num = numbers[i];
            try {
                await clearAlarm(num);
                ok.push(num);
                console.log(`[CLOSE-ALL] ${num}: OK`);
            } catch (err) {
                fail.push({ num, error: err.message });
                console.error(`[CLOSE-ALL] ${num}: ${err.message}`);
            }

            btn.textContent = `Остановить (${i + 1}/${numbers.length})`;
            if (i < numbers.length - 1 && !closeAllCancelRequested) {
                await sleep(CLOSE_ALL_DELAY);
            }
        }

        // Завершение (нормальное или по отмене) — восстановить кнопку.
        const wasCancelled = closeAllCancelRequested;
        closeAllRunning = false;
        closeAllCancelRequested = false;
        btn.style.backgroundColor = CLOSE_ALL_BG_IDLE;
        btn.textContent = CLOSE_ALL_ORIGINAL_TEXT;

        const processed = ok.length + fail.length;
        const lines = [
            (wasCancelled
                ? `Остановлено. Обработано ${processed} из ${numbers.length}`
                : `Готово. Обработано ${processed} из ${numbers.length}`) +
                `\nУспешно: ${ok.length}, ошибок: ${fail.length}`,
            ok.length   ? `OK: ${ok.join(', ')}` : '',
            fail.length ? `Ошибки: ${fail.map(f => `${f.num} (${f.error})`).join('; ')}` : ''
        ].filter(Boolean).join('\n');
        alert(lines);
    }

    // Создаёт красную кнопку «Закрыть все» с обработчиком.
    // Кнопка НЕ блокируется (disabled) — во время работы она превращается
    // в «Остановить (i/N)» и остаётся кликабельной.
    function createCloseAllButton() {
        const b = document.createElement('button');
        b.id = CLOSE_ALL_BTN_ID;
        b.type = 'button';
        b.textContent = CLOSE_ALL_ORIGINAL_TEXT;
        Object.assign(b.style, {
            margin: '0 10px 0 0',
            padding: '4px 12px',
            backgroundColor: CLOSE_ALL_BG_IDLE,
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '13px',
            verticalAlign: 'middle'
        });
        b.addEventListener('click', onCloseAllClick);
        return b;
    }

    // Вставляет кнопку «Закрыть все» в header#alarmTable:
    // в .toolbar перед первой ul, иначе сразу после h5.
    // Идемпотентна по id.
    function ensureCloseAllButton() {
        const header = document.querySelector('header#alarmTable');
        if (!header) return;
        if (document.getElementById(CLOSE_ALL_BTN_ID)) return;

        const btn = createCloseAllButton();

        const toolbar = header.querySelector('.toolbar');
        if (toolbar) {
            const wrap = document.createElement('div');
            wrap.style.display = 'inline-block';
            wrap.style.marginRight = '8px';
            wrap.appendChild(btn);
            toolbar.insertBefore(wrap, toolbar.firstChild);
            return;
        }
        const h5 = header.querySelector('h5');
        if (h5 && h5.parentNode === header) {
            header.insertBefore(btn, h5.nextSibling);
        } else {
            header.appendChild(btn);
        }
    }

    // ─── Индикация потери связи ──────────────────────────────────
    // Отслеживает метку «Связь с сервером» в верхнем меню:
    // меняет фон .inner, заголовок вкладки и шлёт событие
    // wsp:connection-changed при смене состояния.
    const CONN = { changeTitle: true, fireEvent: true };
    let connInitialized = false, connLastDown = false, connSavedTitle = null;
    function updateConnectionStatus() {
        const serverLabel = Array.from(
            document.querySelectorAll('#top .box.dark header h5 .label')
        ).find(l => /связь\s+с\s+сервером/i.test(l.textContent));
        if (!serverLabel) return;
        const isDown = !serverLabel.classList.contains('label-success');
        if (connInitialized && isDown === connLastDown) return;
        connInitialized = true; connLastDown = isDown;
        document.body.classList.toggle('wsp-conn-lost', isDown);
        if (CONN.changeTitle) {
            if (isDown) {
                if (connSavedTitle === null) connSavedTitle = document.title;
                document.title = '🔴 Нет связи — WSP';
            } else if (connSavedTitle !== null) {
                document.title = connSavedTitle; connSavedTitle = null;
            }
        }
        if (isDown) console.warn('[WSP] Связь с сервером ПОТЕРЯНА');
        else        console.log ('[WSP] Связь с сервером восстановлена');
        if (CONN.fireEvent) {
            window.dispatchEvent(new CustomEvent('wsp:connection-changed', { detail: { down: isDown } }));
        }
    }

    // ─── Запоминание вкладки ─────────────────────────────────────
    // При открытии карточки объекта восстанавливает последнюю активную
    // вкладку (localStorage), при переключении — сохраняет её.
    const LAST_TAB_KEY  = 'wsp.cardLastTab';
    const TAB_ID_PREFIX = 'info-object-controlled-tabs-tab-';
    let cardWasOpen = false, lastTabRestored = false, modalObserverReady = false;

    // Возвращает id активной вкладки карточки или null.
    function getActiveCardTabId() {
        const a = document.querySelector('#info-object-controlled-tabs li.active > a[role="tab"]');
        return a ? a.id : null;
    }

    // Читает сохранённый id вкладки из localStorage.
    function getSavedCardTabId() { try { return localStorage.getItem(LAST_TAB_KEY); } catch (_) { return null; } }

    // Сохраняет id вкладки в localStorage (только с известным префиксом).
    function saveCardTabId(id) {
        try { if (id && id.startsWith(TAB_ID_PREFIX)) localStorage.setItem(LAST_TAB_KEY, id); } catch (_) {}
    }

    // Программно кликает по вкладке с заданным id, не меняя hash страницы.
    function clickCardTab(id) {
        const link = document.getElementById(id);
        if (!link) return false;
        const savedHash = location.hash;
        link.click();
        if (location.hash !== savedHash) history.replaceState(null, '', savedHash || '#');
        return true;
    }

    // Восстанавливает вкладку при открытии карточки: если модалка открыта,
    // вкладки отрисованы и сохранённый id существует — кликает по нему.
    function handleCardTabs() {
        const modal = document.getElementById('modaleStatusObj');
        const isOpen = !!modal && modal.style.display !== 'none';
        if (!isOpen) { if (cardWasOpen) { cardWasOpen = false; lastTabRestored = false; } return; }
        if (!cardWasOpen) { cardWasOpen = true; lastTabRestored = false; }
        if (lastTabRestored) return;
        if (!document.getElementById('info-object-controlled-tabs')) return;
        const saved = getSavedCardTabId();
        if (!saved) { lastTabRestored = true; return; }
        if (!document.getElementById(saved)) {
            try { localStorage.removeItem(LAST_TAB_KEY); } catch (_) {}
            lastTabRestored = true; return;
        }
        const current = getActiveCardTabId();
        if (saved === current) { lastTabRestored = true; return; }
        if (clickCardTab(saved)) { lastTabRestored = true; console.log('[TAB] restored:', saved.replace(TAB_ID_PREFIX, '')); }
    }

    // Сохраняет id вкладки при клике пользователя по вкладке карточки.
    document.addEventListener('click', (e) => {
        const tab = e.target.closest('#info-object-controlled-tabs a[role="tab"]');
        if (tab && tab.id) { saveCardTabId(tab.id); lastTabRestored = true; }
    });

    // Ставит MutationObserver на модалку карточки (style/class),
    // чтобы ловить момент открытия и восстанавливать вкладку.
    function watchModalAttributes() {
        if (modalObserverReady) return;
        const modal = document.getElementById('modaleStatusObj');
        if (!modal) return;
        new MutationObserver(() => handleCardTabs()).observe(modal, {
            attributes: true, attributeFilter: ['style', 'class']
        });
        modalObserverReady = true;
        console.log('[TAB] modal observer attached');
    }

    // ─── Авто-включение галочек: один раз на DOM-узел ───────────
    // WeakSet гарантирует, что каждая галочка будет включена только
    // один раз — повторные клики при последующих тиках исключены.
    const CHECKED_ONCE = new WeakSet();
    function autoCheckOnce(name) {
        for (const cb of document.querySelectorAll(`input[name="${name}"]`)) {
            if (CHECKED_ONCE.has(cb)) continue;
            CHECKED_ONCE.add(cb);
            if (!cb.checked) cb.click();
        }
    }

    // ─── Автоочистка фильтра объектов ───────────────────────────
    // Через FILTER_CLEAR_DELAY мс после последнего клика по полю
    // .operator-object-filter поле очищается. Повторный клик сбрасывает
    // таймер. Внутри таймера поле ищется заново через querySelector,
    // чтобы пережить возможную замену узла React'ом. Очистка
    // сопровождается событиями input/change — иначе React не применит
    // изменение (поле осталось бы заполненным в состоянии).
    let filterClearTimer = null;

    // Нативный сеттер value: React перехватывает value через property
    // descriptor, поэтому прямое input.value = '' не вызывает onChange
    // и значение возвращается при следующем рендере. Обход через
    // прототипный сеттер заставляет React зафиксировать изменение.
    const nativeValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, 'value'
    )?.set;

    function scheduleFilterClear() {
        if (filterClearTimer) clearTimeout(filterClearTimer);
        filterClearTimer = setTimeout(() => {
            filterClearTimer = null;
            const input = document.querySelector(OBJECT_FILTER_SEL);
            if (!input) return;
            if (!input.value) return;

            try {
                if (nativeValueSetter) nativeValueSetter.call(input, '');
                else input.value = '';
            } catch (_) {
                input.value = '';
            }
            input.dispatchEvent(new Event('input',  { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(
                `[FILTER] поле фильтра объектов очищено после ` +
                `${FILTER_CLEAR_DELAY / 1000} с без клика`
            );
        }, FILTER_CLEAR_DELAY);
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest(OBJECT_FILTER_SEL)) scheduleFilterClear();
    }, true);

    // ─── Запуск ─────────────────────────────────────────────────
    // Единый тик: приводит интерфейс к нужному состоянию.
    // Вызывается при старте, по MutationObserver и раз в секунду.
    function tickAll() {
        ensureAlarmCollapse();
        ensureCloseAllButton();
        updateConnectionStatus();
        handleCardTabs();
        watchModalAttributes();
        autoCheckOnce('objectNameFilter');
        autoCheckOnce('testMessageFilter');
    }

    // Инициализация: тик сразу, затем наблюдение за DOM и интервал.
    function boot() {
        tickAll();
        new MutationObserver(tickAll)
            .observe(document.documentElement, { childList: true, subtree: true });
        setInterval(tickAll, 1000);
    }

    const startStyle = () => { if (!tryInject()) setTimeout(startStyle, 50); };
    if (document.readyState === 'loading') {
        startStyle();
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        startStyle();
        boot();
    }
})();
