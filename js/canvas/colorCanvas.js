/**
 * Модуль для отрисовки цветного пиксельного изображения
 */

import { GRID_SCALE } from '../config/constants.js';

/**
 * Рисует цветное пиксельное изображение с опциональной сеткой
 * @param {HTMLCanvasElement} canvas - элемент canvas
 * @param {number} beadWidth - ширина в бусинах
 * @param {number} beadHeight - высота в бусинах
 * @param {Array<Object>} palette - палитра цветов [{r, g, b}, ...]
 * @param {Array<number>} assignments - массив индексов кластеров для каждого пикселя
 * @param {boolean} showGrid - показывать ли сетку
 */
export function drawColorCanvas(canvas, beadWidth, beadHeight, palette, assignments, showGrid = false) {
    const scale = showGrid ? GRID_SCALE : 1;
    canvas.width = beadWidth * scale;
    canvas.height = beadHeight * scale;

    const ctx = canvas.getContext("2d");
    const imgData = ctx.createImageData(beadWidth * scale, beadHeight * scale);
    const data = imgData.data;

    const total = beadWidth * beadHeight;
    
    for (let i = 0; i < total; i++) {
        const cluster = assignments[i];
        const c = palette[cluster];
        const x = i % beadWidth;
        const y = Math.floor(i / beadWidth);
        
        for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
                const px = x * scale + sx;
                const py = y * scale + sy;
                const idx = (py * beadWidth * scale + px) * 4;
                
                // Рисуем сетку на границах пикселей
                if (showGrid && (sx === 0 || sy === 0 || sx === scale - 1 || sy === scale - 1)) {
                    data[idx] = 80;
                    data[idx + 1] = 80;
                    data[idx + 2] = 80;
                    data[idx + 3] = 255;
                } else {
                    data[idx] = c.r;
                    data[idx + 1] = c.g;
                    data[idx + 2] = c.b;
                    data[idx + 3] = 255;
                }
            }
        }
    }

    ctx.putImageData(imgData, 0, 0);
}
