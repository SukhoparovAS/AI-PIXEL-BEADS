/**
 * Модуль обработки изображений
 */

class ImageProcessor {
    constructor(sourceCanvas) {
        this.sourceCanvas = sourceCanvas;
        this.sourceCtx = sourceCanvas.getContext("2d");
        this.loadedImage = null;
    }

    /**
     * Загружает изображение из файла
     * @param {File} file - файл изображения
     * @returns {Promise<Image>}
     */
    async loadImage(file) {
        return new Promise((resolve, reject) => {
            if (!file) {
                reject(new Error("Файл не выбран"));
                return;
            }

            const url = URL.createObjectURL(file);
            const img = new Image();
            
            img.onload = () => {
                this.loadedImage = img;
                this.sourceCanvas.width = img.width;
                this.sourceCanvas.height = img.height;
                this.sourceCtx.drawImage(img, 0, 0);
                URL.revokeObjectURL(url);
                resolve(img);
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error("Не удалось загрузить файл как изображение"));
            };

            img.src = url;
        });
    }

    /**
     * Получает загруженное изображение
     * @returns {Image|null}
     */
    getImage() {
        return this.loadedImage;
    }

    /**
     * Извлекает пиксели из изображения с указанным размером
     * @param {number} width - ширина в пикселях
     * @param {number} height - высота в пикселях
     * @returns {Array<Object>} массив пикселей [{r, g, b}, ...]
     */
    extractPixels(width, height) {
        if (!this.loadedImage) {
            throw new Error("Изображение не загружено");
        }

        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = width;
        tempCanvas.height = height;
        const tempCtx = tempCanvas.getContext("2d");
        
        tempCtx.clearRect(0, 0, width, height);
        tempCtx.drawImage(this.loadedImage, 0, 0, width, height);

        const imgData = tempCtx.getImageData(0, 0, width, height);
        const data = imgData.data;

        const pixels = [];
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                pixels.push({
                    r: data[idx],
                    g: data[idx + 1],
                    b: data[idx + 2]
                });
            }
        }

        return pixels;
    }

    /**
     * Определяет приблизительное количество уникальных цветов в изображении
     * Использует упрощенный k-means на уменьшенной версии изображения
     * @param {number} maxColors - максимальное количество цветов для поиска
     * @returns {number} количество уникальных цветов (от 2 до maxColors)
     */
    estimateUniqueColors(maxColors = 60) {
        if (!this.loadedImage) {
            return 8; // Значение по умолчанию
        }

        // Используем уменьшенную версию изображения для производительности
        const sampleSize = 150; // Максимальный размер для анализа
        const scale = Math.min(sampleSize / this.loadedImage.width, sampleSize / this.loadedImage.height);
        const sampleWidth = Math.max(1, Math.floor(this.loadedImage.width * scale));
        const sampleHeight = Math.max(1, Math.floor(this.loadedImage.height * scale));

        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = sampleWidth;
        tempCanvas.height = sampleHeight;
        const tempCtx = tempCanvas.getContext("2d");
        
        tempCtx.drawImage(this.loadedImage, 0, 0, sampleWidth, sampleHeight);
        const imgData = tempCtx.getImageData(0, 0, sampleWidth, sampleHeight);
        const data = imgData.data;

        // Извлекаем пиксели
        const pixels = [];
        for (let i = 0; i < data.length; i += 4) {
            pixels.push({
                r: data[i],
                g: data[i + 1],
                b: data[i + 2]
            });
        }

        // Используем бинарный поиск оптимального количества цветов
        // Тестируем разные значения k и выбираем оптимальное
        let bestK = 2;
        let minK = 2;
        let maxK = Math.min(maxColors, Math.min(20, pixels.length)); // Ограничиваем для производительности
        
        // Быстрая оценка: пробуем несколько значений k
        const testValues = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
        let bestScore = Infinity;
        
        for (const k of testValues) {
            if (k > maxK) break;
            
            const score = this._evaluateKMeans(pixels, k);
            if (score < bestScore) {
                bestScore = score;
                bestK = k;
            }
        }
        
        // Ограничиваем разумными пределами
        return Math.max(2, Math.min(bestK, maxColors));
    }

    /**
     * Быстрая оценка качества k-means кластеризации
     * @param {Array<Object>} pixels - массив пикселей
     * @param {number} k - количество кластеров
     * @returns {number} оценка (меньше = лучше)
     */
    _evaluateKMeans(pixels, k) {
        if (pixels.length === 0 || k > pixels.length) {
            return Infinity;
        }

        // Упрощенный k-means с меньшим количеством итераций
        const n = pixels.length;
        const maxIterations = 5; // Меньше итераций для скорости
        
        // Инициализация центроидов случайными пикселями
        const centroids = [];
        const usedIndices = new Set();
        
        while (centroids.length < k) {
            const idx = Math.floor(Math.random() * n);
            if (!usedIndices.has(idx)) {
                usedIndices.add(idx);
                const p = pixels[idx];
                centroids.push({ r: p.r, g: p.g, b: p.b });
            }
        }

        const assignments = new Array(n).fill(0);

        // Несколько итераций k-means
        for (let iter = 0; iter < maxIterations; iter++) {
            // Присвоение пикселей к ближайшим центроидам
            for (let i = 0; i < n; i++) {
                const p = pixels[i];
                let bestIndex = 0;
                let bestDist = this._distance2(p, centroids[0]);
                
                for (let j = 1; j < k; j++) {
                    const d = this._distance2(p, centroids[j]);
                    if (d < bestDist) {
                        bestDist = d;
                        bestIndex = j;
                    }
                }
                
                assignments[i] = bestIndex;
            }

            // Пересчет центроидов
            const sums = [];
            for (let j = 0; j < k; j++) {
                sums.push({ r: 0, g: 0, b: 0, count: 0 });
            }

            for (let i = 0; i < n; i++) {
                const cluster = assignments[i];
                const p = pixels[i];
                const s = sums[cluster];
                s.r += p.r;
                s.g += p.g;
                s.b += p.b;
                s.count += 1;
            }

            for (let j = 0; j < k; j++) {
                const s = sums[j];
                if (s.count > 0) {
                    centroids[j].r = Math.round(s.r / s.count);
                    centroids[j].g = Math.round(s.g / s.count);
                    centroids[j].b = Math.round(s.b / s.count);
                }
            }
        }

        // Вычисляем среднее квадратичное расстояние (WCSS - Within-Cluster Sum of Squares)
        let totalDist = 0;
        for (let i = 0; i < n; i++) {
            const p = pixels[i];
            const c = centroids[assignments[i]];
            totalDist += this._distance2(p, c);
        }

        // Используем WCSS с поправкой на количество кластеров (упрощенный AIC)
        // Чем меньше WCSS, тем лучше, но добавляем штраф за большое количество кластеров
        const wcss = totalDist / n;
        const penalty = k * 100; // Штраф за каждый дополнительный кластер
        
        return wcss + penalty;
    }

    /**
     * Вычисляет квадрат расстояния между двумя RGB точками
     * @param {Object} p - пиксель {r, g, b}
     * @param {Object} c - центроид {r, g, b}
     * @returns {number}
     */
    _distance2(p, c) {
        const dr = p.r - c.r;
        const dg = p.g - c.g;
        const db = p.b - c.b;
        return dr * dr + dg * dg + db * db;
    }
}

export default ImageProcessor;


