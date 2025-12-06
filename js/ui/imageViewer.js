/**
 * Модуль для полноэкранного просмотра изображений с увеличением
 */

class ImageViewer {
    constructor() {
        this.modal = null;
        this.imageContainer = null;
        this.image = null;
        this.scale = 1;
        this.position = { x: 0, y: 0 };
        this.isDragging = false;
        this.dragStart = { x: 0, y: 0 };
        this.init();
    }

    /**
     * Инициализирует модальное окно
     */
    init() {
        this.modal = document.createElement("div");
        this.modal.id = "imageViewerModal";
        this.modal.style.cssText = `
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.95);
            z-index: 2000;
            cursor: move;
            overflow: hidden;
        `;

        const controls = document.createElement("div");
        controls.style.cssText = `
            position: absolute;
            top: 20px;
            right: 20px;
            z-index: 2001;
            display: flex;
            gap: 10px;
            align-items: center;
        `;

        const zoomOutBtn = this.createControlButton("−", () => this.zoomOut(), "Уменьшить");
        const zoomInBtn = this.createControlButton("+", () => this.zoomIn(), "Увеличить");
        const resetBtn = this.createControlButton("⌂", () => this.resetZoom(), "Сбросить масштаб");
        const closeBtn = this.createControlButton("×", () => this.close(), "Закрыть");

        controls.appendChild(zoomOutBtn);
        controls.appendChild(zoomInBtn);
        controls.appendChild(resetBtn);
        controls.appendChild(closeBtn);
        
        this.controls = controls;

        this.imageContainer = document.createElement("div");
        this.imageContainer.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            will-change: transform;
            transform-origin: center center;
            pointer-events: auto;
        `;
        
        this.isDragging = false;
        this.isTouching = false;
        this.animationFrameId = null;
        this.wasDragging = false;

        this.image = document.createElement("img");
        this.image.style.cssText = `
            max-width: none;
            max-height: none;
            image-rendering: pixelated;
            user-select: none;
            pointer-events: none;
            display: block;
        `;

        this.imageContainer.appendChild(this.image);
        this.modal.appendChild(controls);
        this.modal.appendChild(this.imageContainer);
        document.body.appendChild(this.modal);

        this.attachEventListeners();
    }

    /**
     * Создает кнопку управления
     * @param {string} text - текст кнопки
     * @param {Function} onClick - обработчик клика
     * @param {string} title - подсказка
     * @returns {HTMLButtonElement}
     */
    createControlButton(text, onClick, title = "") {
        const btn = document.createElement("button");
        btn.textContent = text;
        btn.style.cssText = `
            width: 40px;
            height: 40px;
            border: none;
            border-radius: 50%;
            background: rgba(30, 41, 59, 0.9);
            color: #e5e7eb;
            font-size: 24px;
            font-weight: bold;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: background 0.2s;
        `;
        btn.title = title;
        btn.onmouseenter = () => btn.style.background = "rgba(30, 41, 59, 1)";
        btn.onmouseleave = () => btn.style.background = "rgba(30, 41, 59, 0.9)";
        btn.onclick = (e) => {
            e.stopPropagation();
            onClick();
        };
        return btn;
    }

    /**
     * Прикрепляет обработчики событий
     */
    attachEventListeners() {
        // Переменные для отслеживания клика/перетаскивания
        let clickStartPos = { x: 0, y: 0 };
        let hasMoved = false;
        
        // Закрытие по клику на фон (но не после перетаскивания и не на изображении)
        this.modal.addEventListener("click", (e) => {
            // Если был перетаскивание или касание, не закрываем
            if (this.wasDragging || this.isDragging || this.isTouching) {
                return;
            }
            
            const clickedElement = e.target;
            const clickX = e.clientX;
            const clickY = e.clientY;
            
            // Проверяем, что клик был не на кнопках управления
            if (clickedElement.tagName === "BUTTON" || clickedElement.closest("button")) {
                return;
            }
            
            // Проверяем координаты клика относительно изображения
            const imageRect = this.imageContainer.getBoundingClientRect();
            const isClickOnImage = clickX >= imageRect.left && clickX <= imageRect.right && 
                                   clickY >= imageRect.top && clickY <= imageRect.bottom;
            
            if (isClickOnImage) {
                return;
            }
            
            // Проверяем координаты клика относительно controls
            if (this.controls) {
                const controlsRect = this.controls.getBoundingClientRect();
                const isClickOnControls = clickX >= controlsRect.left && clickX <= controlsRect.right &&
                                         clickY >= controlsRect.top && clickY <= controlsRect.bottom;
                if (isClickOnControls) {
                    return;
                }
            }
            
            // Закрываем - клик был на фоне (вне изображения и controls)
            this.close();
        });
        
        // Обработчик для touch событий - закрытие при тапе на фон
        this.modal.addEventListener("touchend", (e) => {
            // Обрабатываем только если это было одно касание и не перетаскивание
            if (e.touches.length === 0 && !this.isTouching && !this.wasDragging) {
                const touch = e.changedTouches[0];
                const clickX = touch.clientX;
                const clickY = touch.clientY;
                
                // Проверяем координаты касания относительно изображения
                const imageRect = this.imageContainer.getBoundingClientRect();
                const isTouchOnImage = clickX >= imageRect.left && clickX <= imageRect.right && 
                                      clickY >= imageRect.top && clickY <= imageRect.bottom;
                
                if (isTouchOnImage) {
                    return;
                }
                
                // Проверяем координаты касания относительно controls
                if (this.controls) {
                    const controlsRect = this.controls.getBoundingClientRect();
                    const isTouchOnControls = clickX >= controlsRect.left && clickX <= controlsRect.right &&
                                             clickY >= controlsRect.top && clickY <= controlsRect.bottom;
                    if (isTouchOnControls) {
                        return;
                    }
                }
                
                // Закрываем - касание было на фоне
                this.close();
            }
        });

        // Закрытие по Escape
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && this.modal.style.display !== "none") {
                this.close();
            }
        });

        // Зум колесиком мыши
        this.modal.addEventListener("wheel", (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? 0.9 : 1.1;
            this.zoomAt(e.clientX, e.clientY, delta);
        }, { passive: false });

        // Перетаскивание
        let dragStart = { x: 0, y: 0 };
        let dragLast = { x: 0, y: 0 };

        this.modal.addEventListener("mousedown", (e) => {
            // Разрешаем перетаскивание везде, кроме кнопок управления
            if (e.target.tagName === "BUTTON") {
                return;
            }
            
            // Запоминаем начальную позицию для отслеживания клика/перетаскивания
            clickStartPos.x = e.clientX;
            clickStartPos.y = e.clientY;
            hasMoved = false;
            
            this.isDragging = true;
            dragStart.x = e.clientX;
            dragStart.y = e.clientY;
            dragLast.x = this.position.x;
            dragLast.y = this.position.y;
            this.modal.style.cursor = "grabbing";
            this.imageContainer.style.transition = "none";
        });

        const handleMouseMove = (e) => {
            if (!this.isDragging) return;
            
            // Проверяем, было ли движение мыши
            const moveDistance = Math.hypot(
                e.clientX - clickStartPos.x,
                e.clientY - clickStartPos.y
            );
            
            if (moveDistance > 3) {
                hasMoved = true;
            }
            
            const deltaX = e.clientX - dragStart.x;
            const deltaY = e.clientY - dragStart.y;
            
            this.position.x = dragLast.x + deltaX;
            this.position.y = dragLast.y + deltaY;
            
            // Используем requestAnimationFrame для плавного обновления
            if (this.animationFrameId === null) {
                this.animationFrameId = requestAnimationFrame(() => {
                    this.updateTransform();
                    this.animationFrameId = null;
                });
            }
        };

        const handleMouseUp = () => {
            if (this.isDragging) {
                this.wasDragging = hasMoved;
                this.isDragging = false;
                this.modal.style.cursor = "move";
                if (this.animationFrameId) {
                    cancelAnimationFrame(this.animationFrameId);
                    this.animationFrameId = null;
                }
                // Сбрасываем флаги после задержки
                setTimeout(() => {
                    this.wasDragging = false;
                    hasMoved = false;
                }, 200);
            } else {
                hasMoved = false;
            }
        };

        document.addEventListener("mousemove", handleMouseMove, { passive: true });
        document.addEventListener("mouseup", handleMouseUp);
        document.addEventListener("mouseleave", handleMouseUp);

        // Touch события для тачскринов
        let touchStart = { x: 0, y: 0 };
        let touchLast = { x: 0, y: 0 };
        let initialDistance = 0;
        let initialScale = 1;
        let initialCenter = { x: 0, y: 0 };
        let initialPosition = { x: 0, y: 0 };

        this.modal.addEventListener("touchstart", (e) => {
            if (e.target.tagName === "BUTTON") {
                return;
            }

            if (e.touches.length === 1) {
                // Одно касание - перетаскивание
                this.isTouching = true;
                const touch = e.touches[0];
                touchStart.x = touch.clientX;
                touchStart.y = touch.clientY;
                touchLast.x = this.position.x;
                touchLast.y = this.position.y;
                this.imageContainer.style.transition = "none";
                e.preventDefault();
            } else if (e.touches.length === 2) {
                // Два касания - зум
                this.isTouching = true;
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                initialDistance = Math.hypot(
                    touch2.clientX - touch1.clientX,
                    touch2.clientY - touch1.clientY
                );
                initialScale = this.scale;
                initialPosition.x = this.position.x;
                initialPosition.y = this.position.y;
                initialCenter.x = (touch1.clientX + touch2.clientX) / 2;
                initialCenter.y = (touch1.clientY + touch2.clientY) / 2;
                e.preventDefault();
            }
        }, { passive: false });

        this.modal.addEventListener("touchmove", (e) => {
            if (!this.isTouching) return;

            if (e.touches.length === 1) {
                // Перетаскивание
                const touch = e.touches[0];
                const deltaX = touch.clientX - touchStart.x;
                const deltaY = touch.clientY - touchStart.y;
                
                this.position.x = touchLast.x + deltaX;
                this.position.y = touchLast.y + deltaY;
                
                if (this.animationFrameId === null) {
                    this.animationFrameId = requestAnimationFrame(() => {
                        this.updateTransform();
                        this.animationFrameId = null;
                    });
                }
                e.preventDefault();
            } else if (e.touches.length === 2) {
                // Зум двумя пальцами
                const touch1 = e.touches[0];
                const touch2 = e.touches[1];
                const currentDistance = Math.hypot(
                    touch2.clientX - touch1.clientX,
                    touch2.clientY - touch1.clientY
                );
                
                const scaleFactor = currentDistance / initialDistance;
                const imgWidth = this.image?.naturalWidth || 0;
                const imgHeight = this.image?.naturalHeight || 0;
                const isSmallImage = imgWidth < 500 || imgHeight < 500;
                const maxScale = isSmallImage ? 10 : 5;
                
                const newScale = Math.max(0.5, Math.min(maxScale, initialScale * scaleFactor));
                
                // Вычисляем центр между двумя пальцами
                const centerX = (touch1.clientX + touch2.clientX) / 2;
                const centerY = (touch1.clientY + touch2.clientY) / 2;
                
                // Используем ту же логику, что и в zoomAt для сохранения позиции точки под пальцами
                const rect = this.imageContainer.getBoundingClientRect();
                const containerCenterX = rect.left + rect.width / 2;
                const containerCenterY = rect.top + rect.height / 2;
                
                const offsetX = (centerX - containerCenterX) * (newScale / initialScale - 1);
                const offsetY = (centerY - containerCenterY) * (newScale / initialScale - 1);
                
                this.scale = newScale;
                this.position.x = initialPosition.x + offsetX;
                this.position.y = initialPosition.y + offsetY;
                
                if (this.animationFrameId === null) {
                    this.animationFrameId = requestAnimationFrame(() => {
                        this.updateTransform();
                        this.animationFrameId = null;
                    });
                }
                
                e.preventDefault();
            }
        }, { passive: false });

        this.modal.addEventListener("touchend", (e) => {
            const hadTouching = this.isTouching;
            
            if (this.isTouching) {
                this.wasDragging = true;
                this.isTouching = false;
                if (this.animationFrameId) {
                    cancelAnimationFrame(this.animationFrameId);
                    this.animationFrameId = null;
                }
            }
            
            // Если осталось одно касание, обновляем начальную позицию
            if (e.touches.length === 1) {
                const touch = e.touches[0];
                touchStart.x = touch.clientX;
                touchStart.y = touch.clientY;
                touchLast.x = this.position.x;
                touchLast.y = this.position.y;
            }
            
            // Обрабатываем закрытие при тапе на фон (только если не было перетаскивания)
            if (e.touches.length === 0 && hadTouching && !this.wasDragging) {
                const touch = e.changedTouches[0];
                const clickX = touch.clientX;
                const clickY = touch.clientY;
                
                // Проверяем координаты касания относительно изображения
                const imageRect = this.imageContainer.getBoundingClientRect();
                const isTouchOnImage = clickX >= imageRect.left && clickX <= imageRect.right && 
                                      clickY >= imageRect.top && clickY <= imageRect.bottom;
                
                if (!isTouchOnImage) {
                    // Проверяем координаты касания относительно controls
                    if (this.controls) {
                        const controlsRect = this.controls.getBoundingClientRect();
                        const isTouchOnControls = clickX >= controlsRect.left && clickX <= controlsRect.right &&
                                                 clickY >= controlsRect.top && clickY <= controlsRect.bottom;
                        if (!isTouchOnControls) {
                            // Закрываем - касание было на фоне
                            this.close();
                            return;
                        }
                    } else {
                        // Закрываем - касание было на фоне
                        this.close();
                        return;
                    }
                }
            }
            
            // Сбрасываем флаг после задержки
            setTimeout(() => {
                this.wasDragging = false;
            }, 200);
        }, { passive: false });
    }

    /**
     * Открывает изображение для просмотра
     * @param {HTMLCanvasElement} canvas - canvas элемент для отображения
     */
    open(canvas) {
        if (!canvas || !canvas.width || !canvas.height) {
            return;
        }

        this.image.src = canvas.toDataURL("image/png");
        this.modal.style.display = "block";
        document.body.style.overflow = "hidden";
        
        // Сбрасываем состояние
        this.scale = 1;
        this.position.x = 0;
        this.position.y = 0;
        this.isTouching = false;
        this.wasDragging = false;
        this.isDragging = false;
        
        // Сохраняем размеры контейнера для вычислений
        this.image.onload = () => {
            setTimeout(() => this.fitToScreen(), 10);
        };
        
        // Если изображение уже загружено, сразу подгоняем
        if (this.image.complete) {
            setTimeout(() => this.fitToScreen(), 10);
        }
    }

    /**
     * Подгоняет изображение под размер экрана
     */
    fitToScreen() {
        if (!this.image || !this.image.complete) return;
        
        const maxWidth = window.innerWidth * 0.9;
        const maxHeight = window.innerHeight * 0.9;
        
        const imgWidth = this.image.naturalWidth || this.image.width;
        const imgHeight = this.image.naturalHeight || this.image.height;
        
        if (imgWidth === 0 || imgHeight === 0) return;
        
        // Минимальный размер отображения для маленьких пиксельных изображений (больше для лучшей читаемости)
        const minDisplaySize = Math.min(800, Math.min(maxWidth, maxHeight));
        
        // Вычисляем масштаб для подгонки под экран
        let scaleX = maxWidth / imgWidth;
        let scaleY = maxHeight / imgHeight;
        let scaleToFit = Math.min(scaleX, scaleY);
        
        // Для маленьких изображений (например, пиксельные) всегда увеличиваем до минимального размера
        if (imgWidth < minDisplaySize || imgHeight < minDisplaySize) {
            const scaleMinX = minDisplaySize / imgWidth;
            const scaleMinY = minDisplaySize / imgHeight;
            const scaleToMin = Math.min(scaleMinX, scaleMinY);
            
            // Для маленьких изображений используем масштаб до минимального размера, но ограничиваем максимумом
            const finalScale = Math.min(scaleToMin, scaleToFit * 2); // Разрешаем увеличивать до 2x от размера экрана
            this.scale = Math.max(finalScale, 1); // Всегда увеличиваем маленькие изображения
        } else {
            // Для больших изображений подгоняем под экран, но не увеличиваем
            this.scale = Math.min(scaleToFit, 1);
        }
        
        this.position.x = 0;
        this.position.y = 0;
        this.updateTransform(true);
    }

    /**
     * Закрывает просмотр
     */
    close() {
        this.modal.style.display = "none";
        document.body.style.overflow = "";
    }

    /**
     * Увеличивает изображение
     */
    zoomIn() {
        this.zoomAt(
            window.innerWidth / 2,
            window.innerHeight / 2,
            1.5
        );
    }

    /**
     * Уменьшает изображение
     */
    zoomOut() {
        this.zoomAt(
            window.innerWidth / 2,
            window.innerHeight / 2,
            0.67
        );
    }

    /**
     * Увеличивает/уменьшает изображение относительно точки
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} factor - коэффициент изменения масштаба
     */
    zoomAt(x, y, factor) {
        // Для маленьких изображений разрешаем большее увеличение
        const imgWidth = this.image?.naturalWidth || 0;
        const imgHeight = this.image?.naturalHeight || 0;
        const isSmallImage = imgWidth < 500 || imgHeight < 500;
        const maxScale = isSmallImage ? 10 : 5; // Для маленьких изображений до 10x
        
        const newScale = Math.max(0.5, Math.min(maxScale, this.scale * factor));
        
        if (newScale === this.scale) return;

        // Вычисляем смещение для сохранения позиции точки под курсором
        const rect = this.imageContainer.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const offsetX = (x - centerX) * (newScale / this.scale - 1);
        const offsetY = (y - centerY) * (newScale / this.scale - 1);

        this.scale = newScale;
        this.position.x += offsetX;
        this.position.y += offsetY;
        
        this.updateTransform(true);
    }

    /**
     * Сбрасывает зум и позицию (подгоняет под экран)
     */
    resetZoom() {
        if (this.image && this.image.complete) {
            this.fitToScreen();
        } else {
            this.scale = 1;
            this.position.x = 0;
            this.position.y = 0;
            this.updateTransform();
        }
    }

    /**
     * Обновляет transform для масштабирования и перемещения
     */
    updateTransform(smooth = false) {
        // Отключаем transition при перетаскивании для мгновенного отклика
        if (this.isDragging) {
            this.imageContainer.style.transition = "none";
        } else if (smooth) {
            this.imageContainer.style.transition = "transform 0.2s ease-out";
        } else {
            this.imageContainer.style.transition = "none";
        }
        
        const x = this.position.x;
        const y = this.position.y;
        
        // Используем простой transform без calc() для лучшей производительности
        // Разделяем на два translate для более простых вычислений
        this.imageContainer.style.transform = 
            `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${this.scale})`;
    }
}

export default ImageViewer;


