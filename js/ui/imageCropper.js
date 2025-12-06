/**
 * Модуль для обрезки изображений
 */

class ImageCropper {
    constructor() {
        this.cropCanvas = null;
        this.cropCtx = null;
        this.sourceImage = null;
        this.cropArea = { x: 0, y: 0, width: 0, height: 0 };
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
    }

    /**
     * Инициализирует редактор обрезки
     * @param {HTMLCanvasElement} canvas - canvas для отображения
     * @param {Image} image - исходное изображение
     */
    init(canvas, image) {
        this.cropCanvas = canvas;
        this.cropCtx = canvas.getContext("2d");
        this.sourceImage = image;
        
        // Рассчитываем масштаб для отображения
        const maxWidth = Math.min(window.innerWidth * 0.8, 800);
        const maxHeight = Math.min(window.innerHeight * 0.6, 600);
        
        this.scale = Math.min(
            maxWidth / image.width,
            maxHeight / image.height,
            1
        );
        
        canvas.width = image.width * this.scale;
        canvas.height = image.height * this.scale;
        
        // Инициализируем область обрезки на всё изображение
        this.cropArea = {
            x: 0,
            y: 0,
            width: image.width,
            height: image.height
        };
        
        this.draw();
        this.attachEventListeners();
    }

    /**
     * Отрисовывает изображение и область обрезки
     */
    draw() {
        if (!this.cropCtx || !this.sourceImage) return;
        
        const ctx = this.cropCtx;
        const canvas = this.cropCanvas;
        
        // Очищаем canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Рисуем изображение
        ctx.drawImage(
            this.sourceImage,
            0, 0, this.sourceImage.width, this.sourceImage.height,
            0, 0, canvas.width, canvas.height
        );
        
        // Рисуем затемнение вне области обрезки
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Вырезаем область обрезки
        const cropX = this.cropArea.x * this.scale;
        const cropY = this.cropArea.y * this.scale;
        const cropW = this.cropArea.width * this.scale;
        const cropH = this.cropArea.height * this.scale;
        
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillRect(cropX, cropY, cropW, cropH);
        ctx.restore();
        
        // Рисуем рамку области обрезки
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(cropX, cropY, cropW, cropH);
        
        // Рисуем углы для изменения размера
        const cornerSize = 12;
        ctx.fillStyle = "#3b82f6";
        ctx.setLineDash([]);
        
        // Углы
        const corners = [
            [cropX, cropY], // левый верхний
            [cropX + cropW, cropY], // правый верхний
            [cropX, cropY + cropH], // левый нижний
            [cropX + cropW, cropY + cropH] // правый нижний
        ];
        
        corners.forEach(([x, y]) => {
            ctx.fillRect(x - cornerSize / 2, y - cornerSize / 2, cornerSize, cornerSize);
        });
        
        // Показываем размеры
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.fillRect(cropX, cropY - 25, cropW, 20);
        ctx.fillStyle = "#fff";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
            `${Math.round(this.cropArea.width)} × ${Math.round(this.cropArea.height)} px`,
            cropX + cropW / 2,
            cropY - 8
        );
    }

    /**
     * Прикрепляет обработчики событий
     */
    attachEventListeners() {
        if (!this.cropCanvas) return;
        
        // Привязываем методы к контексту
        this.boundHandleMouseDown = (e) => this.handleMouseDown(e);
        this.boundHandleMouseMove = (e) => this.handleMouseMove(e);
        this.boundHandleMouseUp = () => this.handleMouseUp();
        
        this.cropCanvas.addEventListener("mousedown", this.boundHandleMouseDown);
        this.cropCanvas.addEventListener("mousemove", this.boundHandleMouseMove);
        this.cropCanvas.addEventListener("mouseup", this.boundHandleMouseUp);
        this.cropCanvas.addEventListener("mouseleave", this.boundHandleMouseUp);
        
        // Touch события для мобильных
        this.boundHandleTouchStart = (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.cropCanvas.getBoundingClientRect();
            this.handleMouseDown({
                clientX: touch.clientX,
                clientY: touch.clientY,
                offsetX: touch.clientX - rect.left,
                offsetY: touch.clientY - rect.top
            });
        };
        
        this.boundHandleTouchMove = (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.cropCanvas.getBoundingClientRect();
            this.handleMouseMove({
                clientX: touch.clientX,
                clientY: touch.clientY,
                offsetX: touch.clientX - rect.left,
                offsetY: touch.clientY - rect.top
            });
        };
        
        this.boundHandleTouchEnd = (e) => {
            e.preventDefault();
            this.handleMouseUp();
        };
        
        this.cropCanvas.addEventListener("touchstart", this.boundHandleTouchStart, { passive: false });
        this.cropCanvas.addEventListener("touchmove", this.boundHandleTouchMove, { passive: false });
        this.cropCanvas.addEventListener("touchend", this.boundHandleTouchEnd, { passive: false });
    }

    /**
     * Обрабатывает начало перетаскивания
     */
    handleMouseDown(e) {
        const rect = this.cropCanvas.getBoundingClientRect();
        const x = (e.offsetX || (e.clientX - rect.left)) / this.scale;
        const y = (e.offsetY || (e.clientY - rect.top)) / this.scale;
        
        const cropX = this.cropArea.x;
        const cropY = this.cropArea.y;
        const cropW = this.cropArea.width;
        const cropH = this.cropArea.height;
        
        // Проверяем, кликнули ли на угол (для изменения размера)
        const cornerSize = 20 / this.scale;
        const corners = [
            { x: cropX, y: cropY, type: "nw" }, // северо-запад
            { x: cropX + cropW, y: cropY, type: "ne" }, // северо-восток
            { x: cropX, y: cropY + cropH, type: "sw" }, // юго-запад
            { x: cropX + cropW, y: cropY + cropH, type: "se" } // юго-восток
        ];
        
        let corner = null;
        for (const c of corners) {
            if (Math.abs(x - c.x) < cornerSize && Math.abs(y - c.y) < cornerSize) {
                corner = c.type;
                break;
            }
        }
        
        // Проверяем, кликнули ли внутри области обрезки (для перемещения)
        const inside = x >= cropX && x <= cropX + cropW && y >= cropY && y <= cropY + cropH;
        
        this.isDragging = true;
        this.dragStart = { x, y, corner, inside };
        this.cropCanvas.style.cursor = corner ? this.getCursorForCorner(corner) : (inside ? "move" : "default");
    }

    /**
     * Обрабатывает перемещение мыши
     */
    handleMouseMove(e) {
        if (!this.isDragging) {
            // Обновляем курсор при наведении
            const rect = this.cropCanvas.getBoundingClientRect();
            const x = (e.offsetX || (e.clientX - rect.left)) / this.scale;
            const y = (e.offsetY || (e.clientY - rect.top)) / this.scale;
            
            const cropX = this.cropArea.x;
            const cropY = this.cropArea.y;
            const cropW = this.cropArea.width;
            const cropH = this.cropArea.height;
            
            const cornerSize = 20 / this.scale;
            const corners = [
                { x: cropX, y: cropY },
                { x: cropX + cropW, y: cropY },
                { x: cropX, y: cropY + cropH },
                { x: cropX + cropW, y: cropY + cropH }
            ];
            
            let onCorner = false;
            for (const c of corners) {
                if (Math.abs(x - c.x) < cornerSize && Math.abs(y - c.y) < cornerSize) {
                    onCorner = true;
                    break;
                }
            }
            
            const inside = x >= cropX && x <= cropX + cropW && y >= cropY && y <= cropY + cropH;
            this.cropCanvas.style.cursor = onCorner ? "nwse-resize" : (inside ? "move" : "default");
            return;
        }
        
        const rect = this.cropCanvas.getBoundingClientRect();
        const x = (e.offsetX || (e.clientX - rect.left)) / this.scale;
        const y = (e.offsetY || (e.clientY - rect.top)) / this.scale;
        
        const dx = x - this.dragStart.x;
        const dy = y - this.dragStart.y;
        
        if (this.dragStart.corner) {
            // Изменение размера
            this.resizeCropArea(this.dragStart.corner, dx, dy);
        } else if (this.dragStart.inside) {
            // Перемещение
            this.moveCropArea(dx, dy);
        }
        
        this.dragStart.x = x;
        this.dragStart.y = y;
        this.draw();
    }

    /**
     * Обрабатывает окончание перетаскивания
     */
    handleMouseUp() {
        this.isDragging = false;
        this.cropCanvas.style.cursor = "default";
    }

    /**
     * Изменяет размер области обрезки
     */
    resizeCropArea(corner, dx, dy) {
        const { x, y, width, height } = this.cropArea;
        const maxWidth = this.sourceImage.width;
        const maxHeight = this.sourceImage.height;
        
        switch (corner) {
            case "nw": // северо-запад
                this.cropArea.x = Math.max(0, Math.min(x + dx, x + width - 10));
                this.cropArea.y = Math.max(0, Math.min(y + dy, y + height - 10));
                this.cropArea.width = Math.min(maxWidth - this.cropArea.x, width - dx);
                this.cropArea.height = Math.min(maxHeight - this.cropArea.y, height - dy);
                break;
            case "ne": // северо-восток
                this.cropArea.y = Math.max(0, Math.min(y + dy, y + height - 10));
                this.cropArea.width = Math.max(10, Math.min(maxWidth - x, width + dx));
                this.cropArea.height = Math.min(maxHeight - this.cropArea.y, height - dy);
                break;
            case "sw": // юго-запад
                this.cropArea.x = Math.max(0, Math.min(x + dx, x + width - 10));
                this.cropArea.width = Math.min(maxWidth - this.cropArea.x, width - dx);
                this.cropArea.height = Math.max(10, Math.min(maxHeight - y, height + dy));
                break;
            case "se": // юго-восток
                this.cropArea.width = Math.max(10, Math.min(maxWidth - x, width + dx));
                this.cropArea.height = Math.max(10, Math.min(maxHeight - y, height + dy));
                break;
        }
    }

    /**
     * Перемещает область обрезки
     */
    moveCropArea(dx, dy) {
        const maxX = this.sourceImage.width - this.cropArea.width;
        const maxY = this.sourceImage.height - this.cropArea.height;
        
        this.cropArea.x = Math.max(0, Math.min(maxX, this.cropArea.x + dx));
        this.cropArea.y = Math.max(0, Math.min(maxY, this.cropArea.y + dy));
    }

    /**
     * Возвращает курсор для угла
     */
    getCursorForCorner(corner) {
        const cursors = {
            "nw": "nwse-resize",
            "ne": "nesw-resize",
            "sw": "nesw-resize",
            "se": "nwse-resize"
        };
        return cursors[corner] || "default";
    }

    /**
     * Обрезает изображение и возвращает его как File
     * @returns {Promise<File>}
     */
    async cropImage() {
        if (!this.sourceImage) {
            throw new Error("Изображение не загружено");
        }
        
        // Создаем временный canvas для обрезанного изображения
        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = this.cropArea.width;
        tempCanvas.height = this.cropArea.height;
        const tempCtx = tempCanvas.getContext("2d");
        
        // Рисуем обрезанную часть
        tempCtx.drawImage(
            this.sourceImage,
            this.cropArea.x, this.cropArea.y, this.cropArea.width, this.cropArea.height,
            0, 0, this.cropArea.width, this.cropArea.height
        );
        
        // Конвертируем в blob и затем в File
        return new Promise((resolve) => {
            tempCanvas.toBlob((blob) => {
                const file = new File([blob], "cropped-image.png", { type: "image/png" });
                resolve(file);
            }, "image/png");
        });
    }

    /**
     * Очищает ресурсы
     */
    cleanup() {
        if (this.cropCanvas) {
            if (this.boundHandleMouseDown) {
                this.cropCanvas.removeEventListener("mousedown", this.boundHandleMouseDown);
            }
            if (this.boundHandleMouseMove) {
                this.cropCanvas.removeEventListener("mousemove", this.boundHandleMouseMove);
            }
            if (this.boundHandleMouseUp) {
                this.cropCanvas.removeEventListener("mouseup", this.boundHandleMouseUp);
                this.cropCanvas.removeEventListener("mouseleave", this.boundHandleMouseUp);
            }
            if (this.boundHandleTouchStart) {
                this.cropCanvas.removeEventListener("touchstart", this.boundHandleTouchStart);
            }
            if (this.boundHandleTouchMove) {
                this.cropCanvas.removeEventListener("touchmove", this.boundHandleTouchMove);
            }
            if (this.boundHandleTouchEnd) {
                this.cropCanvas.removeEventListener("touchend", this.boundHandleTouchEnd);
            }
        }
        this.cropCanvas = null;
        this.cropCtx = null;
        this.sourceImage = null;
        this.boundHandleMouseDown = null;
        this.boundHandleMouseMove = null;
        this.boundHandleMouseUp = null;
        this.boundHandleTouchStart = null;
        this.boundHandleTouchMove = null;
        this.boundHandleTouchEnd = null;
    }
}

export default ImageCropper;

