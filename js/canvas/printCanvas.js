/**
 * Модуль для генерации печатных версий в формате A4
 */

import { SYMBOLS } from '../config/constants.js';
import { rgbToHex } from '../utils/helpers.js';

// Размеры A4 в пикселях при 300 DPI (для качественной печати)
const A4_WIDTH_300DPI = 2480;  // 210 мм
const A4_HEIGHT_300DPI = 3508; // 297 мм
const A4_MARGIN = 100; // отступы в пикселях

/**
 * Вычисляет оптимальное количество листов для разбивки
 * @param {number} contentWidth - ширина контента (после поворота, если нужен)
 * @param {number} contentHeight - высота контента (после поворота, если нужен)
 * @param {boolean} rotated - повернуто ли изображение (для учета доступного пространства)
 * @returns {{pagesX: number, pagesY: number, totalPages: number}}
 */
function calculateOptimalPages(contentWidth, contentHeight, rotated = false) {
    const availableWidth = A4_WIDTH_300DPI - A4_MARGIN * 2;
    const availableHeight = A4_HEIGHT_300DPI - A4_MARGIN * 2;
    
    // Если повернуто, используем большее пространство (высота A4 больше ширины)
    const effectiveWidth = rotated ? availableHeight : availableWidth;
    const effectiveHeight = rotated ? availableWidth : availableHeight;

    const pagesX = Math.max(1, Math.ceil(contentWidth / effectiveWidth));
    const pagesY = Math.max(1, Math.ceil(contentHeight / effectiveHeight));

    return {
        pagesX,
        pagesY,
        totalPages: pagesX * pagesY
    };
}

/**
 * Генерирует печатную версию схемы с символами, разбитую на листы A4
 * @param {number} beadWidth - ширина в бусинах
 * @param {number} beadHeight - высота в бусинах
 * @param {Array<Object>} palette - палитра цветов
 * @param {Array<number>} assignments - массив индексов кластеров
 * @param {number} cellSize - размер ячейки в пикселях
 * @param {number} pagesX - количество листов по горизонтали (0 = автоматически)
 * @param {number} pagesY - количество листов по вертикали (0 = автоматически)
 * @returns {Array<HTMLCanvasElement>} массив canvas для каждого листа
 */
export function generatePrintSymbols(beadWidth, beadHeight, palette, assignments, cellSize, pagesX = 0, pagesY = 0) {
    const originalContentWidth = beadWidth * cellSize;
    const originalContentHeight = beadHeight * cellSize;
    
    // Определяем, нужно ли поворачивать изображение для лучшего использования пространства A4
    // Если изображение альбомное (шире, чем выше), поворачиваем на 90° против часовой стрелки
    const needsRotation = originalContentWidth > originalContentHeight;
    
    // При повороте на 90° против часовой стрелки: ширина становится высотой, высота становится шириной
    const contentWidth = needsRotation ? originalContentHeight : originalContentWidth;
    const contentHeight = needsRotation ? originalContentWidth : originalContentHeight;

    // Вычисляем оптимальное количество листов с учетом поворота
    const optimal = calculateOptimalPages(contentWidth, contentHeight, needsRotation);
    if (pagesX === 0) pagesX = optimal.pagesX;
    if (pagesY === 0) pagesY = optimal.pagesY;

    // При повороте меняем местами доступное пространство
    const availableWidth = needsRotation ? (A4_HEIGHT_300DPI - A4_MARGIN * 2) : (A4_WIDTH_300DPI - A4_MARGIN * 2);
    const availableHeight = needsRotation ? (A4_WIDTH_300DPI - A4_MARGIN * 2) : (A4_HEIGHT_300DPI - A4_MARGIN * 2);

    const pages = [];
    
    // При повороте меняем местами размеры для разбиения на страницы
    const effectiveBeadWidth = needsRotation ? beadHeight : beadWidth;
    const effectiveBeadHeight = needsRotation ? beadWidth : beadHeight;
    
    const beadsPerPageX = Math.ceil(effectiveBeadWidth / pagesX);
    const beadsPerPageY = Math.ceil(effectiveBeadHeight / pagesY);

    for (let pageY = 0; pageY < pagesY; pageY++) {
        for (let pageX = 0; pageX < pagesX; pageX++) {
            const canvas = document.createElement("canvas");
            canvas.width = A4_WIDTH_300DPI;
            canvas.height = A4_HEIGHT_300DPI;
            const ctx = canvas.getContext("2d");

            // Белый фон
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Вычисляем область схемы для этого листа
            // При повороте координаты меняются местами
            const startBeadX = needsRotation ? 
                (pageY * beadsPerPageY) : 
                (pageX * beadsPerPageX);
            const startBeadY = needsRotation ? 
                (pageX * beadsPerPageX) : 
                (pageY * beadsPerPageY);
            
            const endBeadX = Math.min(startBeadX + (needsRotation ? beadsPerPageY : beadsPerPageX), beadWidth);
            const endBeadY = Math.min(startBeadY + (needsRotation ? beadsPerPageX : beadsPerPageY), beadHeight);

            const beadsOnPageX = endBeadX - startBeadX;
            const beadsOnPageY = endBeadY - startBeadY;

            // Масштабируем под доступное пространство
            const scaleX = availableWidth / (beadsOnPageX * cellSize);
            const scaleY = availableHeight / (beadsOnPageY * cellSize);
            const scale = Math.min(scaleX, scaleY);

            const scaledCellSize = cellSize * scale;
            const scaledWidth = beadsOnPageX * scaledCellSize;
            const scaledHeight = beadsOnPageY * scaledCellSize;

            // Центрируем на странице
            const centerX = A4_WIDTH_300DPI / 2;
            const centerY = A4_HEIGHT_300DPI / 2;

            // Сохраняем состояние контекста
            ctx.save();

            // Если нужно повернуть, применяем трансформацию
            if (needsRotation) {
                // Поворачиваем на 90° против часовой стрелки вокруг центра страницы
                ctx.translate(centerX, centerY);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(-centerY, -centerX);
                
                // При повороте смещения также меняются местами
                const offsetX = centerY - scaledWidth / 2;
                const offsetY = centerX - scaledHeight / 2;
                
                // Рисуем схему с повернутыми координатами
                for (let by = startBeadY; by < endBeadY; by++) {
                    for (let bx = startBeadX; bx < endBeadX; bx++) {
                        const i = by * beadWidth + bx;
                        const cluster = assignments[i];
                        const c = palette[cluster];
                        const symbol = SYMBOLS[cluster] || "?";

                        const localX = bx - startBeadX;
                        const localY = by - startBeadY;

                        const px = offsetX + localX * scaledCellSize;
                        const py = offsetY + localY * scaledCellSize;

                        // Фон ячейки
                        ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
                        ctx.fillRect(px, py, scaledCellSize, scaledCellSize);

                        // Символ
                        const brightness = (c.r * 299 + c.g * 587 + c.b * 114) / 1000;
                        ctx.fillStyle = brightness > 128 ? "#000000" : "#ffffff";
                        ctx.font = `${Math.round(scaledCellSize * 0.6)}px monospace`;
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillText(
                            symbol,
                            px + scaledCellSize / 2,
                            py + scaledCellSize / 2
                        );
                    }
                }

                // Рисуем сетку
                ctx.strokeStyle = "#d4d4d4";
                ctx.lineWidth = 1;
                for (let x = 0; x <= beadsOnPageX; x++) {
                    const px = offsetX + x * scaledCellSize + 0.5;
                    ctx.beginPath();
                    ctx.moveTo(px, offsetY);
                    ctx.lineTo(px, offsetY + scaledHeight);
                    ctx.stroke();
                }
                for (let y = 0; y <= beadsOnPageY; y++) {
                    const py = offsetY + y * scaledCellSize + 0.5;
                    ctx.beginPath();
                    ctx.moveTo(offsetX, py);
                    ctx.lineTo(offsetX + scaledWidth, py);
                    ctx.stroke();
                }
            } else {
                // Без поворота - обычная отрисовка
                const offsetX = A4_MARGIN + (availableWidth - scaledWidth) / 2;
                const offsetY = A4_MARGIN + (availableHeight - scaledHeight) / 2;

                // Рисуем схему
                for (let by = startBeadY; by < endBeadY; by++) {
                    for (let bx = startBeadX; bx < endBeadX; bx++) {
                        const i = by * beadWidth + bx;
                        const cluster = assignments[i];
                        const c = palette[cluster];
                        const symbol = SYMBOLS[cluster] || "?";

                        const localX = bx - startBeadX;
                        const localY = by - startBeadY;

                        const px = offsetX + localX * scaledCellSize;
                        const py = offsetY + localY * scaledCellSize;

                        // Фон ячейки
                        ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
                        ctx.fillRect(px, py, scaledCellSize, scaledCellSize);

                        // Символ
                        const brightness = (c.r * 299 + c.g * 587 + c.b * 114) / 1000;
                        ctx.fillStyle = brightness > 128 ? "#000000" : "#ffffff";
                        ctx.font = `${Math.round(scaledCellSize * 0.6)}px monospace`;
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillText(
                            symbol,
                            px + scaledCellSize / 2,
                            py + scaledCellSize / 2
                        );
                    }
                }

                // Рисуем сетку
                ctx.strokeStyle = "#d4d4d4";
                ctx.lineWidth = 1;
                for (let x = 0; x <= beadsOnPageX; x++) {
                    const px = offsetX + x * scaledCellSize + 0.5;
                    ctx.beginPath();
                    ctx.moveTo(px, offsetY);
                    ctx.lineTo(px, offsetY + scaledHeight);
                    ctx.stroke();
                }
                for (let y = 0; y <= beadsOnPageY; y++) {
                    const py = offsetY + y * scaledCellSize + 0.5;
                    ctx.beginPath();
                    ctx.moveTo(offsetX, py);
                    ctx.lineTo(offsetX + scaledWidth, py);
                    ctx.stroke();
                }
            }

            // Восстанавливаем состояние контекста
            ctx.restore();

            // Номер листа (рисуем после восстановления, чтобы он не поворачивался)
            const pageNum = pageY * pagesX + pageX + 1;
            ctx.fillStyle = "#666666";
            ctx.font = "24px sans-serif";
            ctx.textAlign = "right";
            ctx.textBaseline = "bottom";
            ctx.fillText(
                `Страница ${pageNum} из ${pagesX * pagesY}`,
                A4_WIDTH_300DPI - A4_MARGIN,
                A4_HEIGHT_300DPI - A4_MARGIN
            );

            pages.push(canvas);
        }
    }

    return { pages, pagesX, pagesY, optimal, rotated: needsRotation };
}

/**
 * Генерирует печатную версию цветного изображения, разбитую на листы A4
 * @param {number} beadWidth - ширина в бусинах
 * @param {number} beadHeight - высота в бусинах
 * @param {Array<Object>} palette - палитра цветов
 * @param {Array<number>} assignments - массив индексов кластеров
 * @param {boolean} showGrid - показывать сетку
 * @param {number} pagesX - количество листов по горизонтали (0 = автоматически)
 * @param {number} pagesY - количество листов по вертикали (0 = автоматически)
 * @returns {Array<HTMLCanvasElement>} массив canvas для каждого листа
 */
export function generatePrintColor(beadWidth, beadHeight, palette, assignments, showGrid, pagesX = 0, pagesY = 0) {
    // Для расчета оптимального количества страниц используем тот же подход, что и для символов
    // Используем фиксированный размер для расчета разбиения, чтобы разбиение было по количеству бусин
    // Для цветного изображения используем достаточный размер для правильного разбиения
    // (аналогично cellSize = 28 для символов, но адаптированный для цветного изображения)
    const basePixelSizeForCalculation = showGrid ? 10 : 8; // Базовый размер для расчета разбиения
    const originalContentWidth = beadWidth * basePixelSizeForCalculation;
    const originalContentHeight = beadHeight * basePixelSizeForCalculation;
    
    // Определяем, нужно ли поворачивать изображение
    const needsRotation = originalContentWidth > originalContentHeight;
    
    // При повороте на 90° против часовой стрелки: ширина становится высотой, высота становится шириной
    const contentWidth = needsRotation ? originalContentHeight : originalContentWidth;
    const contentHeight = needsRotation ? originalContentWidth : originalContentHeight;

    // Вычисляем оптимальное количество страниц на основе количества бусин (как для символов)
    const optimal = calculateOptimalPages(contentWidth, contentHeight, needsRotation);
    if (pagesX === 0) pagesX = optimal.pagesX;
    if (pagesY === 0) pagesY = optimal.pagesY;

    // При повороте меняем местами доступное пространство
    const availableWidth = needsRotation ? (A4_HEIGHT_300DPI - A4_MARGIN * 2) : (A4_WIDTH_300DPI - A4_MARGIN * 2);
    const availableHeight = needsRotation ? (A4_WIDTH_300DPI - A4_MARGIN * 2) : (A4_HEIGHT_300DPI - A4_MARGIN * 2);

    const pages = [];
    
    // При повороте меняем местами размеры для разбиения на страницы
    const effectiveBeadWidth = needsRotation ? beadHeight : beadWidth;
    const effectiveBeadHeight = needsRotation ? beadWidth : beadHeight;
    
    const beadsPerPageX = Math.ceil(effectiveBeadWidth / pagesX);
    const beadsPerPageY = Math.ceil(effectiveBeadHeight / pagesY);

    for (let pageY = 0; pageY < pagesY; pageY++) {
        for (let pageX = 0; pageX < pagesX; pageX++) {
            const canvas = document.createElement("canvas");
            canvas.width = A4_WIDTH_300DPI;
            canvas.height = A4_HEIGHT_300DPI;
            const ctx = canvas.getContext("2d");

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Вычисляем область для этого листа
            const startBeadX = needsRotation ? 
                (pageY * beadsPerPageY) : 
                (pageX * beadsPerPageX);
            const startBeadY = needsRotation ? 
                (pageX * beadsPerPageX) : 
                (pageY * beadsPerPageY);
            
            const endBeadX = Math.min(startBeadX + (needsRotation ? beadsPerPageY : beadsPerPageX), beadWidth);
            const endBeadY = Math.min(startBeadY + (needsRotation ? beadsPerPageX : beadsPerPageY), beadHeight);

            const beadsOnPageX = endBeadX - startBeadX;
            const beadsOnPageY = endBeadY - startBeadY;

            // Вычисляем оптимальный размер пикселя для печати на основе доступного пространства
            // Используем тот же подход, что и для символов - масштабируем базовый размер
            const scaleX = availableWidth / (beadsOnPageX * basePixelSizeForCalculation);
            const scaleY = availableHeight / (beadsOnPageY * basePixelSizeForCalculation);
            const scale = Math.min(scaleX, scaleY);

            // Вычисляем финальный размер пикселя (минимум 1px для качества)
            // Используем базовый размер для расчета, но масштабируем его
            const scaledPixelSize = Math.max(1, basePixelSizeForCalculation * scale);
            
            // Вычисляем точные размеры с учетом масштаба
            const scaledWidth = beadsOnPageX * scaledPixelSize;
            const scaledHeight = beadsOnPageY * scaledPixelSize;

            // Центрируем на странице
            const centerX = A4_WIDTH_300DPI / 2;
            const centerY = A4_HEIGHT_300DPI / 2;

            // Сохраняем состояние контекста
            ctx.save();

            // Если нужно повернуть, применяем трансформацию
            if (needsRotation) {
                // Поворачиваем на 90° против часовой стрелки вокруг центра страницы
                ctx.translate(centerX, centerY);
                ctx.rotate(-Math.PI / 2);
                ctx.translate(-centerY, -centerX);
                
                const offsetX = centerY - scaledWidth / 2;
                const offsetY = centerX - scaledHeight / 2;

                // Используем fillRect для точной отрисовки без искажений
                for (let by = startBeadY; by < endBeadY; by++) {
                    for (let bx = startBeadX; bx < endBeadX; bx++) {
                        const i = by * beadWidth + bx;
                        const cluster = assignments[i];
                        const c = palette[cluster];

                        const localX = bx - startBeadX;
                        const localY = by - startBeadY;

                        // Используем точные координаты без округления для избежания накопления ошибок
                        const px = offsetX + localX * scaledPixelSize;
                        const py = offsetY + localY * scaledPixelSize;

                        // Рисуем бусину
                        ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
                        ctx.fillRect(px, py, scaledPixelSize, scaledPixelSize);

                        // Рисуем сетку если нужно
                        if (showGrid) {
                            ctx.strokeStyle = "rgb(80, 80, 80)";
                            ctx.lineWidth = 1;
                            ctx.strokeRect(px, py, scaledPixelSize, scaledPixelSize);
                        }
                    }
                }
            } else {
                // Без поворота - обычная отрисовка
                const offsetX = A4_MARGIN + (availableWidth - scaledWidth) / 2;
                const offsetY = A4_MARGIN + (availableHeight - scaledHeight) / 2;

                // Используем fillRect для точной отрисовки без искажений
                for (let by = startBeadY; by < endBeadY; by++) {
                    for (let bx = startBeadX; bx < endBeadX; bx++) {
                        const i = by * beadWidth + bx;
                        const cluster = assignments[i];
                        const c = palette[cluster];

                        const localX = bx - startBeadX;
                        const localY = by - startBeadY;

                        // Используем точные координаты без округления для избежания накопления ошибок
                        const px = offsetX + localX * scaledPixelSize;
                        const py = offsetY + localY * scaledPixelSize;

                        // Рисуем бусину
                        ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
                        ctx.fillRect(px, py, scaledPixelSize, scaledPixelSize);

                        // Рисуем сетку если нужно
                        if (showGrid) {
                            ctx.strokeStyle = "rgb(80, 80, 80)";
                            ctx.lineWidth = 1;
                            ctx.strokeRect(px, py, scaledPixelSize, scaledPixelSize);
                        }
                    }
                }
            }

            // Восстанавливаем состояние контекста
            ctx.restore();

            const pageNum = pageY * pagesX + pageX + 1;
            ctx.fillStyle = "#666666";
            ctx.font = "24px sans-serif";
            ctx.textAlign = "right";
            ctx.textBaseline = "bottom";
            ctx.fillText(
                `Страница ${pageNum} из ${pagesX * pagesY}`,
                A4_WIDTH_300DPI - A4_MARGIN,
                A4_HEIGHT_300DPI - A4_MARGIN
            );

            pages.push(canvas);
        }
    }

    return { pages, pagesX, pagesY, optimal, rotated: needsRotation };
}

/**
 * Генерирует печатную версию списка бусин, разбитую на листы A4
 * @param {Array<Object>} palette - палитра цветов
 * @param {Array<number>} assignments - массив индексов кластеров
 * @param {number} beadWidth - ширина схемы
 * @param {number} beadHeight - высота схемы
 * @param {number} rowsPerPage - количество строк на странице (0 = автоматически)
 * @returns {Array<HTMLCanvasElement>} массив canvas для каждого листа
 */
export function generatePrintList(palette, assignments, beadWidth, beadHeight, rowsPerPage = 0) {
    const counts = new Array(palette.length).fill(0);
    assignments.forEach(clusterIndex => {
        counts[clusterIndex] = (counts[clusterIndex] || 0) + 1;
    });

    // Фильтруем только используемые цвета (с количеством > 0)
    const usedColors = [];
    palette.forEach((c, index) => {
        if (counts[index] > 0) {
            usedColors.push({ color: c, originalIndex: index, count: counts[index] });
        }
    });

    const totalRows = usedColors.length;
    const rowHeight = 50;
    const headerHeight = 100;
    const padding = 40;

    // Вычисляем оптимальное количество строк на странице
    const availableHeight = A4_HEIGHT_300DPI - A4_MARGIN * 2 - headerHeight;
    const optimalRowsPerPage = rowsPerPage || Math.max(1, Math.floor(availableHeight / rowHeight));
    const totalPages = Math.ceil(totalRows / optimalRowsPerPage);

    const pages = [];

    for (let page = 0; page < totalPages; page++) {
        const canvas = document.createElement("canvas");
        canvas.width = A4_WIDTH_300DPI;
        canvas.height = A4_HEIGHT_300DPI;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const startRow = page * optimalRowsPerPage;
        const endRow = Math.min(startRow + optimalRowsPerPage, totalRows);
        const rowsOnPage = endRow - startRow;

        // Заголовок
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 32px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText("Список бусин для вышивки", A4_MARGIN, A4_MARGIN);

        ctx.fillStyle = "#6b7280";
        ctx.font = "16px system-ui, sans-serif";
        ctx.fillText(
            `Размер схемы: ${beadWidth}×${beadHeight} бусин | Итого: ${assignments.length} бусин`,
            A4_MARGIN,
            A4_MARGIN + 40
        );

        const startY = A4_MARGIN + headerHeight;
        const tableWidth = A4_WIDTH_300DPI - A4_MARGIN * 2;

        // Заголовок таблицы
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(A4_MARGIN, startY - 40, tableWidth, 35);

        ctx.fillStyle = "#e5e7eb";
        ctx.font = "bold 14px system-ui, sans-serif";
        ctx.fillText("№", A4_MARGIN + 20, startY - 25);
        ctx.fillText("Символ", A4_MARGIN + 80, startY - 25);
        ctx.fillText("Цвет", A4_MARGIN + 150, startY - 25);
        ctx.fillText("HEX", A4_MARGIN + 300, startY - 25);
        ctx.fillText("RGB", A4_MARGIN + 450, startY - 25);
        ctx.fillText("Количество", A4_MARGIN + 700, startY - 25);

        // Строки таблицы (только используемые цвета)
        for (let i = startRow; i < endRow; i++) {
            const item = usedColors[i];
            const c = item.color;
            const hex = rgbToHex(c.r, c.g, c.b);
            const symbol = SYMBOLS[item.originalIndex] || "?";
            const count = item.count;
            const rgb = `rgb(${c.r}, ${c.g}, ${c.b})`;

            const y = startY + (i - startRow) * rowHeight;

            if ((i - startRow) % 2 === 0) {
                ctx.fillStyle = "#f8fafc";
                ctx.fillRect(A4_MARGIN, y, tableWidth, rowHeight);
            }

            ctx.fillStyle = "#0f172a";
            ctx.font = "16px system-ui, sans-serif";
            ctx.textBaseline = "middle";
            ctx.fillText(String(i + 1), A4_MARGIN + 20, y + rowHeight / 2);

            ctx.font = "bold 20px monospace";
            ctx.fillText(symbol, A4_MARGIN + 80, y + rowHeight / 2);

            ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
            ctx.fillRect(A4_MARGIN + 150, y + 10, 30, 30);
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 1;
            ctx.strokeRect(A4_MARGIN + 150, y + 10, 30, 30);

            ctx.fillStyle = "#0f172a";
            ctx.font = "16px monospace";
            ctx.fillText(hex, A4_MARGIN + 300, y + rowHeight / 2);
            ctx.fillText(rgb, A4_MARGIN + 450, y + rowHeight / 2);

            ctx.font = "bold 16px system-ui, sans-serif";
            ctx.fillText(String(count), A4_MARGIN + 700, y + rowHeight / 2);
        }

        // Номер страницы
        ctx.fillStyle = "#666666";
        ctx.font = "20px sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(
            `Страница ${page + 1} из ${totalPages}`,
            A4_WIDTH_300DPI - A4_MARGIN,
            A4_HEIGHT_300DPI - A4_MARGIN
        );

        pages.push(canvas);
    }

    return { pages, rowsPerPage: optimalRowsPerPage, totalPages };
}


