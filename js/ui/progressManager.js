/**
 * Модуль управления прогресс-барами и индикаторами загрузки
 */

class ProgressManager {
    constructor() {
        this.activeProgressBars = new Map(); // Map<id, {element, cancelCallback}>
    }

    /**
     * Создает и показывает прогресс-бар
     * @param {string} id - уникальный идентификатор прогресс-бара
     * @param {string} message - сообщение для отображения
     * @param {HTMLElement} container - контейнер для размещения прогресс-бара
     * @param {Function} cancelCallback - опциональный callback для отмены операции
     * @returns {HTMLElement} элемент прогресс-бара
     */
    show(id, message, container, cancelCallback = null) {
        // Удаляем предыдущий прогресс-бар с таким же id, если есть
        this.hide(id);

        const progressBar = document.createElement("div");
        progressBar.className = "progress-container";
        progressBar.setAttribute("data-progress-id", id);
        progressBar.innerHTML = `
            <div class="progress-content">
                <div class="progress-spinner">
                    <div class="spinner"></div>
                </div>
                <div class="progress-text">${message}</div>
                ${cancelCallback ? '<button class="progress-cancel-btn" aria-label="Отменить">✕</button>' : ''}
            </div>
            <div class="progress-bar">
                <div class="progress-bar-fill" style="width: 0%"></div>
            </div>
        `;

        container.appendChild(progressBar);

        // Добавляем обработчик отмены, если есть
        if (cancelCallback) {
            const cancelBtn = progressBar.querySelector(".progress-cancel-btn");
            cancelBtn.addEventListener("click", () => {
                cancelCallback();
                this.hide(id);
            });
        }

        this.activeProgressBars.set(id, {
            element: progressBar,
            cancelCallback: cancelCallback
        });

        return progressBar;
    }

    /**
     * Обновляет прогресс-бар
     * @param {string} id - идентификатор прогресс-бара
     * @param {number} percent - процент выполнения (0-100)
     * @param {string} message - опциональное сообщение для обновления
     */
    update(id, percent, message = null) {
        const progressData = this.activeProgressBars.get(id);
        if (!progressData) return;

        const progressBar = progressData.element;
        const fillBar = progressBar.querySelector(".progress-bar-fill");
        const textElement = progressBar.querySelector(".progress-text");

        if (fillBar) {
            const clampedPercent = Math.max(0, Math.min(100, percent));
            fillBar.style.width = `${clampedPercent}%`;
        }

        if (message && textElement) {
            textElement.textContent = message;
        }
    }

    /**
     * Скрывает и удаляет прогресс-бар
     * @param {string} id - идентификатор прогресс-бара
     */
    hide(id) {
        const progressData = this.activeProgressBars.get(id);
        if (progressData) {
            progressData.element.remove();
            this.activeProgressBars.delete(id);
        }
    }

    /**
     * Скрывает все активные прогресс-бары
     */
    hideAll() {
        this.activeProgressBars.forEach((data, id) => {
            this.hide(id);
        });
    }
}

export default ProgressManager;

