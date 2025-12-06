/**
 * Вспомогательные утилиты
 */

/**
 * Ограничивает значение в заданном диапазоне
 * @param {number} value - значение
 * @param {number} min - минимальное значение
 * @param {number} max - максимальное значение
 * @returns {number}
 */
export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

/**
 * Конвертирует RGB в HEX формат
 * @param {number} r - красный канал (0-255)
 * @param {number} g - зеленый канал (0-255)
 * @param {number} b - синий канал (0-255)
 * @returns {string} HEX цвет (#RRGGBB)
 */
export function rgbToHex(r, g, b) {
    const toHex = (v) => {
        const s = v.toString(16);
        return s.length === 1 ? "0" + s : s;
    };
    return "#" + toHex(r) + toHex(g) + toHex(b);
}

/**
 * Вычисляет яркость цвета
 * @param {number} r - красный канал
 * @param {number} g - зеленый канал
 * @param {number} b - синий канал
 * @returns {number} яркость (0-255)
 */
export function getBrightness(r, g, b) {
    return (r * 299 + g * 587 + b * 114) / 1000;
}

/**
 * Скачивает canvas как PNG изображение
 * @param {HTMLCanvasElement} canvas - элемент canvas
 * @param {string} filename - имя файла
 */
export function downloadCanvas(canvas, filename) {
    if (!canvas || !canvas.width || !canvas.height) {
        return;
    }
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}


