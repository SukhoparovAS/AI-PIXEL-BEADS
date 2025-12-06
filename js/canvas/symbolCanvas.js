/**
 * Модуль для отрисовки схемы с символами
 */

import { SYMBOLS } from '../config/constants.js';
import { getBrightness } from '../utils/helpers.js';

/**
 * Рисует схему с символами, обозначающими цвета
 * @param {HTMLCanvasElement} canvas - элемент canvas
 * @param {number} beadWidth - ширина в бусинах
 * @param {number} beadHeight - высота в бусинах
 * @param {Array<Object>} palette - палитра цветов [{r, g, b}, ...]
 * @param {Array<number>} assignments - массив индексов кластеров
 * @param {number} cellSize - размер ячейки в пикселях
 */
export function drawSymbolCanvas(canvas, beadWidth, beadHeight, palette, assignments, cellSize) {
    const width = beadWidth * cellSize;
    const height = beadHeight * cellSize;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    const total = beadWidth * beadHeight;

    // Рисуем цветные ячейки с символами
    for (let i = 0; i < total; i++) {
        const cluster = assignments[i];
        const c = palette[cluster];
        const symbol = SYMBOLS[cluster] || "?";

        const x = i % beadWidth;
        const y = Math.floor(i / beadWidth);

        const px = x * cellSize;
        const py = y * cellSize;

        // Рисуем фон ячейки
        ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
        ctx.fillRect(px, py, cellSize, cellSize);

        // Рисуем символ с контрастным цветом
        const cx = px + cellSize / 2;
        const cy = py + cellSize / 2;

        ctx.font = Math.round(cellSize * 0.6) + "px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const brightness = getBrightness(c.r, c.g, c.b);
        ctx.fillStyle = brightness > 128 ? "#000000" : "#ffffff";
        ctx.fillText(symbol, cx, cy);
    }

    // Рисуем сетку
    ctx.strokeStyle = "#d4d4d4";
    ctx.lineWidth = 0.5;

    for (let x = 0; x <= beadWidth; x++) {
        const px = x * cellSize + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
        ctx.stroke();
    }

    for (let y = 0; y <= beadHeight; y++) {
        const py = y * cellSize + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
        ctx.stroke();
    }
}


