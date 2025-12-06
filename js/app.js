/**
 * Главный модуль приложения
 * Инициализирует все компоненты и связывает их вместе
 */

import ImageProcessor from './core/imageProcessor.js';
import BeadGenerator from './core/beadGenerator.js';
import StatusManager from './ui/statusManager.js';
import LegendManager from './ui/legendManager.js';
import ImageViewer from './ui/imageViewer.js';
import { drawColorCanvas } from './canvas/colorCanvas.js';
import { drawSymbolCanvas } from './canvas/symbolCanvas.js';
import { generateListImage } from './canvas/listImage.js';
import { generatePrintSymbols, generatePrintColor, generatePrintList } from './canvas/printCanvas.js';
import { downloadCanvas } from './utils/helpers.js';
import { SYMBOLS } from './config/constants.js';

class App {
    constructor() {
        this.initElements();
        this.initManagers();
        this.initState();
        this.attachEventListeners();
        this.setInitialStatus();
    }

    /**
     * Инициализирует ссылки на DOM элементы
     */
    initElements() {
        this.elements = {
            imageInput: document.getElementById("imageInput"),
            beadWidthInput: document.getElementById("beadWidth"),
            beadHeightPreview: document.getElementById("beadHeightPreview"),
            beadHeightValue: document.getElementById("beadHeightValue"),
            colorCountInput: document.getElementById("colorCount"),
            autoColorCountCheckbox: document.getElementById("autoColorCount"),
            showGridCheckbox: document.getElementById("showGrid"),
            convertBtn: document.getElementById("convertBtn"),
            downloadColorBtn: document.getElementById("downloadColorBtn"),
            downloadSymbolBtn: document.getElementById("downloadSymbolBtn"),
            downloadListBtn: document.getElementById("downloadListBtn"),
            printColorBtn: document.getElementById("printColorBtn"),
            printSymbolBtn: document.getElementById("printSymbolBtn"),
            printListBtn: document.getElementById("printListBtn"),
            printModal: document.getElementById("printModal"),
            printPagesX: document.getElementById("printPagesX"),
            printPagesY: document.getElementById("printPagesY"),
            printRowsPerPage: document.getElementById("printRowsPerPage"),
            printRowsGroup: document.getElementById("printRowsGroup"),
            autoPagesX: document.getElementById("autoPagesX"),
            autoPagesY: document.getElementById("autoPagesY"),
            autoRows: document.getElementById("autoRows"),
            printPreviewContainer: document.getElementById("printPreviewContainer"),
            printPreview: document.getElementById("printPreview"),
            printCancelBtn: document.getElementById("printCancelBtn"),
            printConfirmBtn: document.getElementById("printConfirmBtn"),
            statusEl: document.getElementById("status"),
            colorCanvas: document.getElementById("colorCanvas"),
            symbolCanvas: document.getElementById("symbolCanvas"),
            sourceCanvas: document.getElementById("sourceCanvas"),
            legendBody: document.getElementById("legendBody")
        };
    }

    /**
     * Инициализирует менеджеры компонентов
     */
    initManagers() {
        this.imageProcessor = new ImageProcessor(this.elements.sourceCanvas);
        this.beadGenerator = new BeadGenerator(this.imageProcessor);
        this.statusManager = new StatusManager(this.elements.statusEl);
        this.legendManager = new LegendManager(
            this.elements.legendBody,
            this.elements.downloadListBtn
        );
        this.imageViewer = new ImageViewer();
    }

    /**
     * Инициализирует состояние приложения
     */
    initState() {
        this.state = {
            beadWidth: 0,
            beadHeight: 0,
            palette: [],
            assignments: [],
            printType: null // 'color', 'symbol', 'list'
        };
    }

    /**
     * Прикрепляет обработчики событий
     */
    attachEventListeners() {
        this.elements.imageInput.addEventListener("change", (e) => this.handleImageLoad(e));
        this.elements.beadWidthInput.addEventListener("input", () => this.updateHeightPreview());
        this.elements.beadWidthInput.addEventListener("change", () => this.updateHeightPreview());
        this.elements.autoColorCountCheckbox.addEventListener("change", () => this.handleAutoColorCountToggle());
        this.elements.convertBtn.addEventListener("click", () => this.handleConvert());
        this.elements.showGridCheckbox.addEventListener("change", () => this.handleGridToggle());
        this.elements.downloadColorBtn.addEventListener("click", () => this.handleDownloadColor());
        this.elements.downloadSymbolBtn.addEventListener("click", () => this.handleDownloadSymbol());
        this.elements.downloadListBtn.addEventListener("click", () => this.handleDownloadList());
        this.elements.printColorBtn.addEventListener("click", () => this.handlePrint('color'));
        this.elements.printSymbolBtn.addEventListener("click", () => this.handlePrint('symbol'));
        this.elements.printListBtn.addEventListener("click", () => this.handlePrint('list'));
        this.elements.printCancelBtn.addEventListener("click", () => this.closePrintModal());
        this.elements.printConfirmBtn.addEventListener("click", () => this.confirmPrint());
        this.elements.printModal.addEventListener("click", (e) => {
            if (e.target === this.elements.printModal) {
                this.closePrintModal();
            }
        });
        
        // Обработчики для обновления превью и валидации
        this.elements.printPagesX.addEventListener("input", () => {
            this.validatePrintPages();
            this.updatePrintPreview();
        });
        this.elements.printPagesY.addEventListener("input", () => {
            this.validatePrintPages();
            this.updatePrintPreview();
        });
        this.elements.printRowsPerPage.addEventListener("input", () => this.updatePrintPreview());

        // Обработчики кликов на canvas для полноэкранного просмотра
        this.elements.colorCanvas.addEventListener("click", () => {
            if (this.elements.colorCanvas.width > 0 && this.elements.colorCanvas.height > 0) {
                this.imageViewer.open(this.elements.colorCanvas);
            }
        });

        this.elements.symbolCanvas.addEventListener("click", () => {
            if (this.elements.symbolCanvas.width > 0 && this.elements.symbolCanvas.height > 0) {
                this.imageViewer.open(this.elements.symbolCanvas);
            }
        });
    }

    /**
     * Устанавливает начальный статус
     */
    setInitialStatus() {
        this.statusManager.set("Изображение ещё не загружено.", "");
        
        // Блокируем поле ввода количества цветов, если автоопределение включено
        if (this.elements.autoColorCountCheckbox.checked) {
            this.elements.colorCountInput.disabled = true;
        }
    }

    /**
     * Обрабатывает загрузку изображения
     * @param {Event} event - событие изменения файла
     */
    async handleImageLoad(event) {
        const file = event.target.files?.[0];
        
        if (!file) {
            this.imageProcessor.loadedImage = null;
            this.statusManager.error("Изображение не выбрано.");
            return;
        }

        try {
            const img = await this.imageProcessor.loadImage(file);
            this.statusManager.ok(`Изображение загружено: ${img.width}×${img.height} px.`);
            this.updateHeightPreview();
            
            // Если включено автоопределение, обновляем количество цветов
            if (this.elements.autoColorCountCheckbox.checked) {
                const estimatedColors = this.imageProcessor.estimateUniqueColors(60);
                this.elements.colorCountInput.value = String(estimatedColors);
            }
        } catch (error) {
            this.imageProcessor.loadedImage = null;
            this.statusManager.error(error.message);
            this.elements.beadHeightPreview.style.display = 'none';
        }
    }

    /**
     * Обновляет предпросмотр высоты схемы
     */
    updateHeightPreview() {
        const image = this.imageProcessor.getImage();
        if (!image) {
            this.elements.beadHeightPreview.style.display = 'none';
            return;
        }

        const beadWidth = parseInt(this.elements.beadWidthInput.value, 10);
        if (!Number.isFinite(beadWidth) || beadWidth <= 0) {
            this.elements.beadHeightPreview.style.display = 'none';
            return;
        }

        const beadHeight = this.beadGenerator.calculateBeadHeight(image, beadWidth);
        this.elements.beadHeightValue.textContent = String(beadHeight);
        this.elements.beadHeightPreview.style.display = 'inline';
    }

    /**
     * Обрабатывает переключение автоопределения количества цветов
     */
    handleAutoColorCountToggle() {
        const isAuto = this.elements.autoColorCountCheckbox.checked;
        this.elements.colorCountInput.disabled = isAuto;
        
        if (isAuto && this.imageProcessor.getImage()) {
            // Автоматически определяем количество цветов
            const estimatedColors = this.imageProcessor.estimateUniqueColors(60);
            this.elements.colorCountInput.value = String(estimatedColors);
        }
    }

    /**
     * Обрабатывает генерацию схемы
     */
    handleConvert() {
        try {
            const beadWidth = parseInt(this.elements.beadWidthInput.value, 10);
            let colorCount = parseInt(this.elements.colorCountInput.value, 10);
            
            // Если включено автоопределение, определяем количество цветов
            if (this.elements.autoColorCountCheckbox.checked) {
                colorCount = this.imageProcessor.estimateUniqueColors(60);
                this.elements.colorCountInput.value = String(colorCount);
            }
            
            const cellSize = 28; // Максимальное качество по умолчанию

            // Генерируем схему
            const result = this.beadGenerator.generate(beadWidth, colorCount);

            // Сохраняем состояние
            this.state.beadWidth = result.beadWidth;
            this.state.beadHeight = result.beadHeight;
            this.state.palette = result.palette;
            this.state.assignments = result.assignments;

            // Обновляем поля ввода, если значения изменились
            this.elements.beadWidthInput.value = String(result.beadWidth);
            this.elements.colorCountInput.value = String(result.palette.length);

            // Проверяем ограничение по количеству символов
            if (result.palette.length > SYMBOLS.length) {
                this.statusManager.error(
                    `Максимум цветов ограничен ${SYMBOLS.length} (число символов в наборе).`
                );
                return;
            }

            // Отрисовываем результаты
            const showGrid = this.elements.showGridCheckbox.checked;
            drawColorCanvas(
                this.elements.colorCanvas,
                result.beadWidth,
                result.beadHeight,
                result.palette,
                result.assignments,
                showGrid,
                cellSize // Передаем cellSize для согласованности размеров
            );

            drawSymbolCanvas(
                this.elements.symbolCanvas,
                result.beadWidth,
                result.beadHeight,
                result.palette,
                result.assignments,
                cellSize
            );

            this.legendManager.update(result.palette, result.assignments);

            // Показываем кнопки печати
            this.elements.printColorBtn.style.display = "inline-flex";
            this.elements.printSymbolBtn.style.display = "inline-flex";
            this.elements.printListBtn.style.display = "inline-flex";

            this.statusManager.ok(
                `Готово: ${result.beadWidth}×${result.beadHeight} бусин, ${result.palette.length} цветов.`
            );
        } catch (error) {
            console.error(error);
            this.statusManager.error(`Произошла ошибка при генерации схемы: ${error.message}`);
        }
    }

    /**
     * Обрабатывает переключение сетки
     */
    handleGridToggle() {
        if (this.state.beadWidth > 0 && this.state.beadHeight > 0 && 
            this.state.palette.length > 0 && this.state.assignments.length > 0) {
            const showGrid = this.elements.showGridCheckbox.checked;
            const cellSize = 28; // Максимальное качество по умолчанию
            drawColorCanvas(
                this.elements.colorCanvas,
                this.state.beadWidth,
                this.state.beadHeight,
                this.state.palette,
                this.state.assignments,
                showGrid,
                cellSize // Передаем cellSize для согласованности размеров
            );
        }
    }

    /**
     * Обрабатывает выгрузку цветного изображения
     */
    handleDownloadColor() {
        downloadCanvas(this.elements.colorCanvas, "beads_color.png");
    }

    /**
     * Обрабатывает выгрузку схемы с символами
     */
    handleDownloadSymbol() {
        downloadCanvas(this.elements.symbolCanvas, "beads_symbols.png");
    }

    /**
     * Обрабатывает выгрузку списка бусин
     */
    handleDownloadList() {
        if (this.state.palette.length === 0 || this.state.assignments.length === 0) {
            this.statusManager.error("Сначала сгенерируйте схему.");
            return;
        }

        const listCanvas = generateListImage(
            this.state.palette,
            this.state.assignments,
            this.state.beadWidth,
            this.state.beadHeight
        );
        
        downloadCanvas(listCanvas, "beads_list.png");
        this.statusManager.ok("Список бусин выгружен.");
    }

    /**
     * Открывает модальное окно для настройки печати
     * @param {string} type - тип печати: 'color', 'symbol', 'list'
     */
    handlePrint(type) {
        if (this.state.palette.length === 0 || this.state.assignments.length === 0) {
            this.statusManager.error("Сначала сгенерируйте схему.");
            return;
        }

        this.state.printType = type;

        // Вычисляем оптимальные значения
        let optimal;
        if (type === 'list') {
            this.elements.printRowsGroup.style.display = 'block';
            this.elements.printPagesX.parentElement.style.display = 'none';
            this.elements.printPagesY.parentElement.style.display = 'none';
            
            const cellSize = 28; // Максимальное качество по умолчанию
            const tempResult = generatePrintList(
                this.state.palette,
                this.state.assignments,
                this.state.beadWidth,
                this.state.beadHeight,
                0
            );
            this.elements.autoRows.textContent = String(tempResult.rowsPerPage);
        } else {
            this.elements.printRowsGroup.style.display = 'none';
            this.elements.printPagesX.parentElement.style.display = 'block';
            this.elements.printPagesY.parentElement.style.display = 'block';

            const cellSize = type === 'symbol' ? 28 : 1; // Максимальное качество по умолчанию для символов
            const showGrid = type === 'color' ? this.elements.showGridCheckbox.checked : false;
            
            if (type === 'symbol') {
                optimal = generatePrintSymbols(
                    this.state.beadWidth,
                    this.state.beadHeight,
                    this.state.palette,
                    this.state.assignments,
                    cellSize,
                    0,
                    0
                ).optimal;
            } else {
                optimal = generatePrintColor(
                    this.state.beadWidth,
                    this.state.beadHeight,
                    this.state.palette,
                    this.state.assignments,
                    showGrid,
                    0,
                    0
                ).optimal;
            }
            
            this.elements.autoPagesX.textContent = String(optimal.pagesX);
            this.elements.autoPagesY.textContent = String(optimal.pagesY);
        }

        // Показываем превью (асинхронно для избежания зависания)
        this.elements.printPreviewContainer.style.display = 'block';
        this.elements.printPreview.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; padding: 40px; color: #38bdf8;"><div style="text-align: center;"><div style="font-size: 18px; margin-bottom: 8px;">⏳</div><div>Генерация превью...</div></div></div>';
        
        // Открываем модальное окно сразу
        this.elements.printModal.style.display = "flex";
        
        // Генерируем превью асинхронно
        setTimeout(() => {
            this.updatePrintPreview();
        }, 50);
    }

    /**
     * Закрывает модальное окно печати
     */
    closePrintModal() {
        this.elements.printModal.style.display = "none";
        this.elements.printPreviewContainer.style.display = "none";
        this.state.printType = null;
    }

    /**
     * Валидирует количество листов для печати
     */
    validatePrintPages() {
        const MAX_PAGES = 5;
        const MAX_TOTAL_PAGES = 25; // Максимум 5x5 = 25 страниц
        
        let pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
        let pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
        
        // Ограничиваем максимальное значение для каждого измерения
        if (pagesX > MAX_PAGES) {
            this.elements.printPagesX.value = MAX_PAGES;
            pagesX = MAX_PAGES;
        }
        if (pagesY > MAX_PAGES) {
            this.elements.printPagesY.value = MAX_PAGES;
            pagesY = MAX_PAGES;
        }
        
        // Проверяем общее количество страниц
        if (pagesX > 0 && pagesY > 0) {
            const totalPages = pagesX * pagesY;
            if (totalPages > MAX_TOTAL_PAGES) {
                // Автоматически корректируем, если превышено
                if (pagesX >= pagesY) {
                    this.elements.printPagesY.value = Math.floor(MAX_TOTAL_PAGES / pagesX);
                } else {
                    this.elements.printPagesX.value = Math.floor(MAX_TOTAL_PAGES / pagesY);
                }
                this.statusManager.warning(`Количество страниц ограничено максимумом ${MAX_TOTAL_PAGES} страниц.`);
            }
        }
    }

    /**
     * Создает миниатюру страницы из реальной страницы печати
     * @param {HTMLCanvasElement} printPageCanvas - canvas реальной страницы печати
     * @param {number} thumbnailWidth - ширина миниатюры
     * @param {number} thumbnailHeight - высота миниатюры
     * @returns {string} data URL миниатюры
     */
    createPageThumbnailFromPrintPage(printPageCanvas, thumbnailWidth, thumbnailHeight) {
        if (!printPageCanvas || printPageCanvas.width === 0 || printPageCanvas.height === 0) {
            return null;
        }
        
        // Создаем миниатюру
        const thumbnailCanvas = document.createElement("canvas");
        thumbnailCanvas.width = thumbnailWidth;
        thumbnailCanvas.height = thumbnailHeight;
        const thumbnailCtx = thumbnailCanvas.getContext("2d");
        
        // Рисуем белый фон
        thumbnailCtx.fillStyle = "#ffffff";
        thumbnailCtx.fillRect(0, 0, thumbnailWidth, thumbnailHeight);
        
        // Масштабируем реальную страницу печати до размера миниатюры
        thumbnailCtx.drawImage(
            printPageCanvas,
            0, 0, printPageCanvas.width, printPageCanvas.height,
            0, 0, thumbnailWidth, thumbnailHeight
        );
        
        return thumbnailCanvas.toDataURL("image/png");
    }

    /**
     * Обновляет превью разбиения на листы
     */
    updatePrintPreview() {
        const type = this.state.printType;
        if (!type || this.state.palette.length === 0) {
            return;
        }

        try {
            let pagesX = 0;
            let pagesY = 0;
            let totalPages = 0;
            let previewHTML = '';

            if (type === 'list') {
                const rowsPerPage = parseInt(this.elements.printRowsPerPage.value, 10) || 0;
                const tempResult = generatePrintList(
                    this.state.palette,
                    this.state.assignments,
                    this.state.beadWidth,
                    this.state.beadHeight,
                    rowsPerPage
                );
                totalPages = tempResult.totalPages;
                const rows = tempResult.rowsPerPage;
                const totalRows = this.state.palette.length;

                previewHTML = `<div style="display: flex; flex-direction: column; gap: 12px; width: 100%;">
                    <div style="color: #cbd5f5; font-size: 14px; margin-bottom: 4px;">
                        Всего страниц: <strong style="color: #38bdf8;">${totalPages}</strong> | Строк на странице: <strong style="color: #38bdf8;">${rows}</strong>
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;">`;

                for (let page = 0; page < totalPages; page++) {
                    const startRow = page * rows;
                    const endRow = Math.min(startRow + rows, totalRows);
                    const rowsOnPage = endRow - startRow;
                    
                    previewHTML += `<div style="
                        background: linear-gradient(135deg, #1e293b, #334155);
                        border: 2px solid #475569;
                        border-radius: 8px;
                        padding: 12px 16px;
                        min-width: 120px;
                        text-align: center;
                        color: #e5e7eb;
                    ">
                        <div style="font-weight: 600; font-size: 18px; color: #38bdf8; margin-bottom: 4px;">Стр. ${page + 1}</div>
                        <div style="font-size: 12px; color: #94a3b8;">Строк: ${rowsOnPage}</div>
                    </div>`;
                }

                previewHTML += `</div></div>`;
            } else {
                pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;

                // Валидируем и ограничиваем количество страниц
                this.validatePrintPages();
                pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;

                const cellSize = type === 'symbol' ? 28 : 1; // Максимальное качество по умолчанию для символов
                const showGrid = type === 'color' ? this.elements.showGridCheckbox.checked : false;

                if (pagesX === 0 || pagesY === 0) {
                    if (type === 'symbol') {
                        const optimal = generatePrintSymbols(
                            this.state.beadWidth,
                            this.state.beadHeight,
                            this.state.palette,
                            this.state.assignments,
                            cellSize,
                            0,
                            0
                        ).optimal;
                        pagesX = optimal.pagesX;
                        pagesY = optimal.pagesY;
                    } else {
                        const optimal = generatePrintColor(
                            this.state.beadWidth,
                            this.state.beadHeight,
                            this.state.palette,
                            this.state.assignments,
                            showGrid,
                            0,
                            0
                        ).optimal;
                        pagesX = optimal.pagesX;
                        pagesY = optimal.pagesY;
                    }
                }

                totalPages = pagesX * pagesY;

                // Генерируем реальные страницы печати для превью асинхронно
                // Для больших изображений генерируем постепенно
                const generatePagesAsync = async () => {
                    let printPages = [];
                    
                    // Показываем прогресс
                    const totalBeads = this.state.beadWidth * this.state.beadHeight;
                    const isLarge = totalBeads > 10000;
                    
                    if (isLarge) {
                        this.elements.printPreview.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; padding: 40px; color: #38bdf8;"><div style="text-align: center;"><div style="font-size: 18px; margin-bottom: 8px;">⏳</div><div>Генерация превью для большого изображения...</div><div style="font-size: 12px; color: #94a3b8; margin-top: 8px;">Это может занять несколько секунд</div></div></div>';
                    }
                    
                    // Генерируем страницы
                    if (type === 'symbol') {
                        const result = generatePrintSymbols(
                            this.state.beadWidth,
                            this.state.beadHeight,
                            this.state.palette,
                            this.state.assignments,
                            cellSize,
                            pagesX,
                            pagesY
                        );
                        printPages = result.pages;
                    } else {
                        const result = generatePrintColor(
                            this.state.beadWidth,
                            this.state.beadHeight,
                            this.state.palette,
                            this.state.assignments,
                            showGrid,
                            pagesX,
                            pagesY
                        );
                        printPages = result.pages;
                    }
                    
                    return printPages;
                };
                
                // Генерируем страницы и обновляем превью
                generatePagesAsync().then(printPages => {
                    this.renderPrintPreview(printPages, pagesX, pagesY, totalPages);
                }).catch(error => {
                    console.error('Ошибка при генерации превью:', error);
                    this.elements.printPreview.innerHTML = '<div style="color: #ef4444; padding: 20px; text-align: center;">Ошибка при генерации превью. Попробуйте уменьшить количество страниц.</div>';
                });
                
                // Временно показываем заглушку
                previewHTML = `<div style="display: flex; flex-direction: column; gap: 12px; width: 100%;">
                    <div style="color: #cbd5f5; font-size: 14px; margin-bottom: 4px;">
                        Всего страниц: <strong style="color: #38bdf8;">${totalPages}</strong> (${pagesX} × ${pagesY})
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(${Math.min(pagesX, 6)}, 1fr); gap: 8px; max-width: 100%; overflow-y: auto; padding-right: 8px;">
                        <div style="grid-column: 1 / -1; text-align: center; padding: 20px; color: #94a3b8;">
                            Генерация превью...
                        </div>
                    </div>
                </div>`;
                
                this.elements.printPreview.innerHTML = previewHTML;
                return;
            }

            this.elements.printPreview.innerHTML = previewHTML;
        } catch (error) {
            console.error('Ошибка при генерации превью:', error);
            this.elements.printPreview.innerHTML = '<div style="color: #ef4444;">Ошибка при генерации превью</div>';
        }
    }

    /**
     * Рендерит превью страниц печати
     * @param {Array<HTMLCanvasElement>} printPages - массив canvas страниц
     * @param {number} pagesX - количество страниц по горизонтали
     * @param {number} pagesY - количество страниц по вертикали
     * @param {number} totalPages - общее количество страниц
     */
    renderPrintPreview(printPages, pagesX, pagesY, totalPages) {
        let previewHTML = `<div style="display: flex; flex-direction: column; gap: 12px; width: 100%;">
            <div style="color: #cbd5f5; font-size: 14px; margin-bottom: 4px;">
                Всего страниц: <strong style="color: #38bdf8;">${totalPages}</strong> (${pagesX} × ${pagesY})
            </div>
            <div style="display: grid; grid-template-columns: repeat(${Math.min(pagesX, 6)}, 1fr); gap: 8px; max-width: 100%; overflow-y: auto; padding-right: 8px;">`;

        let pageNum = 1;
        for (let y = 0; y < pagesY; y++) {
            for (let x = 0; x < pagesX; x++) {
                // Размер миниатюры зависит от количества страниц
                const baseSize = totalPages > 20 ? 80 : 120;
                const thumbnailWidth = baseSize;
                const thumbnailHeight = Math.round(baseSize * 0.707); // A4 соотношение
                
                // Получаем индекс страницы (страницы генерируются в том же порядке)
                const pageIndex = y * pagesX + x;
                const printPageCanvas = printPages[pageIndex];
                
                // Создаем миниатюру из реальной страницы печати
                const thumbnailData = printPageCanvas ? 
                    this.createPageThumbnailFromPrintPage(printPageCanvas, thumbnailWidth, thumbnailHeight) : 
                    null;
                
                previewHTML += `<div style="
                    aspect-ratio: 0.707;
                    background: linear-gradient(135deg, #1e293b, #334155);
                    border: 2px solid #475569;
                    border-radius: 8px;
                    position: relative;
                    overflow: hidden;
                    min-width: 0;
                ">
                    ${thumbnailData ? `<img src="${thumbnailData}" style="width: 100%; height: 100%; object-fit: fill; display: block;" alt="Страница ${pageNum}">` : '<div style="display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; color: #38bdf8; font-weight: 600;">Загрузка...</div>'}
                    <div style="
                        position: absolute;
                        top: 4px;
                        left: 4px;
                        background: rgba(15, 23, 42, 0.8);
                        color: #38bdf8;
                        font-weight: 600;
                        font-size: ${totalPages > 20 ? '10px' : '12px'};
                        padding: 2px 6px;
                        border-radius: 4px;
                    ">${pageNum}</div>
                    <div style="
                        position: absolute;
                        bottom: 4px;
                        right: 6px;
                        background: rgba(15, 23, 42, 0.8);
                        font-size: 10px;
                        color: #94a3b8;
                        font-weight: normal;
                        padding: 2px 6px;
                        border-radius: 4px;
                    ">${x + 1},${y + 1}</div>
                </div>`;
                pageNum++;
            }
        }

        previewHTML += `</div></div>`;
        this.elements.printPreview.innerHTML = previewHTML;
    }

    /**
     * Подтверждает и генерирует печатные версии
     */
    confirmPrint() {
        const type = this.state.printType;
        if (!type) return;

        try {
            let pages;
            let filename;

            if (type === 'symbol') {
                let pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                let pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
                
                // Валидируем перед генерацией
                this.validatePrintPages();
                pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
                
                const cellSize = 28; // Максимальное качество по умолчанию
                
                const result = generatePrintSymbols(
                    this.state.beadWidth,
                    this.state.beadHeight,
                    this.state.palette,
                    this.state.assignments,
                    cellSize,
                    pagesX,
                    pagesY
                );
                pages = result.pages;
                filename = "beads_symbols_print";
            } else if (type === 'color') {
                let pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                let pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
                
                // Валидируем перед генерацией
                this.validatePrintPages();
                pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
                
                const showGrid = this.elements.showGridCheckbox.checked;
                
                const result = generatePrintColor(
                    this.state.beadWidth,
                    this.state.beadHeight,
                    this.state.palette,
                    this.state.assignments,
                    showGrid,
                    pagesX,
                    pagesY
                );
                pages = result.pages;
                filename = "beads_color_print";
            } else { // list
                const rowsPerPage = parseInt(this.elements.printRowsPerPage.value, 10) || 0;
                
                const result = generatePrintList(
                    this.state.palette,
                    this.state.assignments,
                    this.state.beadWidth,
                    this.state.beadHeight,
                    rowsPerPage
                );
                pages = result.pages;
                filename = "beads_list_print";
            }

            // Скачиваем все страницы
            pages.forEach((canvas, index) => {
                setTimeout(() => {
                    downloadCanvas(canvas, `${filename}_page${index + 1}.png`);
                }, index * 200); // Небольшая задержка между скачиваниями
            });

            this.closePrintModal();
            this.statusManager.ok(`Сгенерировано ${pages.length} страниц для печати.`);
        } catch (error) {
            console.error(error);
            this.statusManager.error(`Ошибка при генерации печатной версии: ${error.message}`);
        }
    }
}

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    new App();
});

