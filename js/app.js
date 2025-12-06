/**
 * Главный модуль приложения
 * Инициализирует все компоненты и связывает их вместе
 */

import ImageProcessor from './core/imageProcessor.js';
import BeadGenerator from './core/beadGenerator.js';
import AIImageGenerator from './core/aiImageGenerator.js';
import StatusManager from './ui/statusManager.js';
import LegendManager from './ui/legendManager.js';
import ImageViewer from './ui/imageViewer.js';
import ProgressManager from './ui/progressManager.js';
import ProjectManager from './ui/projectManager.js';
import ImageCropper from './ui/imageCropper.js';
import { drawColorCanvas } from './canvas/colorCanvas.js';
import { drawSymbolCanvas } from './canvas/symbolCanvas.js';
import { generateListImage } from './canvas/listImage.js';
import { generatePrintSymbols, generatePrintColor, generatePrintList } from './canvas/printCanvas.js';
import { downloadCanvas, rgbToHex } from './utils/helpers.js';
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
            editImageBtn: document.getElementById("editImageBtn"),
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
            printDownloadBtn: document.getElementById("printDownloadBtn"),
            printFormatPng: document.getElementById("printFormatPng"),
            printFormatPdf: document.getElementById("printFormatPdf"),
            colorEditModal: document.getElementById("colorEditModal"),
            colorPicker: document.getElementById("colorPicker"),
            colorHexInput: document.getElementById("colorHexInput"),
            colorRgbInput: document.getElementById("colorRgbInput"),
            colorEditCancelBtn: document.getElementById("colorEditCancelBtn"),
            colorEditConfirmBtn: document.getElementById("colorEditConfirmBtn"),
            statusEl: document.getElementById("status"),
            progressContainer: document.getElementById("progressContainer"),
            colorCanvas: document.getElementById("colorCanvas"),
            symbolCanvas: document.getElementById("symbolCanvas"),
            sourceCanvas: document.getElementById("sourceCanvas"),
            legendBody: document.getElementById("legendBody"),
            saveProjectBtn: document.getElementById("saveProjectBtn"),
            loadProjectBtn: document.getElementById("loadProjectBtn"),
            projectLoadModal: document.getElementById("projectLoadModal"),
            projectList: document.getElementById("projectList"),
            projectLoadCancelBtn: document.getElementById("projectLoadCancelBtn"),
            projectLoadClearBtn: document.getElementById("projectLoadClearBtn"),
            projectSaveModal: document.getElementById("projectSaveModal"),
            projectNameInput: document.getElementById("projectNameInput"),
            projectSaveCancelBtn: document.getElementById("projectSaveCancelBtn"),
            projectSaveConfirmBtn: document.getElementById("projectSaveConfirmBtn"),
            projectSaveAsNewBtn: document.getElementById("projectSaveAsNewBtn"),
            projectSaveWarning: document.getElementById("projectSaveWarning"),
            currentProjectName: document.getElementById("currentProjectName"),
            projectSaveBtnText: document.getElementById("projectSaveBtnText"),
            settingsToggleBtn: document.getElementById("settingsToggleBtn"),
            controlsContainer: document.getElementById("controlsContainer"),
            openaiApiKeyInput: document.getElementById("openaiApiKey"),
            aiPromptInput: document.getElementById("aiPrompt"),
            aiAdditionalInstructions: document.getElementById("aiAdditionalInstructions"),
            aiAspectRatio: document.getElementById("aiAspectRatio"),
            generateAiImageBtn: document.getElementById("generateAiImageBtn"),
            aiCostHint: document.getElementById("aiCostHint"),
            cropImageModal: document.getElementById("cropImageModal"),
            cropCanvas: document.getElementById("cropCanvas"),
            cropImageCancelBtn: document.getElementById("cropImageCancelBtn"),
            cropImageConfirmBtn: document.getElementById("cropImageConfirmBtn")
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
        this.progressManager = new ProgressManager();
        this.projectManager = new ProjectManager();
        this.aiImageGenerator = new AIImageGenerator();
        this.imageCropper = new ImageCropper();
        
        // Загружаем сохраненный API ключ
        if (this.aiImageGenerator.loadApiKey()) {
            this.elements.openaiApiKeyInput.value = this.aiImageGenerator.apiKey;
        }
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
            printType: null, // 'color', 'symbol', 'list'
            editingColorIndex: null, // Индекс цвета в палитре, который редактируется
            printPages: [], // Сохраненные страницы для PDF экспорта
            currentProjectId: null, // ID текущего загруженного проекта
            imageFile: null // Сохраненный файл изображения для восстановления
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
        this.elements.printDownloadBtn.addEventListener("click", () => this.downloadPrintPages());
        this.elements.printModal.addEventListener("click", (e) => {
            if (e.target === this.elements.printModal) {
                this.closePrintModal();
            }
        });
        
        // Обработчики для редактирования цвета
        this.elements.colorEditCancelBtn.addEventListener("click", () => this.closeColorEditModal());
        this.elements.colorEditConfirmBtn.addEventListener("click", () => this.confirmColorEdit());
        this.elements.colorEditModal.addEventListener("click", (e) => {
            if (e.target === this.elements.colorEditModal) {
                this.closeColorEditModal();
            }
        });
        this.elements.colorPicker.addEventListener("input", () => this.updateColorInputs());
        this.elements.colorHexInput.addEventListener("input", () => this.updateColorFromHex());
        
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
        // Используем touchstart/touchend для тач-экранов, чтобы избежать конфликтов
        let touchStartTime = 0;
        let touchStartPos = { x: 0, y: 0 };
        
        const handleCanvasClick = (canvas, event) => {
            // Предотвращаем всплытие события, чтобы не закрывалось превью
            if (event) {
                event.stopPropagation();
            }
            if (canvas.width > 0 && canvas.height > 0) {
                this.imageViewer.open(canvas);
            }
        };
        
        const handleCanvasTouchStart = (canvas, e) => {
            touchStartTime = Date.now();
            if (e.touches.length === 1) {
                touchStartPos.x = e.touches[0].clientX;
                touchStartPos.y = e.touches[0].clientY;
            }
        };
        
        const handleCanvasTouchEnd = (canvas, e) => {
            // Проверяем, что это был простой тап (не перетаскивание)
            const touchEnd = e.changedTouches[0];
            const touchDuration = Date.now() - touchStartTime;
            const touchDistance = Math.hypot(
                touchEnd.clientX - touchStartPos.x,
                touchEnd.clientY - touchStartPos.y
            );
            
            // Если тап был быстрым (< 300ms) и без движения (< 10px), открываем viewer
            if (touchDuration < 300 && touchDistance < 10) {
                e.preventDefault();
                e.stopPropagation();
                handleCanvasClick(canvas, e);
            }
        };
        
        this.elements.colorCanvas.addEventListener("click", (e) => {
            e.stopPropagation();
            handleCanvasClick(this.elements.colorCanvas, e);
        });
        this.elements.colorCanvas.addEventListener("touchstart", (e) => handleCanvasTouchStart(this.elements.colorCanvas, e), { passive: true });
        this.elements.colorCanvas.addEventListener("touchend", (e) => handleCanvasTouchEnd(this.elements.colorCanvas, e), { passive: false });

        this.elements.symbolCanvas.addEventListener("click", (e) => {
            e.stopPropagation();
            handleCanvasClick(this.elements.symbolCanvas, e);
        });
        this.elements.symbolCanvas.addEventListener("touchstart", (e) => handleCanvasTouchStart(this.elements.symbolCanvas, e), { passive: true });
        this.elements.symbolCanvas.addEventListener("touchend", (e) => handleCanvasTouchEnd(this.elements.symbolCanvas, e), { passive: false });

        // Обработчик для переключения настроек
        this.elements.settingsToggleBtn.addEventListener("click", () => this.toggleSettings());
        
        // Обработчики для работы с проектами
        this.elements.saveProjectBtn.addEventListener("click", () => this.handleSaveProject());
        this.elements.loadProjectBtn.addEventListener("click", () => this.handleLoadProject());
        this.elements.projectLoadCancelBtn.addEventListener("click", () => this.closeProjectLoadModal());
        this.elements.projectLoadClearBtn.addEventListener("click", () => this.handleClearAllProjects());
        this.elements.projectSaveCancelBtn.addEventListener("click", () => this.closeProjectSaveModal());
        this.elements.projectSaveConfirmBtn.addEventListener("click", () => this.confirmSaveProject(false));
        this.elements.projectSaveAsNewBtn.addEventListener("click", () => this.confirmSaveProject(true));
        this.elements.projectLoadModal.addEventListener("click", (e) => {
            if (e.target === this.elements.projectLoadModal) {
                this.closeProjectLoadModal();
            }
        });
        this.elements.projectSaveModal.addEventListener("click", (e) => {
            if (e.target === this.elements.projectSaveModal) {
                this.closeProjectSaveModal();
            }
        });

        // Обработчики для редактирования изображения
        this.elements.editImageBtn.addEventListener("click", () => this.openCropImageModal());
        this.elements.cropImageCancelBtn.addEventListener("click", () => this.closeCropImageModal());
        this.elements.cropImageConfirmBtn.addEventListener("click", () => this.applyCropImage());
        this.elements.cropImageModal.addEventListener("click", (e) => {
            if (e.target === this.elements.cropImageModal) {
                this.closeCropImageModal();
            }
        });

        // Обработчики для AI генерации
        this.elements.openaiApiKeyInput.addEventListener("change", () => {
            const apiKey = this.elements.openaiApiKeyInput.value.trim();
            if (apiKey) {
                this.aiImageGenerator.saveApiKey(apiKey);
                this.statusManager.ok("API ключ сохранен");
            }
        });
        this.elements.generateAiImageBtn.addEventListener("click", () => this.handleGenerateAiImage());
        
        // Сохраняем дополнительные инструкции в localStorage
        this.elements.aiAdditionalInstructions.addEventListener("change", () => {
            const instructions = this.elements.aiAdditionalInstructions.value.trim();
            if (instructions) {
                localStorage.setItem("ai_additional_instructions", instructions);
            } else {
                localStorage.removeItem("ai_additional_instructions");
            }
        });
        
        // Сохраняем соотношение сторон в localStorage
        this.elements.aiAspectRatio.addEventListener("change", () => {
            localStorage.setItem("ai_aspect_ratio", this.elements.aiAspectRatio.value);
            this.updateAiGenerationCost();
        });
        
        // Загружаем дополнительные инструкции из localStorage
        const savedInstructions = localStorage.getItem("ai_additional_instructions");
        if (savedInstructions) {
            this.elements.aiAdditionalInstructions.value = savedInstructions;
        }
        
        // Загружаем соотношение сторон из localStorage
        const savedAspectRatio = localStorage.getItem("ai_aspect_ratio");
        if (savedAspectRatio) {
            this.elements.aiAspectRatio.value = savedAspectRatio;
        }
        
        // Обновляем стоимость при изменении соотношения сторон
        this.updateAiGenerationCost();
        
        // Сохраняем ссылку на последнее сгенерированное изображение
        this.lastGeneratedImageFile = null;
        
        // Закрытие модальных окон по Escape
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                if (this.elements.cropImageModal.style.display === "flex") {
                    this.closeCropImageModal();
                } else if (this.elements.colorEditModal.style.display === "flex") {
                    this.closeColorEditModal();
                } else if (this.elements.projectLoadModal.style.display === "flex") {
                    this.closeProjectLoadModal();
                } else if (this.elements.projectSaveModal.style.display === "flex") {
                    this.closeProjectSaveModal();
                }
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
     * Переключает отображение настроек (только на мобильных)
     */
    toggleSettings() {
        const container = this.elements.controlsContainer;
        const isExpanded = container.classList.contains("show");
        const icon = this.elements.settingsToggleBtn.querySelector(".settings-toggle-icon");
        
        if (isExpanded) {
            container.classList.remove("show");
            this.elements.settingsToggleBtn.setAttribute("aria-expanded", "false");
            if (icon) icon.textContent = "▶";
        } else {
            container.classList.add("show");
            this.elements.settingsToggleBtn.setAttribute("aria-expanded", "true");
            if (icon) icon.textContent = "▼";
        }
    }

    /**
     * Обновляет отображение стоимости генерации
     */
    updateAiGenerationCost() {
        if (!this.elements.aiCostHint) return;
        
        const selectedSize = this.elements.aiAspectRatio.value;
        const cost = this.aiImageGenerator.calculateCost(selectedSize, "standard");
        
        // Форматируем стоимость
        let costText = "$" + cost.toFixed(3);
        if (cost >= 0.1) {
            costText = "$" + cost.toFixed(2);
        }
        
        this.elements.aiCostHint.textContent = `💰 Стоимость: ${costText}`;
        this.elements.aiCostHint.title = `Цены DALL-E 3: 1024×1024 = $0.04, 1792×1024/1024×1792 = $0.08. HD Quality дороже в 2 раза.`;
    }

    /**
     * Обрабатывает генерацию изображения через AI
     */
    async handleGenerateAiImage() {
        const prompt = this.elements.aiPromptInput.value.trim();
        const apiKey = this.elements.openaiApiKeyInput.value.trim();
        
        if (!apiKey) {
            this.statusManager.error("Пожалуйста, введите OpenAI API ключ.");
            this.elements.openaiApiKeyInput.focus();
            return;
        }
        
        if (!prompt) {
            this.statusManager.error("Пожалуйста, введите описание изображения.");
            this.elements.aiPromptInput.focus();
            return;
        }

        // Сохраняем API ключ
        this.aiImageGenerator.saveApiKey(apiKey);

        // Блокируем кнопку
        const btn = this.elements.generateAiImageBtn;
        btn.disabled = true;
        btn.classList.add('loading');

        // Получаем параметры для генерации
        const selectedSize = this.elements.aiAspectRatio.value;
        const additionalInstructions = this.elements.aiAdditionalInstructions.value.trim();
        // Используем фиксированную ширину 60 бусин для схемы
        const aiBeadWidth = 60;

        this.lastGeneratedImageFile = null;

        // Показываем прогресс-бар
        const progressBar = this.progressManager.show(
            'aiGenerate',
            'Генерация изображения через AI...',
            this.elements.progressContainer,
            () => {
                // Отмена не поддерживается, но можно скрыть прогресс
                this.progressManager.hide('aiGenerate');
                btn.disabled = false;
                btn.classList.remove('loading');
            }
        );

        try {
            // Генерируем изображение
            this.progressManager.update('aiGenerate', 20, 'Отправка запроса в OpenAI...');
            const imageBase64 = await this.aiImageGenerator.generateImage(
                prompt,
                selectedSize,
                additionalInstructions,
                (message) => {
                    this.progressManager.update('aiGenerate', undefined, message);
                }
            );

            // Конвертируем base64 в файл
            this.progressManager.update('aiGenerate', 80, 'Конвертация изображения...');
            const imageFile = await this.aiImageGenerator.loadImageFromBase64(
                imageBase64,
                (message) => {
                    this.progressManager.update('aiGenerate', undefined, message);
                }
            );

            // Сохраняем файл
            this.lastGeneratedImageFile = imageFile;

            // Сразу загружаем изображение и генерируем схему
            this.progressManager.update('aiGenerate', 90, 'Загрузка изображения...');
            
            // Загружаем изображение
            const img = await this.imageProcessor.loadImage(imageFile);
            
            // Обновляем input для совместимости
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(imageFile);
            this.elements.imageInput.files = dataTransfer.files;
            
            // Показываем кнопку редактирования
            this.elements.editImageBtn.style.display = 'block';
            
            // Обновляем ширину в бусинах из параметров генерации
            this.elements.beadWidthInput.value = String(aiBeadWidth);
            this.updateHeightPreview();
            
            // Если включено автоопределение, обновляем количество цветов
            if (this.elements.autoColorCountCheckbox.checked) {
                const estimatedColors = this.imageProcessor.estimateUniqueColors(60);
                this.elements.colorCountInput.value = String(estimatedColors);
            }

            this.progressManager.update('aiGenerate', 95, 'Генерация схемы...');
            
            // Генерируем схему автоматически
            await this.generateSchemeAfterImageLoad(aiBeadWidth);

            this.progressManager.update('aiGenerate', 100, 'Готово!');
            setTimeout(() => {
                this.progressManager.hide('aiGenerate');
            }, 500);

            this.statusManager.ok("Изображение сгенерировано и схема создана!");
        } catch (error) {
            console.error('AI generation error:', error);
            this.progressManager.hide('aiGenerate');
            this.statusManager.error(error.message || "Ошибка при генерации изображения.");
        } finally {
            btn.disabled = false;
            btn.classList.remove('loading');
        }
    }

    /**
     * Генерирует схему после загрузки изображения
     * @param {number} beadWidth - ширина в бусинах
     * @param {number} colorCount - количество цветов
     */
    async generateSchemeAfterImageLoad(beadWidth) {
        try {
            let finalColorCount;
            
            // Если включено автоопределение, определяем количество цветов
            if (this.elements.autoColorCountCheckbox.checked) {
                finalColorCount = this.imageProcessor.estimateUniqueColors(60);
                this.elements.colorCountInput.value = String(finalColorCount);
            } else {
                // Используем значение из input
                finalColorCount = parseInt(this.elements.colorCountInput.value, 10) || 8;
            }
            
            const cellSize = 28; // Максимальное качество по умолчанию

            // Генерируем схему
            const result = this.beadGenerator.generate(beadWidth, finalColorCount);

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
                cellSize
            );

            drawSymbolCanvas(
                this.elements.symbolCanvas,
                result.beadWidth,
                result.beadHeight,
                result.palette,
                result.assignments,
                cellSize
            );

            // Обновляем легенду с поддержкой редактирования цветов
            this.legendManager.update(result.palette, result.assignments, (colorIndex) => {
                this.openColorEditModal(colorIndex);
            });

            // Показываем кнопки печати и сохранения
            this.elements.printColorBtn.style.display = "inline-flex";
            this.elements.printSymbolBtn.style.display = "inline-flex";
            this.elements.printListBtn.style.display = "inline-flex";
            this.elements.saveProjectBtn.style.display = "inline-flex";

            this.statusManager.ok(
                `Готово: ${result.beadWidth}×${result.beadHeight} бусин, ${result.palette.length} цветов.`
            );
        } catch (error) {
            console.error('Error generating scheme:', error);
            this.statusManager.error(`Ошибка при генерации схемы: ${error.message}`);
            throw error;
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
            
            // Показываем кнопку редактирования
            this.elements.editImageBtn.style.display = 'block';
            
            // Если включено автоопределение, обновляем количество цветов
            if (this.elements.autoColorCountCheckbox.checked) {
                const estimatedColors = this.imageProcessor.estimateUniqueColors(60);
                this.elements.colorCountInput.value = String(estimatedColors);
            }
        } catch (error) {
            this.imageProcessor.loadedImage = null;
            this.statusManager.error(error.message);
            this.elements.beadHeightPreview.style.display = 'none';
            this.elements.editImageBtn.style.display = 'none';
        }
    }

    /**
     * Открывает модальное окно для обрезки изображения
     */
    openCropImageModal() {
        const image = this.imageProcessor.getImage();
        if (!image) {
            this.statusManager.error("Изображение не загружено.");
            return;
        }

        this.elements.cropImageModal.style.display = "flex";
        this.imageCropper.init(this.elements.cropCanvas, image);
    }

    /**
     * Закрывает модальное окно для обрезки изображения
     */
    closeCropImageModal() {
        this.elements.cropImageModal.style.display = "none";
        this.imageCropper.cleanup();
    }

    /**
     * Применяет обрезку изображения
     */
    async applyCropImage() {
        try {
            // Обрезаем изображение
            const croppedFile = await this.imageCropper.cropImage();
            
            // Загружаем обрезанное изображение
            const img = await this.imageProcessor.loadImage(croppedFile);
            
            // Обновляем input для совместимости
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(croppedFile);
            this.elements.imageInput.files = dataTransfer.files;
            
            this.statusManager.ok(`Изображение обрезано: ${img.width}×${img.height} px.`);
            this.updateHeightPreview();
            
            // Если включено автоопределение, обновляем количество цветов
            if (this.elements.autoColorCountCheckbox.checked) {
                const estimatedColors = this.imageProcessor.estimateUniqueColors(60);
                this.elements.colorCountInput.value = String(estimatedColors);
            }
            
            // Закрываем модальное окно
            this.closeCropImageModal();
        } catch (error) {
            this.statusManager.error(`Ошибка при обрезке: ${error.message}`);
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
            // Проверяем наличие изображения в начале
            const image = this.imageProcessor.getImage();
            if (!image) {
                this.statusManager.error("Изображение не загружено. Пожалуйста, загрузите изображение или сгенерируйте его через AI.");
                return;
            }
            
            const beadWidth = parseInt(this.elements.beadWidthInput.value, 10);
            let colorCount = parseInt(this.elements.colorCountInput.value, 10);
            
            // Показываем индикатор загрузки на кнопке
            this.elements.convertBtn.classList.add('loading');
            this.elements.convertBtn.disabled = true;
            
            // Показываем прогресс-бар для больших изображений
            const totalPixels = image.width * image.height;
            const isLarge = totalPixels > 500000; // Более 500k пикселей
            
            let progressBar = null;
            if (isLarge) {
                progressBar = this.progressManager.show(
                    'convert',
                    'Обработка изображения...',
                    this.elements.progressContainer,
                    () => {
                        // Отмена не поддерживается для генерации, но можно скрыть прогресс
                        this.progressManager.hide('convert');
                        this.elements.convertBtn.classList.remove('loading');
                        this.elements.convertBtn.disabled = false;
                    }
                );
            }
            
            // Обрабатываем асинхронно для неблокирования UI
            setTimeout(() => {
                try {
                    // Если включено автоопределение, определяем количество цветов
                    if (this.elements.autoColorCountCheckbox.checked) {
                        if (progressBar) {
                            this.progressManager.update('convert', 10, 'Определение количества цветов...');
                        }
                        colorCount = this.imageProcessor.estimateUniqueColors(60);
                        this.elements.colorCountInput.value = String(colorCount);
                    }
                    
                    const cellSize = 28; // Максимальное качество по умолчанию

                    // Генерируем схему
                    if (progressBar) {
                        this.progressManager.update('convert', 30, 'Кластеризация цветов...');
                    }
                    
                    const result = this.beadGenerator.generate(beadWidth, colorCount);
                    
                    if (progressBar) {
                        this.progressManager.update('convert', 70, 'Отрисовка результатов...');
                    }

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
                        if (progressBar) {
                            this.progressManager.hide('convert');
                        }
                        this.elements.convertBtn.classList.remove('loading');
                        this.elements.convertBtn.disabled = false;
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

                    // Обновляем легенду с поддержкой редактирования цветов
                    this.legendManager.update(result.palette, result.assignments, (colorIndex) => {
                        this.openColorEditModal(colorIndex);
                    });

            // Показываем кнопки печати и сохранения
            this.elements.printColorBtn.style.display = "inline-flex";
            this.elements.printSymbolBtn.style.display = "inline-flex";
            this.elements.printListBtn.style.display = "inline-flex";
            this.elements.saveProjectBtn.style.display = "inline-flex";

                    // Скрываем прогресс-бар
                    if (progressBar) {
                        this.progressManager.update('convert', 100, 'Готово!');
                        setTimeout(() => {
                            this.progressManager.hide('convert');
                        }, 500);
                    }

                    // Убираем индикатор загрузки с кнопки
                    this.elements.convertBtn.classList.remove('loading');
                    this.elements.convertBtn.disabled = false;

                    this.statusManager.ok(
                        `Готово: ${result.beadWidth}×${result.beadHeight} бусин, ${result.palette.length} цветов.`
                    );
                } catch (error) {
                    console.error(error);
                    if (progressBar) {
                        this.progressManager.hide('convert');
                    }
                    this.elements.convertBtn.classList.remove('loading');
                    this.elements.convertBtn.disabled = false;
                    this.statusManager.error(`Произошла ошибка при генерации схемы: ${error.message}`);
                }
            }, 50);
        } catch (error) {
            console.error(error);
            this.progressManager.hide('convert');
            this.elements.convertBtn.classList.remove('loading');
            this.elements.convertBtn.disabled = false;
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
        // Показываем краткий индикатор загрузки на кнопке
        const btn = this.elements.downloadColorBtn;
        btn.classList.add('loading');
        btn.disabled = true;
        
        downloadCanvas(this.elements.colorCanvas, "beads_color.png");
        
        // Убираем индикатор через небольшую задержку
        setTimeout(() => {
            btn.classList.remove('loading');
            btn.disabled = false;
        }, 300);
    }

    /**
     * Обрабатывает выгрузку схемы с символами
     */
    handleDownloadSymbol() {
        // Показываем краткий индикатор загрузки на кнопке
        const btn = this.elements.downloadSymbolBtn;
        btn.classList.add('loading');
        btn.disabled = true;
        
        downloadCanvas(this.elements.symbolCanvas, "beads_symbols.png");
        
        // Убираем индикатор через небольшую задержку
        setTimeout(() => {
            btn.classList.remove('loading');
            btn.disabled = false;
        }, 300);
    }

    /**
     * Обрабатывает выгрузку списка бусин
     */
    handleDownloadList() {
        if (this.state.palette.length === 0 || this.state.assignments.length === 0) {
            this.statusManager.error("Сначала сгенерируйте схему.");
            return;
        }

        // Показываем прогресс-бар
        const progressBar = this.progressManager.show(
            'downloadList',
            'Генерация списка бусин...',
            this.elements.progressContainer
        );

        // Генерируем асинхронно
        setTimeout(() => {
            try {
                this.progressManager.update('downloadList', 50, 'Создание изображения...');
                
                const listCanvas = generateListImage(
                    this.state.palette,
                    this.state.assignments,
                    this.state.beadWidth,
                    this.state.beadHeight
                );
                
                this.progressManager.update('downloadList', 90, 'Сохранение файла...');
                
                downloadCanvas(listCanvas, "beads_list.png");
                
                this.progressManager.update('downloadList', 100, 'Готово!');
                setTimeout(() => {
                    this.progressManager.hide('downloadList');
                }, 500);
                
                this.statusManager.ok("Список бусин выгружен.");
            } catch (error) {
                this.progressManager.hide('downloadList');
                this.statusManager.error(`Ошибка при генерации списка: ${error.message}`);
            }
        }, 50);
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
        this.elements.printDownloadBtn.style.display = "none";
        this.state.printType = null;
        this.state.printPages = [];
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
                    
                    // Прогресс будет показан через progressManager ниже
                    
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
                
                // Показываем прогресс-бар в превью
                const progressId = 'printPreview';
                const progressContainer = document.createElement('div');
                progressContainer.style.padding = '20px';
                this.elements.printPreview.innerHTML = '';
                this.elements.printPreview.appendChild(progressContainer);
                
                const progressBar = this.progressManager.show(
                    progressId,
                    `Генерация ${totalPages} страниц для превью...`,
                    progressContainer
                );
                
                // Генерируем страницы и обновляем превью
                generatePagesAsync().then(printPages => {
                    // Сохраняем страницы для скачивания
                    this.state.printPages = printPages;
                    // Показываем кнопку скачивания
                    this.elements.printDownloadBtn.style.display = "inline-flex";
                    
                    // Обновляем прогресс
                    this.progressManager.update(progressId, 90, 'Создание миниатюр...');
                    
                    // Рендерим превью
                    this.renderPrintPreview(printPages, pagesX, pagesY, totalPages);
                    
                    // Скрываем прогресс-бар
                    setTimeout(() => {
                        this.progressManager.hide(progressId);
                    }, 300);
                }).catch(error => {
                    console.error('Ошибка при генерации превью:', error);
                    this.progressManager.hide(progressId);
                    this.elements.printPreview.innerHTML = '<div style="color: #ef4444; padding: 20px; text-align: center;">Ошибка при генерации превью. Попробуйте уменьшить количество страниц.</div>';
                });
                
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
     * Генерирует страницы для печати (без скачивания)
     */
    generatePrintPages() {
        const type = this.state.printType;
        if (!type) return;

        try {
            let pages;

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
            }

            // Сохраняем страницы
            this.state.printPages = pages;

            // Показываем кнопку скачивания
            this.elements.printDownloadBtn.style.display = "inline-flex";

            this.statusManager.ok(`Сгенерировано ${pages.length} страниц. Выберите формат и нажмите "Скачать".`);
        } catch (error) {
            console.error(error);
            this.statusManager.error(`Ошибка при генерации печатной версии: ${error.message}`);
        }
    }

    /**
     * Скачивает страницы в выбранном формате (PNG или PDF)
     */
    downloadPrintPages() {
        const pages = this.state.printPages;
        if (!pages || pages.length === 0) {
            this.statusManager.error("Нет страниц для скачивания. Сначала сгенерируйте страницы.");
            return;
        }

        const format = this.elements.printFormatPdf.checked ? 'pdf' : 'png';
        const type = this.state.printType;

        // Показываем индикатор загрузки на кнопке
        this.elements.printDownloadBtn.classList.add('loading');
        this.elements.printDownloadBtn.disabled = true;

        // Показываем прогресс-бар
        const progressBar = this.progressManager.show(
            'downloadPrint',
            format === 'pdf' ? 'Создание PDF файла...' : 'Скачивание PNG файлов...',
            this.elements.printModal.querySelector('div[style*="background: #020617"]'),
            () => {
                // Отмена операции
                this.progressManager.hide('downloadPrint');
                this.elements.printDownloadBtn.classList.remove('loading');
                this.elements.printDownloadBtn.disabled = false;
            }
        );

        // Обрабатываем асинхронно для неблокирования UI
        setTimeout(() => {
            try {
                if (format === 'pdf') {
                    // Экспорт в PDF
                    const { jsPDF } = window.jspdf;
                    const pdf = new jsPDF({
                        orientation: 'portrait',
                        unit: 'mm',
                        format: 'a4'
                    });

                    const filename = type === 'symbol' ? 'beads_symbols_print.pdf' : 
                                   type === 'color' ? 'beads_color_print.pdf' : 
                                   'beads_list_print.pdf';

                    // Конвертируем каждую страницу canvas в изображение и добавляем в PDF
                    pages.forEach((canvas, index) => {
                        if (index > 0) {
                            pdf.addPage();
                        }

                        // Обновляем прогресс
                        const progress = Math.round(((index + 1) / pages.length) * 90);
                        this.progressManager.update('downloadPrint', progress, `Обработка страницы ${index + 1} из ${pages.length}...`);

                        // Получаем размеры A4 в мм
                        const a4Width = 210; // мм
                        const a4Height = 297; // мм

                        // Конвертируем canvas в изображение
                        const imgData = canvas.toDataURL('image/png');
                        
                        // Добавляем изображение на страницу PDF (масштабируем под A4)
                        pdf.addImage(imgData, 'PNG', 0, 0, a4Width, a4Height, undefined, 'FAST');
                    });

                    // Обновляем прогресс
                    this.progressManager.update('downloadPrint', 95, 'Сохранение PDF файла...');

                    // Скачиваем PDF
                    pdf.save(filename);
                    
                    this.progressManager.update('downloadPrint', 100, 'Готово!');
                    setTimeout(() => {
                        this.progressManager.hide('downloadPrint');
                    }, 500);
                    
                    this.statusManager.ok(`PDF файл "${filename}" успешно создан.`);
                } else {
                    // Экспорт в PNG (отдельные файлы)
                    const filename = type === 'symbol' ? 'beads_symbols_print' : 
                                   type === 'color' ? 'beads_color_print' : 
                                   'beads_list_print';

                    let downloaded = 0;
                    // Скачиваем все страницы
                    pages.forEach((canvas, index) => {
                        setTimeout(() => {
                            downloadCanvas(canvas, `${filename}_page${index + 1}.png`);
                            downloaded++;
                            
                            // Обновляем прогресс
                            const progress = Math.round((downloaded / pages.length) * 100);
                            this.progressManager.update('downloadPrint', progress, `Скачано ${downloaded} из ${pages.length} файлов...`);
                            
                            if (downloaded === pages.length) {
                                this.progressManager.update('downloadPrint', 100, 'Готово!');
                                setTimeout(() => {
                                    this.progressManager.hide('downloadPrint');
                                }, 500);
                            }
                        }, index * 200); // Небольшая задержка между скачиваниями
                    });
                    
                    this.statusManager.ok(`Скачано ${pages.length} PNG файлов.`);
                }
            } catch (error) {
                console.error('Ошибка при скачивании:', error);
                this.progressManager.hide('downloadPrint');
                this.statusManager.error(`Ошибка при скачивании: ${error.message}`);
            } finally {
                // Убираем индикатор загрузки с кнопки
                this.elements.printDownloadBtn.classList.remove('loading');
                this.elements.printDownloadBtn.disabled = false;
            }
        }, 50);
    }

    /**
     * Открывает модальное окно для редактирования цвета
     * @param {number} colorIndex - индекс цвета в палитре
     */
    openColorEditModal(colorIndex) {
        if (colorIndex < 0 || colorIndex >= this.state.palette.length) {
            return;
        }

        const color = this.state.palette[colorIndex];
        this.state.editingColorIndex = colorIndex;

        // Устанавливаем значения в модальном окне
        const hex = rgbToHex(color.r, color.g, color.b);
        this.elements.colorPicker.value = hex;
        this.elements.colorHexInput.value = hex;
        this.elements.colorRgbInput.value = `rgb(${color.r}, ${color.g}, ${color.b})`;

        // Показываем модальное окно
        this.elements.colorEditModal.style.display = "flex";
    }

    /**
     * Закрывает модальное окно редактирования цвета
     */
    closeColorEditModal() {
        this.elements.colorEditModal.style.display = "none";
        this.state.editingColorIndex = null;
    }

    /**
     * Обновляет поля HEX и RGB при изменении color picker
     */
    updateColorInputs() {
        const hex = this.elements.colorPicker.value;
        this.elements.colorHexInput.value = hex;

        // Конвертируем HEX в RGB
        const r = parseInt(hex.substr(1, 2), 16);
        const g = parseInt(hex.substr(3, 2), 16);
        const b = parseInt(hex.substr(5, 2), 16);
        this.elements.colorRgbInput.value = `rgb(${r}, ${g}, ${b})`;
    }

    /**
     * Обновляет color picker и RGB при изменении HEX
     */
    updateColorFromHex() {
        let hex = this.elements.colorHexInput.value.trim();
        
        // Добавляем # если отсутствует
        if (!hex.startsWith('#')) {
            hex = '#' + hex;
        }

        // Валидация HEX формата
        if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
            this.elements.colorPicker.value = hex;
            const r = parseInt(hex.substr(1, 2), 16);
            const g = parseInt(hex.substr(3, 2), 16);
            const b = parseInt(hex.substr(5, 2), 16);
            this.elements.colorRgbInput.value = `rgb(${r}, ${g}, ${b})`;
        }
    }

    /**
     * Применяет изменения цвета и перерисовывает все canvas
     */
    confirmColorEdit() {
        const colorIndex = this.state.editingColorIndex;
        if (colorIndex === null || colorIndex < 0 || colorIndex >= this.state.palette.length) {
            return;
        }

        try {
            // Получаем новый цвет из HEX поля
            let hex = this.elements.colorHexInput.value.trim();
            if (!hex.startsWith('#')) {
                hex = '#' + hex;
            }

            if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
                this.statusManager.error("Неверный формат HEX цвета. Используйте формат #RRGGBB");
                return;
            }

            // Конвертируем HEX в RGB
            const r = parseInt(hex.substr(1, 2), 16);
            const g = parseInt(hex.substr(3, 2), 16);
            const b = parseInt(hex.substr(5, 2), 16);

            // Обновляем палитру
            this.state.palette[colorIndex] = { r, g, b };

            // Перерисовываем все canvas
            this.redrawAllCanvases();

            // Обновляем легенду с поддержкой редактирования цветов
            this.legendManager.update(this.state.palette, this.state.assignments, (colorIndex) => {
                this.openColorEditModal(colorIndex);
            });

            this.closeColorEditModal();
            this.statusManager.ok(`Цвет обновлен: ${hex}`);
        } catch (error) {
            console.error('Ошибка при обновлении цвета:', error);
            this.statusManager.error(`Ошибка при обновлении цвета: ${error.message}`);
        }
    }

    /**
     * Перерисовывает все canvas после изменения палитры
     */
    redrawAllCanvases() {
        if (this.state.beadWidth === 0 || this.state.beadHeight === 0) {
            return;
        }

        const cellSize = 28; // Максимальное качество по умолчанию
        const showGrid = this.elements.showGridCheckbox.checked;

        // Перерисовываем цветное изображение
        drawColorCanvas(
            this.elements.colorCanvas,
            this.state.beadWidth,
            this.state.beadHeight,
            this.state.palette,
            this.state.assignments,
            showGrid,
            cellSize
        );

        // Перерисовываем схему с символами
        drawSymbolCanvas(
            this.elements.symbolCanvas,
            this.state.beadWidth,
            this.state.beadHeight,
            this.state.palette,
            this.state.assignments,
            cellSize
        );
    }

    /**
     * Обрабатывает сохранение проекта
     */
    handleSaveProject() {
        if (this.state.palette.length === 0 || this.state.assignments.length === 0) {
            this.statusManager.error("Сначала сгенерируйте схему.");
            return;
        }

        // Проверяем, есть ли открытый проект
        const hasCurrentProject = this.state.currentProjectId !== null;
        
        if (hasCurrentProject) {
            // Загружаем информацию о текущем проекте
            const currentProject = this.projectManager.loadProject(this.state.currentProjectId);
            if (currentProject) {
                // Показываем предупреждение о перезаписи
                this.elements.projectSaveWarning.style.display = "block";
                this.elements.currentProjectName.textContent = currentProject.name;
                this.elements.projectNameInput.value = currentProject.name;
                this.elements.projectSaveAsNewBtn.style.display = "inline-flex";
                this.elements.projectSaveBtnText.textContent = "Перезаписать";
            } else {
                // Проект не найден, скрываем предупреждение
                this.elements.projectSaveWarning.style.display = "none";
                this.elements.projectSaveAsNewBtn.style.display = "none";
                this.elements.projectNameInput.value = `Проект ${new Date().toLocaleString('ru-RU')}`;
                this.elements.projectSaveBtnText.textContent = "Сохранить";
            }
        } else {
            // Новый проект
            this.elements.projectSaveWarning.style.display = "none";
            this.elements.projectSaveAsNewBtn.style.display = "none";
            this.elements.projectNameInput.value = `Проект ${new Date().toLocaleString('ru-RU')}`;
            this.elements.projectSaveBtnText.textContent = "Сохранить";
        }

        // Показываем модальное окно
        this.elements.projectSaveModal.style.display = "flex";
        this.elements.projectNameInput.focus();
        this.elements.projectNameInput.select();
    }

    /**
     * Подтверждает сохранение проекта
     * @param {boolean} saveAsNew - сохранить как новый проект (true) или перезаписать текущий (false)
     */
    async confirmSaveProject(saveAsNew = false) {
        const projectName = this.elements.projectNameInput.value.trim();
        if (!projectName) {
            this.statusManager.error("Введите название проекта.");
            return;
        }

        try {
            // Показываем прогресс
            const progressBar = this.progressManager.show(
                'saveProject',
                saveAsNew ? 'Создание нового проекта...' : 'Сохранение проекта...',
                this.elements.progressContainer
            );

            // Получаем изображение как base64 (сжатое для экономии места)
            const image = this.imageProcessor.getImage();
            let imageData = null;
            if (image && this.elements.sourceCanvas.width > 0) {
                // Сжимаем изображение перед сохранением для экономии места в LocalStorage
                imageData = await this.compressImageForStorage(this.elements.sourceCanvas);
            }

            // Создаем миниатюру из цветного canvas
            const thumbnail = this.projectManager.createThumbnail(this.elements.colorCanvas);

            // Определяем ID проекта
            let projectId = null;
            if (saveAsNew) {
                // Создаем новый проект (не передаем ID)
                projectId = null;
            } else {
                // Перезаписываем текущий проект (если есть)
                projectId = this.state.currentProjectId;
            }

            // Сохраняем проект
            const savedProjectId = this.projectManager.saveProject({
                id: projectId,
                name: projectName,
                settings: {
                    beadWidth: parseInt(this.elements.beadWidthInput.value, 10),
                    colorCount: parseInt(this.elements.colorCountInput.value, 10),
                    autoColorCount: this.elements.autoColorCountCheckbox.checked,
                    showGrid: this.elements.showGridCheckbox.checked
                },
                results: {
                    beadWidth: this.state.beadWidth,
                    beadHeight: this.state.beadHeight,
                    palette: this.state.palette,
                    assignments: this.state.assignments
                },
                imageData: imageData,
                thumbnail: thumbnail
            });

            // Обновляем текущий ID проекта
            this.state.currentProjectId = savedProjectId;

            this.progressManager.update('saveProject', 100, 'Готово!');
            setTimeout(() => {
                this.progressManager.hide('saveProject');
            }, 500);

            this.closeProjectSaveModal();
            const message = saveAsNew ? 
                `Новый проект "${projectName}" успешно создан.` : 
                `Проект "${projectName}" успешно сохранен.`;
            this.statusManager.ok(message);
        } catch (error) {
            console.error('Ошибка при сохранении проекта:', error);
            this.progressManager.hide('saveProject');
            this.statusManager.error(`Ошибка при сохранении: ${error.message}`);
        }
    }

    /**
     * Сжимает изображение для сохранения в LocalStorage
     * @param {HTMLCanvasElement} canvas - canvas с изображением
     * @returns {Promise<string>} data URL сжатого изображения
     */
    async compressImageForStorage(canvas) {
        return new Promise((resolve) => {
            // Максимальный размер для сохранения (чтобы не превысить лимит LocalStorage)
            const maxWidth = 800;
            const maxHeight = 800;
            
            const width = canvas.width;
            const height = canvas.height;
            
            // Если изображение меньше максимального размера, просто сжимаем качество
            if (width <= maxWidth && height <= maxHeight) {
                // Используем JPEG с качеством 0.7 для уменьшения размера
                resolve(canvas.toDataURL('image/jpeg', 0.7));
                return;
            }
            
            // Если изображение больше, уменьшаем его размер
            const scale = Math.min(maxWidth / width, maxHeight / height);
            const newWidth = Math.round(width * scale);
            const newHeight = Math.round(height * scale);
            
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = newWidth;
            tempCanvas.height = newHeight;
            const tempCtx = tempCanvas.getContext('2d');
            
            tempCtx.drawImage(canvas, 0, 0, newWidth, newHeight);
            
            // Используем JPEG с качеством 0.7 для уменьшения размера
            resolve(tempCanvas.toDataURL('image/jpeg', 0.7));
        });
    }

    /**
     * Закрывает модальное окно сохранения проекта
     */
    closeProjectSaveModal() {
        this.elements.projectSaveModal.style.display = "none";
        this.elements.projectNameInput.value = "";
        this.elements.projectSaveWarning.style.display = "none";
        this.elements.projectSaveAsNewBtn.style.display = "none";
        this.elements.projectSaveBtnText.textContent = "Сохранить";
    }

    /**
     * Обрабатывает загрузку проекта
     */
    handleLoadProject() {
        this.updateProjectList();
        this.elements.projectLoadModal.style.display = "flex";
    }

    /**
     * Обновляет список проектов в модальном окне
     */
    updateProjectList() {
        const projects = this.projectManager.getAllProjects();
        const projectList = this.elements.projectList;

        if (projects.length === 0) {
            projectList.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #94a3b8;">
                    <div style="font-size: 48px; margin-bottom: 16px;">📭</div>
                    <div>Нет сохраненных проектов</div>
                </div>
            `;
            this.elements.projectLoadClearBtn.style.display = "none";
            return;
        }

        this.elements.projectLoadClearBtn.style.display = "inline-flex";

        projectList.innerHTML = projects.map(project => {
            const date = new Date(project.updatedAt);
            const dateStr = date.toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            return `
                <div class="project-item" data-project-id="${project.id}" style="
                    background: linear-gradient(135deg, #1e293b, #334155);
                    border: 2px solid #475569;
                    border-radius: 12px;
                    padding: 16px;
                    display: flex;
                    gap: 16px;
                    align-items: center;
                    cursor: pointer;
                    transition: all 0.2s ease;
                ">
                    ${project.thumbnail ? `
                        <img src="${project.thumbnail}" alt="Превью" style="
                            width: 80px;
                            height: 80px;
                            object-fit: cover;
                            border-radius: 8px;
                            border: 1px solid #475569;
                        ">
                    ` : `
                        <div style="
                            width: 80px;
                            height: 80px;
                            background: linear-gradient(135deg, #334155, #475569);
                            border-radius: 8px;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: #94a3b8;
                            font-size: 24px;
                        ">📄</div>
                    `}
                    <div style="flex: 1; min-width: 0;">
                        <div style="font-weight: 600; color: #f1f5f9; margin-bottom: 4px; font-size: 16px;">${project.name}</div>
                        <div style="font-size: 12px; color: #94a3b8; margin-bottom: 4px;">
                            ${project.results.beadWidth}×${project.results.beadHeight} бусин, ${project.results.palette.length} цветов
                        </div>
                        <div style="font-size: 11px; color: #64748b;">Обновлено: ${dateStr}</div>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn-secondary btn" data-action="load" data-project-id="${project.id}" style="
                            padding: 8px 16px;
                            font-size: 14px;
                        ">Загрузить</button>
                        <button class="btn-secondary btn" data-action="delete" data-project-id="${project.id}" style="
                            padding: 8px 12px;
                            font-size: 14px;
                            color: #ef4444;
                        " title="Удалить">🗑️</button>
                    </div>
                </div>
            `;
        }).join('');

        // Добавляем обработчики событий
        projectList.querySelectorAll('[data-action="load"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const projectId = btn.getAttribute('data-project-id');
                this.loadProjectById(projectId);
            });
        });

        projectList.querySelectorAll('[data-action="delete"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const projectId = btn.getAttribute('data-project-id');
                this.deleteProject(projectId);
            });
        });

        // Загрузка по клику на карточку проекта
        projectList.querySelectorAll('.project-item').forEach(item => {
            item.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const projectId = item.getAttribute('data-project-id');
                    this.loadProjectById(projectId);
                }
            });
        });
    }

    /**
     * Загружает проект по ID
     * @param {string} projectId - ID проекта
     */
    async loadProjectById(projectId) {
        try {
            const project = this.projectManager.loadProject(projectId);
            if (!project) {
                this.statusManager.error("Проект не найден.");
                return;
            }

            // Показываем прогресс
            const progressBar = this.progressManager.show(
                'loadProject',
                'Загрузка проекта...',
                this.elements.progressContainer
            );

            // Восстанавливаем настройки
            this.elements.beadWidthInput.value = project.settings.beadWidth;
            this.elements.colorCountInput.value = project.settings.colorCount;
            this.elements.autoColorCountCheckbox.checked = project.settings.autoColorCount;
            this.elements.showGridCheckbox.checked = project.settings.showGrid;

            // Обновляем состояние
            this.state.beadWidth = project.results.beadWidth;
            this.state.beadHeight = project.results.beadHeight;
            this.state.palette = project.results.palette;
            this.state.assignments = project.results.assignments;
            this.state.currentProjectId = project.id;

            // Восстанавливаем изображение, если есть
            if (project.imageData) {
                this.progressManager.update('loadProject', 30, 'Восстановление изображения...');
                const img = new Image();
                await new Promise((resolve, reject) => {
                    img.onload = () => {
                        this.imageProcessor.loadedImage = img;
                        this.elements.sourceCanvas.width = img.width;
                        this.elements.sourceCanvas.height = img.height;
                        const ctx = this.elements.sourceCanvas.getContext('2d');
                        ctx.drawImage(img, 0, 0);
                        // Показываем кнопку редактирования
                        this.elements.editImageBtn.style.display = 'block';
                        resolve();
                    };
                    img.onerror = reject;
                    img.src = project.imageData;
                });
            }

            this.progressManager.update('loadProject', 60, 'Восстановление схемы...');

            // Перерисовываем canvas
            const cellSize = 28;
            drawColorCanvas(
                this.elements.colorCanvas,
                this.state.beadWidth,
                this.state.beadHeight,
                this.state.palette,
                this.state.assignments,
                project.settings.showGrid,
                cellSize
            );

            drawSymbolCanvas(
                this.elements.symbolCanvas,
                this.state.beadWidth,
                this.state.beadHeight,
                this.state.palette,
                this.state.assignments,
                cellSize
            );

            // Обновляем легенду
            this.legendManager.update(this.state.palette, this.state.assignments, (colorIndex) => {
                this.openColorEditModal(colorIndex);
            });

            // Показываем кнопки
            this.elements.printColorBtn.style.display = "inline-flex";
            this.elements.printSymbolBtn.style.display = "inline-flex";
            this.elements.printListBtn.style.display = "inline-flex";
            this.elements.saveProjectBtn.style.display = "inline-flex";

            // Обновляем высоту
            this.updateHeightPreview();

            this.progressManager.update('loadProject', 100, 'Готово!');
            setTimeout(() => {
                this.progressManager.hide('loadProject');
            }, 500);

            this.closeProjectLoadModal();
            this.statusManager.ok(`Проект "${project.name}" успешно загружен.`);
        } catch (error) {
            console.error('Ошибка при загрузке проекта:', error);
            this.progressManager.hide('loadProject');
            this.statusManager.error(`Ошибка при загрузке: ${error.message}`);
        }
    }

    /**
     * Удаляет проект
     * @param {string} projectId - ID проекта
     */
    deleteProject(projectId) {
        if (!confirm('Вы уверены, что хотите удалить этот проект?')) {
            return;
        }

        if (this.projectManager.deleteProject(projectId)) {
            if (this.state.currentProjectId === projectId) {
                this.state.currentProjectId = null;
            }
            this.updateProjectList();
            this.statusManager.ok("Проект удален.");
        } else {
            this.statusManager.error("Не удалось удалить проект.");
        }
    }

    /**
     * Очищает все проекты
     */
    handleClearAllProjects() {
        if (!confirm('Вы уверены, что хотите удалить ВСЕ сохраненные проекты? Это действие нельзя отменить.')) {
            return;
        }

        if (this.projectManager.clearAll()) {
            this.state.currentProjectId = null;
            this.updateProjectList();
            this.statusManager.ok("Все проекты удалены.");
        } else {
            this.statusManager.error("Не удалось очистить проекты.");
        }
    }

    /**
     * Закрывает модальное окно загрузки проекта
     */
    closeProjectLoadModal() {
        this.elements.projectLoadModal.style.display = "none";
    }
}

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    new App();
});


