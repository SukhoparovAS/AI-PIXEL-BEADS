/**
 * Модуль генерации схемы для вышивки бусинами
 */

import { 
    DEFAULT_BEAD_WIDTH, 
    DEFAULT_COLOR_COUNT,
    MIN_BEAD_WIDTH, 
    MAX_BEAD_WIDTH, 
    MIN_COLOR_COUNT,
    KMEANS_MAX_ITERATIONS 
} from '../config/constants.js';
import { SYMBOLS } from '../config/constants.js';
import { clamp } from '../utils/helpers.js';
import { kMeans } from '../algorithms/kmeans.js';

class BeadGenerator {
    constructor(imageProcessor) {
        this.imageProcessor = imageProcessor;
    }

    /**
     * Генерирует схему для вышивки
     * @param {number} beadWidth - ширина в бусинах
     * @param {number} colorCount - количество цветов
     * @returns {{beadWidth: number, beadHeight: number, palette: Array, assignments: Array}}
     */
    generate(beadWidth, colorCount) {
        const image = this.imageProcessor.getImage();
        if (!image) {
            throw new Error("Изображение не загружено");
        }

        // Валидация и нормализация параметров
        beadWidth = this.validateBeadWidth(beadWidth);
        colorCount = this.validateColorCount(colorCount);

        // Вычисляем высоту с сохранением пропорций
        const beadHeight = this.calculateBeadHeight(image, beadWidth);

        // Извлекаем пиксели
        const pixels = this.imageProcessor.extractPixels(beadWidth, beadHeight);

        // Кластеризация цветов
        const kmeansResult = kMeans(pixels, colorCount, KMEANS_MAX_ITERATIONS);

        return {
            beadWidth,
            beadHeight,
            palette: kmeansResult.centroids,
            assignments: kmeansResult.assignments
        };
    }

    /**
     * Валидирует и нормализует ширину в бусинах
     * @param {number} beadWidth - исходная ширина
     * @returns {number}
     */
    validateBeadWidth(beadWidth) {
        if (!Number.isFinite(beadWidth)) {
            return DEFAULT_BEAD_WIDTH;
        }
        return clamp(beadWidth, MIN_BEAD_WIDTH, MAX_BEAD_WIDTH);
    }

    /**
     * Валидирует и нормализует количество цветов
     * @param {number} colorCount - исходное количество
     * @returns {number}
     */
    validateColorCount(colorCount) {
        if (!Number.isFinite(colorCount)) {
            return DEFAULT_COLOR_COUNT;
        }
        return clamp(colorCount, MIN_COLOR_COUNT, SYMBOLS.length);
    }

    /**
     * Вычисляет высоту схемы с сохранением пропорций
     * @param {Image} image - исходное изображение
     * @param {number} beadWidth - ширина в бусинах
     * @returns {number}
     */
    calculateBeadHeight(image, beadWidth) {
        return Math.max(1, Math.round(image.height * beadWidth / image.width));
    }
}

export default BeadGenerator;


