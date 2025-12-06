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
}

export default ImageProcessor;

