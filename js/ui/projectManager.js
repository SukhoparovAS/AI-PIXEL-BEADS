/**
 * Модуль управления проектами (сохранение/загрузка в LocalStorage)
 */

const STORAGE_KEY = 'beadPatternProjects';
const MAX_PROJECTS = 20; // Максимальное количество сохраненных проектов

class ProjectManager {
    constructor() {
        this.storageKey = STORAGE_KEY;
    }

    /**
     * Получает все сохраненные проекты
     * @returns {Array} массив проектов
     */
    getAllProjects() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (!data) return [];
            
            const projects = JSON.parse(data);
            // Сортируем по дате изменения (новые первыми)
            return projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        } catch (error) {
            console.error('Ошибка при загрузке проектов:', error);
            return [];
        }
    }

    /**
     * Сохраняет проект
     * @param {Object} projectData - данные проекта
     * @returns {string} ID сохраненного проекта
     */
    saveProject(projectData) {
        try {
            const projects = this.getAllProjects();
            
            // Создаем новый проект
            const project = {
                id: projectData.id || this.generateId(),
                name: projectData.name || `Проект ${new Date().toLocaleString('ru-RU')}`,
                createdAt: projectData.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                settings: {
                    beadWidth: projectData.settings.beadWidth,
                    colorCount: projectData.settings.colorCount,
                    autoColorCount: projectData.settings.autoColorCount || false,
                    showGrid: projectData.settings.showGrid || false
                },
                results: {
                    beadWidth: projectData.results.beadWidth,
                    beadHeight: projectData.results.beadHeight,
                    palette: projectData.results.palette,
                    assignments: projectData.results.assignments
                },
                imageData: projectData.imageData || null, // Base64 изображение
                thumbnail: projectData.thumbnail || null // Миниатюра для превью
            };

            // Если проект с таким ID уже существует, обновляем его
            const existingIndex = projects.findIndex(p => p.id === project.id);
            if (existingIndex >= 0) {
                projects[existingIndex] = project;
            } else {
                // Добавляем новый проект
                projects.unshift(project);
                
                // Ограничиваем количество проектов
                if (projects.length > MAX_PROJECTS) {
                    projects.splice(MAX_PROJECTS);
                }
            }

            // Сохраняем в LocalStorage
            try {
                localStorage.setItem(this.storageKey, JSON.stringify(projects));
            } catch (storageError) {
                // Если превышен лимит, пытаемся освободить место
                if (storageError.name === 'QuotaExceededError') {
                    // Удаляем самые старые проекты, оставляя только 5 последних
                    if (projects.length > 5) {
                        projects.splice(5);
                        try {
                            localStorage.setItem(this.storageKey, JSON.stringify(projects));
                            throw new Error('Недостаточно места в хранилище. Старые проекты были удалены. Попробуйте сохранить снова.');
                        } catch (retryError) {
                            // Если все равно не помещается, удаляем все проекты и пробуем сохранить только текущий
                            localStorage.removeItem(this.storageKey);
                            const singleProject = [project];
                            try {
                                localStorage.setItem(this.storageKey, JSON.stringify(singleProject));
                                throw new Error('Недостаточно места в хранилище. Все старые проекты были удалены. Изображение было сжато, но если проблема повторится, попробуйте удалить другие проекты вручную.');
                            } catch (finalError) {
                                throw new Error('Недостаточно места в хранилище. Пожалуйста, удалите старые проекты или очистите данные браузера.');
                            }
                        }
                    } else {
                        throw new Error('Недостаточно места в хранилище. Пожалуйста, удалите старые проекты или очистите данные браузера.');
                    }
                }
                throw storageError;
            }
            
            return project.id;
        } catch (error) {
            console.error('Ошибка при сохранении проекта:', error);
            if (error.message) {
                throw error;
            }
            throw new Error('Не удалось сохранить проект. Возможно, недостаточно места в хранилище.');
        }
    }

    /**
     * Загружает проект по ID
     * @param {string} projectId - ID проекта
     * @returns {Object|null} данные проекта или null
     */
    loadProject(projectId) {
        try {
            const projects = this.getAllProjects();
            const project = projects.find(p => p.id === projectId);
            return project || null;
        } catch (error) {
            console.error('Ошибка при загрузке проекта:', error);
            return null;
        }
    }

    /**
     * Удаляет проект
     * @param {string} projectId - ID проекта
     * @returns {boolean} успешно ли удален
     */
    deleteProject(projectId) {
        try {
            const projects = this.getAllProjects();
            const filtered = projects.filter(p => p.id !== projectId);
            localStorage.setItem(this.storageKey, JSON.stringify(filtered));
            return true;
        } catch (error) {
            console.error('Ошибка при удалении проекта:', error);
            return false;
        }
    }

    /**
     * Генерирует уникальный ID для проекта
     * @returns {string}
     */
    generateId() {
        return `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Создает миниатюру из canvas
     * @param {HTMLCanvasElement} canvas - canvas элемент
     * @param {number} maxSize - максимальный размер (ширина или высота)
     * @returns {string|null} data URL миниатюры или null
     */
    createThumbnail(canvas, maxSize = 200) {
        try {
            if (!canvas || canvas.width === 0 || canvas.height === 0) {
                return null;
            }

            const thumbnailCanvas = document.createElement('canvas');
            const scale = Math.min(maxSize / canvas.width, maxSize / canvas.height);
            
            thumbnailCanvas.width = Math.round(canvas.width * scale);
            thumbnailCanvas.height = Math.round(canvas.height * scale);
            
            const ctx = thumbnailCanvas.getContext('2d');
            ctx.drawImage(canvas, 0, 0, thumbnailCanvas.width, thumbnailCanvas.height);
            
            return thumbnailCanvas.toDataURL('image/png', 0.7);
        } catch (error) {
            console.error('Ошибка при создании миниатюры:', error);
            return null;
        }
    }

    /**
     * Очищает все сохраненные проекты
     */
    clearAll() {
        try {
            localStorage.removeItem(this.storageKey);
            return true;
        } catch (error) {
            console.error('Ошибка при очистке проектов:', error);
            return false;
        }
    }
}

export default ProjectManager;

