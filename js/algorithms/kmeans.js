/**
 * K-means кластеризация для группировки цветов
 */

/**
 * Вычисляет квадрат расстояния между двумя RGB точками
 * @param {Object} p - пиксель {r, g, b}
 * @param {Object} c - центроид {r, g, b}
 * @returns {number}
 */
function distance2(p, c) {
    const dr = p.r - c.r;
    const dg = p.g - c.g;
    const db = p.b - c.b;
    return dr * dr + dg * dg + db * db;
}

/**
 * Выполняет K-means кластеризацию пикселей по RGB
 * @param {Array<Object>} pixels - массив пикселей [{r, g, b}, ...]
 * @param {number} k - количество кластеров (цветов)
 * @param {number} maxIterations - максимальное количество итераций
 * @returns {{centroids: Array, assignments: Array}} результат кластеризации
 */
export function kMeans(pixels, k, maxIterations = 12) {
    const n = pixels.length;
    
    if (n === 0) {
        return {
            centroids: [],
            assignments: []
        };
    }

    if (k > n) {
        k = n;
    }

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

    // Итерации кластеризации
    for (let iter = 0; iter < maxIterations; iter++) {
        let changed = false;

        // Присвоение пикселей к ближайшим центроидам
        for (let i = 0; i < n; i++) {
            const p = pixels[i];
            let bestIndex = 0;
            let bestDist = distance2(p, centroids[0]);
            
            for (let j = 1; j < k; j++) {
                const d = distance2(p, centroids[j]);
                if (d < bestDist) {
                    bestDist = d;
                    bestIndex = j;
                }
            }
            
            if (assignments[i] !== bestIndex) {
                assignments[i] = bestIndex;
                changed = true;
            }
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

        // Остановка, если кластеры не изменились
        if (!changed && iter > 0) {
            break;
        }
    }

    return {
        centroids: centroids,
        assignments: assignments
    };
}


