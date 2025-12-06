/**
 * Модуль управления легендой цветов
 */

import { SYMBOLS } from '../config/constants.js';
import { rgbToHex } from '../utils/helpers.js';

class LegendManager {
    constructor(legendBodyElement, downloadButtonElement) {
        this.legendBody = legendBodyElement;
        this.downloadButton = downloadButtonElement;
    }

    /**
     * Подсчитывает количество бусин каждого цвета
     * @param {Array<number>} assignments - массив индексов кластеров
     * @param {number} paletteLength - длина палитры
     * @returns {Array<number>}
     */
    countBeads(assignments, paletteLength) {
        const counts = new Array(paletteLength).fill(0);
        if (assignments && assignments.length > 0) {
            assignments.forEach(clusterIndex => {
                counts[clusterIndex] = (counts[clusterIndex] || 0) + 1;
            });
        }
        return counts;
    }

    /**
     * Обновляет таблицу легенды
     * @param {Array<Object>} palette - палитра цветов
     * @param {Array<number>} assignments - массив индексов кластеров
     */
    update(palette, assignments) {
        this.legendBody.innerHTML = "";

        const counts = this.countBeads(assignments, palette.length);

        // Фильтруем цвета с количеством > 0 и переиндексируем
        let displayIndex = 1;
        palette.forEach((c, index) => {
            const count = counts[index] || 0;
            
            // Пропускаем цвета с нулевым количеством
            if (count === 0) {
                return;
            }

            const hex = rgbToHex(c.r, c.g, c.b);
            const symbol = SYMBOLS[index] || "?";

            const row = this.createLegendRow(displayIndex - 1, symbol, hex, c, count, index);
            this.legendBody.appendChild(row);
            displayIndex++;
        });

        // Показываем кнопку выгрузки, если есть данные
        if (assignments && assignments.length > 0) {
            this.downloadButton.style.display = "inline-flex";
        } else {
            this.downloadButton.style.display = "none";
        }
    }

    /**
     * Создает строку таблицы легенды
     * @param {number} displayIndex - индекс для отображения (начиная с 0)
     * @param {string} symbol - символ
     * @param {string} hex - HEX код цвета
     * @param {Object} color - объект цвета {r, g, b}
     * @param {number} count - количество бусин
     * @param {number} originalIndex - оригинальный индекс в палитре (для совместимости)
     * @returns {HTMLTableRowElement}
     */
    createLegendRow(displayIndex, symbol, hex, color, count, originalIndex) {
        const row = document.createElement("tr");

        // №
        const cellIndex = document.createElement("td");
        cellIndex.textContent = String(displayIndex + 1);
        row.appendChild(cellIndex);

        // Символ
        const cellSymbol = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = symbol;
        cellSymbol.appendChild(badge);
        row.appendChild(cellSymbol);

        // Цветной квадрат
        const cellColor = document.createElement("td");
        const colorBox = document.createElement("div");
        colorBox.className = "color-preview";
        colorBox.style.backgroundColor = hex;
        cellColor.appendChild(colorBox);
        row.appendChild(cellColor);

        // HEX
        const cellHex = document.createElement("td");
        cellHex.textContent = hex;
        row.appendChild(cellHex);

        // RGB
        const cellRgb = document.createElement("td");
        cellRgb.textContent = `rgb(${color.r}, ${color.g}, ${color.b})`;
        row.appendChild(cellRgb);

        // Количество
        const cellCount = document.createElement("td");
        cellCount.textContent = String(count);
        cellCount.style.fontWeight = "600";
        row.appendChild(cellCount);

        return row;
    }
}

export default LegendManager;

