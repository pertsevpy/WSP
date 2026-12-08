// ==UserScript==
// @name         WSP_engineering_report
// @namespace    https://github.com/pertsevpy/WSP/
// @version      3.1.0
// @description  Engineering report (objects list per user) for WSP main menu
// @author       Pavel P.
// @license      Unlicense
// @updateURL    https://raw.githubusercontent.com/pertsevpy/WSP/main/WSP_engineering_report.user.js
// @downloadURL  https://raw.githubusercontent.com/pertsevpy/WSP/main/WSP_engineering_report.user.js
// @match        *://127.0.0.1:8000/
// @match        *://127.0.0.1:8000/success
// @match        *://localhost:8000/
// @match        *://localhost:8000/success
// @match        *://192.168.1.100:8000/
// @match        *://192.168.1.100:8000/success
// @icon         https://www.google.com/s2/favicons?sz=64&domain=1.100
// @grant        GM.xmlHttpRequest
// @connect      127.0.0.1
// @connect      localhost
// @connect      192.168.1.100
// @run-at       document-idle
// ==/UserScript==

const SERVER_URL = window.location.origin;
const BTN_ID = 'wsp-eng-report-button';

(function () {
    'use strict';

    // ---- Вставка кнопки в блок "Администрирование" (вкладка Главная) ----
    function findAdminContainer() {
        const syncBtn = document.getElementById('sync-object-names-button');
        if (syncBtn && syncBtn.parentElement) {
            return syncBtn.parentElement;
        }
        const h4s = document.querySelectorAll('#pageadmin h4');
        for (const h4 of h4s) {
            if ((h4.textContent || '').trim().startsWith('Администрирование')) {
                return h4.parentElement;
            }
        }
        return null;
    }

    function injectButton() {
        if (document.getElementById(BTN_ID)) return true;

        const container = findAdminContainer();
        if (!container) return false;

        const btn = document.createElement('button');
        btn.id = BTN_ID;
        btn.type = 'button';
        btn.textContent = 'Список объектов';
        Object.assign(btn.style, {
            margin: '10px 0 10px 15px',
            padding: '8px 16px',
            backgroundColor: '#28a745',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px',
            verticalAlign: 'middle'
        });

        btn.addEventListener('click', onFetchButtonClick);

        const h4 = container.querySelector('h4');
        if (h4 && h4.nextSibling) {
            container.insertBefore(btn, h4.nextSibling);
        } else if (h4) {
            container.appendChild(btn);
        } else {
            const syncBtn = document.getElementById('sync-object-names-button');
            if (syncBtn && syncBtn.parentElement === container) {
                container.insertBefore(btn, syncBtn);
            } else {
                container.appendChild(btn);
            }
        }
        return true;
    }

    const observer = new MutationObserver(() => { injectButton(); });
    observer.observe(document.body, { childList: true, subtree: true });

    injectButton();
    const retry = setInterval(() => {
        if (injectButton()) clearInterval(retry);
    }, 300);
    setTimeout(() => clearInterval(retry), 30000);

    // ---- Обработчик кнопки ----
    function onFetchButtonClick() {
        fetchData(`${SERVER_URL}/api/users/`)
            .then(usersData => {
                const users = Array.isArray(usersData)
                    ? usersData
                    : (usersData.users || usersData.items || []);
                if (!users.length) {
                    alert('Список пользователей пуст или недоступен.');
                    return;
                }

                const select = document.createElement('select');
                select.id = 'user-select';
                select.className = 'form-control';
                select.style.marginBottom = '10px';

                users.forEach(user => {
                    const login = user.login || user.username || user.name;
                    if (!login) return;
                    const option = document.createElement('option');
                    option.value = login;
                    option.textContent = login;
                    select.appendChild(option);
                });

                const modalContent = document.createElement('div');
                const p = document.createElement('p');
                p.textContent = 'Выберите пользователя:';
                modalContent.appendChild(p);
                modalContent.appendChild(select);

                const confirmButton = document.createElement('button');
                confirmButton.id = 'confirm-button';
                confirmButton.className = 'btn btn-primary';
                confirmButton.textContent = 'Подтвердить';
                modalContent.appendChild(confirmButton);

                const modal = document.createElement('div');
                Object.assign(modal.style, {
                    position: 'fixed',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    backgroundColor: '#fff',
                    padding: '20px',
                    zIndex: '2000',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
                });
                modal.appendChild(modalContent);
                document.body.appendChild(modal);

                confirmButton.addEventListener('click', () => {
                    const selectedUsername = select.value;
                    if (!selectedUsername) {
                        alert('Пожалуйста, выберите пользователя.');
                        return;
                    }
                    document.body.removeChild(modal);
                    buildReport(selectedUsername);
                });
            })
            .catch(error => {
                console.error('Error when getting the list of users:', error);
                alert('Не удалось получить список пользователей. Подробности в консоли.');
            });
    }

    // ---- Построение отчёта ----
    function buildReport(selectedUsername) {
        Promise.all([
            fetchData(`${SERVER_URL}/api/managerobject/`),
            fetchData(`${SERVER_URL}/api/objectsuser/${encodeURIComponent(selectedUsername)}`)
        ])
            .then(([objectDataRaw, userObjectsRaw]) => {
                const objectData = Array.isArray(objectDataRaw)
                    ? objectDataRaw
                    : (objectDataRaw.items || objectDataRaw.objects || []);

                const userObjectSet = new Set(
                    (Array.isArray(userObjectsRaw)
                        ? userObjectsRaw
                        : (userObjectsRaw.items || userObjectsRaw.objects || [])
                    ).map(String)
                );

                const promises = objectData
                    .filter(obj => obj.numobj)
                    .filter(obj => userObjectSet.has(String(obj.numobj)))
                    .map(obj => {
                        const ownerPromise = fetchData(`${SERVER_URL}/api/owner/${obj.numobj}`)
                            .then(ownerData => ({
                                fio: ownerData.fio || '',
                                mobile_phone: ownerData.mobile_phone || '',
                                mobile_phone2: ownerData.mobile_phone2 || ''
                            }))
                            .catch(() => ({ fio: '', mobile_phone: '', mobile_phone2: '' }));

                        const generalPromise = fetchData(`${SERVER_URL}/api/general/${obj.numobj}`)
                            .then(g => ({
                                town_name: g.town_name || '',
                                region_name: g.region_name || '',
                                street_name: g.street_name || '',
                                number_building: g.number_building || ''
                            }))
                            .catch(() => ({ town_name: '', region_name: '', street_name: '', number_building: '' }));

                        return Promise.all([ownerPromise, generalPromise]).then(([owner, general]) => ({
                            numobj: obj.numobj,
                            nameobj: obj.nameobj || '',
                            fio: owner.fio,
                            mobile_phone: owner.mobile_phone,
                            mobile_phone2: owner.mobile_phone2,
                            address: [general.town_name, general.region_name, general.street_name, general.number_building]
                                .filter(Boolean).join(', '),
                            user: selectedUsername
                        }));
                    });

                return Promise.all(promises);
            })
            .then(results => {
                results.sort((a, b) => Number(a.numobj) - Number(b.numobj));
                showModal(results);
            })
            .catch(error => {
                console.error('Error while receiving data:', error);
                alert('Ошибка при получении данных. Подробности в консоли.');
            });
    }

    // ---- HTTP ----
    function fetchData(url) {
        return new Promise((resolve, reject) => {
            GM.xmlHttpRequest({
                method: 'GET',
                url: url,
                headers: { 'Accept': 'application/json' },
                onload: (response) => {
                    if (response.status >= 200 && response.status < 300) {
                        try {
                            const text = response.responseText || '';
                            resolve(text ? JSON.parse(text) : []);
                        } catch (e) {
                            reject('Error parsing JSON: ' + e);
                        }
                    } else {
                        reject('Loading error: ' + response.status + ' ' + response.statusText);
                    }
                },
                onerror: (error) => reject('Request error: ' + error)
            });
        });
    }

    // ---- CSV ----
    // BOM + ";" — чтобы Excel (RU) корректно открыл файл.
    function toCsv(rows) {
        const headers = [
            'N объекта', 'Наименование', 'ФИО собственника',
            'Телефон 1', 'Телефон 2', 'Адрес', 'Закреплен'
        ];
        const escape = (v) => {
            const s = (v === null || v === undefined) ? '' : String(v);
            return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        const lines = [headers.map(escape).join(';')];
        rows.forEach(r => {
            lines.push([
                r.numobj, r.nameobj, r.fio,
                r.mobile_phone, r.mobile_phone2, r.address, r.user
            ].map(escape).join(';'));
        });
        return '\uFEFF' + lines.join('\r\n');
    }

    function saveCsv(data, username) {
        const csv = toCsv(data);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        const safeUser = String(username || 'user').replace(/[^\w.-]+/g, '_');
        a.href = url;
        a.download = `objects_${safeUser}_${stamp}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // ---- Модальное окно ----
    function showModal(data, username) {
        const modal = document.createElement('div');
        modal.className = 'modal fade in';
        Object.assign(modal.style, {
            display: 'block', position: 'fixed',
            top: '0', left: '0', width: '100%', height: '100%',
            backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: '1000'
        });

        const modalContent = document.createElement('div');
        Object.assign(modalContent.style, {
            backgroundColor: '#fff', borderRadius: '5px', padding: '20px',
            margin: '100px auto', width: '80%', maxHeight: '80%', overflowY: 'auto'
        });

        // --- Функции закрытия объявляем ДО создания кнопок (function-декларации хойстятся) ---
        function closeModal() {
            if (modal.parentNode) modal.parentNode.removeChild(modal);
            document.removeEventListener('keydown', handleKeyDown);
        }
        function handleKeyDown(e) {
            if (e.key === 'Escape') closeModal();
        }
        document.addEventListener('keydown', handleKeyDown);

        // Панель с кнопками
        const toolbar = document.createElement('div');
        Object.assign(toolbar.style, {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '10px'
        });

        const title = document.createElement('h5');
        title.style.margin = '0';
        title.textContent = `Данные объектов (${data.length})`;

        const btnGroup = document.createElement('div');
        btnGroup.style.display = 'flex';
        btnGroup.style.gap = '8px';

        const saveButton = document.createElement('button');
        saveButton.textContent = 'Сохранить CSV';
        saveButton.className = 'btn btn-success';
        saveButton.addEventListener('click', () => saveCsv(data, username));

        const closeButtonTop = document.createElement('button');
        closeButtonTop.textContent = 'Закрыть';
        closeButtonTop.className = 'btn btn-default';
        closeButtonTop.addEventListener('click', closeModal);

        btnGroup.appendChild(saveButton);
        btnGroup.appendChild(closeButtonTop);
        toolbar.appendChild(title);
        toolbar.appendChild(btnGroup);
        modalContent.appendChild(toolbar);

        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = `
            <thead>
                <tr>
                    <th>N объекта</th><th>Наименование</th><th>ФИО собственника</th>
                    <th>Телефон 1</th><th>Телефон 2</th><th>Адрес</th><th>Закреплен</th>
                </tr>
            </thead>
            <tbody>
                ${data.map(item => `
                    <tr>
                        <td>${escapeHtml(item.numobj)}</td>
                        <td>${escapeHtml(item.nameobj)}</td>
                        <td>${escapeHtml(item.fio)}</td>
                        <td>${escapeHtml(item.mobile_phone)}</td>
                        <td>${escapeHtml(item.mobile_phone2)}</td>
                        <td>${escapeHtml(item.address)}</td>
                        <td>${escapeHtml(item.user)}</td>
                    </tr>`).join('')}
            </tbody>`;
        modalContent.appendChild(table);

        const closeButtonBottom = document.createElement('button');
        closeButtonBottom.textContent = 'Закрыть';
        closeButtonBottom.className = 'btn btn-default';
        closeButtonBottom.style.float = 'right';
        closeButtonBottom.addEventListener('click', closeModal);
        modalContent.appendChild(closeButtonBottom);

        modal.appendChild(modalContent);
        document.body.appendChild(modal);
    }

    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

})();
