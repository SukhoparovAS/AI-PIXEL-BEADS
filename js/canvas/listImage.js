/**
 * Модуль для генерации изображения со списком бусин
 */

import { SYMBOLS } from '../config/constants.js';
import { rgbToHex } from '../utils/helpers.js';

/**
 * Подсчитывает количество бусин каждого цвета
 * @param {Array<number>} assignments - массив индексов кластеров
 * @param {number} paletteLength - длина палитры
 * @returns {Array<number>} массив количеств
 */
function countBeads(assignments, paletteLength) {
    const counts = new Array(paletteLength).fill(0);
    assignments.forEach(clusterIndex => {
        counts[clusterIndex] = (counts[clusterIndex] || 0) + 1;
    });
    return counts;
}

/**
 * Генерирует изображение со списком бусин
 * @param {Array<Object>} palette - палитра цветов
 * @param {Array<number>} assignments - массив индексов кластеров
 * @param {number} beadWidth - ширина схемы
 * @param {number} beadHeight - высота схемы
 * @returns {HTMLCanvasElement} canvas с изображением списка
 */
export function generateListImage(palette, assignments, beadWidth, beadHeight) {
    const counts = countBeads(assignments, palette.length);

    const padding = 40;
    const rowHeight = 50;
    const colorBoxSize = 30;
    const headerHeight = 60;
    const tableWidth = 800;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    // Измеряем размеры текста для определения размеров canvas
    ctx.font = "bold 24px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const titleText = "Список бусин для вышивки";
    const titleWidth = ctx.measureText(titleText).width;

    ctx.font = "14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const infoText = `Размер схемы: ${beadWidth}×${beadHeight} бусин | Итого: ${assignments.length} бусин`;
    const infoWidth = ctx.measureText(infoText).width;

    // Подсчитываем количество используемых цветов
    const usedColorsCount = counts.filter(count => count > 0).length;
    
    const contentWidth = Math.max(titleWidth, infoWidth, tableWidth);
    const totalHeight = headerHeight + (usedColorsCount * rowHeight) + padding * 2;

    canvas.width = contentWidth + padding * 2;
    canvas.height = totalHeight;

    // Белый фон
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Заголовок
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 24px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(titleText, padding, padding);

    // Информация
    ctx.fillStyle = "#6b7280";
    ctx.font = "14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(infoText, padding, padding + 35);

    const startY = padding + headerHeight;

    // Заголовок таблицы
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(padding, startY - 35, tableWidth, 30);

    ctx.fillStyle = "#e5e7eb";
    ctx.font = "bold 12px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("№", padding + 15, startY - 25);
    ctx.fillText("Символ", padding + 70, startY - 25);
    ctx.fillText("Цвет", padding + 130, startY - 25);
    ctx.fillText("HEX", padding + 280, startY - 25);
    ctx.fillText("RGB", padding + 400, startY - 25);
    ctx.fillText("Количество", padding + 600, startY - 25);

    // Строки таблицы (только цвета с количеством > 0)
    let displayIndex = 0;
    palette.forEach((c, index) => {
        const count = counts[index] || 0;
        
        // Пропускаем цвета с нулевым количеством
        if (count === 0) {
            return;
        }

        const y = startY + displayIndex * rowHeight;
        const hex = rgbToHex(c.r, c.g, c.b);
        const symbol = SYMBOLS[index] || "?";
        const rgb = `rgb(${c.r}, ${c.g}, ${c.b})`;

        // Чередующийся фон строк
        if (displayIndex % 2 === 0) {
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(padding, y, tableWidth, rowHeight);
        }

        // №
        ctx.fillStyle = "#0f172a";
        ctx.font = "14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.textBaseline = "middle";
        ctx.fillText(String(displayIndex + 1), padding + 15, y + rowHeight / 2);

        // Символ
        ctx.font = "bold 18px monospace";
        ctx.fillText(symbol, padding + 70, y + rowHeight / 2);

        // Цветной квадрат
        ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
        ctx.fillRect(padding + 130, y + (rowHeight - colorBoxSize) / 2, colorBoxSize, colorBoxSize);
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1;
        ctx.strokeRect(padding + 130, y + (rowHeight - colorBoxSize) / 2, colorBoxSize, colorBoxSize);

        // HEX
        ctx.fillStyle = "#0f172a";
        ctx.font = "14px monospace";
        ctx.fillText(hex, padding + 280, y + rowHeight / 2);

        // RGB
        ctx.fillText(rgb, padding + 400, y + rowHeight / 2);

        // Количество
        ctx.font = "bold 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        ctx.fillText(String(count), padding + 600, y + rowHeight / 2);
        
        displayIndex++;
    });

    return canvas;
}


