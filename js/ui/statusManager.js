/**
 * Модуль управления статусом приложения
 */

class StatusManager {
    constructor(statusElement) {
        this.statusElement = statusElement;
    }

    /**
     * Устанавливает статус
     * @param {string} text - текст статуса
     * @param {string} type - тип: 'error', 'ok' или ''
     */
    set(text, type = '') {
        this.statusElement.textContent = text;
        this.statusElement.classList.remove("status-error", "status-ok");
        
        if (type === "error") {
            this.statusElement.classList.add("status-error");
        } else if (type === "ok") {
            this.statusElement.classList.add("status-ok");
        }
    }

    /**
     * Устанавливает статус ошибки
     * @param {string} text - текст ошибки
     */
    error(text) {
        this.set(text, 'error');
    }

    /**
     * Устанавливает статус успеха
     * @param {string} text - текст статуса
     */
    ok(text) {
        this.set(text, 'ok');
    }

    /**
     * Устанавливает предупреждение
     * @param {string} text - текст предупреждения
     */
    warning(text) {
        this.set(text, 'ok'); // Используем ok стиль, но можно добавить отдельный класс
    }
}

export default StatusManager;


