/**
 * Компонент для создания унифицированных кнопок
 */

/**
 * Создает кнопку с единым стилем
 * @param {Object} options - параметры кнопки
 * @param {string} options.text - основной текст кнопки
 * @param {string} options.shortText - короткий текст для мобильных (опционально)
 * @param {string} options.icon - иконка/эмодзи (опционально)
 * @param {string} options.variant - вариант кнопки: 'primary' | 'secondary' (по умолчанию 'primary')
 * @param {string} options.id - ID элемента (опционально)
 * @param {string} options.className - дополнительные классы (опционально)
 * @param {string} options.ariaLabel - aria-label (опционально)
 * @param {boolean} options.fullWidth - на всю ширину (по умолчанию false)
 * @param {Function} options.onClick - обработчик клика (опционально)
 * @returns {HTMLButtonElement} созданная кнопка
 */
export function createButton({
    text,
    shortText = null,
    icon = null,
    variant = 'primary',
    id = null,
    className = '',
    ariaLabel = null,
    fullWidth = false,
    onClick = null
}) {
    const button = document.createElement('button');
    
    // Базовые классы
    const baseClasses = 'btn';
    const variantClass = variant === 'secondary' ? 'btn-secondary' : '';
    const widthClass = fullWidth ? 'btn-full-width' : '';
    const classes = [baseClasses, variantClass, widthClass, className]
        .filter(Boolean)
        .join(' ');
    
    button.className = classes;
    
    if (id) {
        button.id = id;
    }
    
    if (ariaLabel) {
        button.setAttribute('aria-label', ariaLabel);
    }
    
    // Создаем содержимое кнопки
    const content = [];
    
    if (icon) {
        const iconSpan = document.createElement('span');
        iconSpan.textContent = icon;
        content.push(iconSpan);
    }
    
    if (text) {
        const textSpan = document.createElement('span');
        textSpan.className = 'btn-text-full';
        textSpan.textContent = text;
        content.push(textSpan);
    }
    
    if (shortText) {
        const shortTextSpan = document.createElement('span');
        shortTextSpan.className = 'btn-text-short';
        shortTextSpan.textContent = shortText;
        content.push(shortTextSpan);
    }
    
    content.forEach(el => button.appendChild(el));
    
    if (onClick) {
        button.addEventListener('click', onClick);
    }
    
    return button;
}

/**
 * Обновляет существующую кнопку, применяя единый стиль
 * @param {HTMLButtonElement} button - существующая кнопка
 * @param {Object} options - параметры обновления (те же, что и в createButton)
 */
export function updateButton(button, options = {}) {
    if (!button) return;
    
    // Обновляем классы
    const baseClasses = 'btn';
    const variantClass = options.variant === 'secondary' ? 'btn-secondary' : '';
    const widthClass = options.fullWidth ? 'btn-full-width' : '';
    const classes = [baseClasses, variantClass, widthClass, options.className || '']
        .filter(Boolean)
        .join(' ');
    
    button.className = classes;
    
    if (options.ariaLabel) {
        button.setAttribute('aria-label', options.ariaLabel);
    }
    
    // Обновляем содержимое, если указано
    if (options.text || options.shortText || options.icon) {
        // Очищаем существующее содержимое
        button.innerHTML = '';
        
        if (options.icon) {
            const iconSpan = document.createElement('span');
            iconSpan.textContent = options.icon;
            button.appendChild(iconSpan);
        }
        
        if (options.text) {
            const textSpan = document.createElement('span');
            textSpan.className = 'btn-text-full';
            textSpan.textContent = options.text;
            button.appendChild(textSpan);
        }
        
        if (options.shortText) {
            const shortTextSpan = document.createElement('span');
            shortTextSpan.className = 'btn-text-short';
            shortTextSpan.textContent = options.shortText;
            button.appendChild(shortTextSpan);
        }
    }
}

