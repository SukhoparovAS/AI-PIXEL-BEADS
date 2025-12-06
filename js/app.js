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
            cellSizeSelect: document.getElementById("cellSize"),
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
     * Обрабатывает генерацию схемы
     */
    handleConvert() {
        try {
            const beadWidth = parseInt(this.elements.beadWidthInput.value, 10);
            const colorCount = parseInt(this.elements.colorCountInput.value, 10);
            const cellSize = parseInt(this.elements.cellSizeSelect.value, 10);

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
            drawColorCanvas(
                this.elements.colorCanvas,
                this.state.beadWidth,
                this.state.beadHeight,
                this.state.palette,
                this.state.assignments,
                showGrid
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
            
            const cellSize = parseInt(this.elements.cellSizeSelect.value, 10);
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

            const cellSize = type === 'symbol' ? parseInt(this.elements.cellSizeSelect.value, 10) : 1;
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

        this.elements.printModal.style.display = "flex";
    }

    /**
     * Закрывает модальное окно печати
     */
    closePrintModal() {
        this.elements.printModal.style.display = "none";
        this.state.printType = null;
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
                const pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                const pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
                const cellSize = parseInt(this.elements.cellSizeSelect.value, 10);
                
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
                const pagesX = parseInt(this.elements.printPagesX.value, 10) || 0;
                const pagesY = parseInt(this.elements.printPagesY.value, 10) || 0;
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
