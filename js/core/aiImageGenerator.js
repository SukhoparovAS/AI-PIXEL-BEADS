/**
 * Модуль генерации изображений через OpenAI DALL-E API
 * Оптимизирован для создания изображений, подходящих для конвертации в схемы бусин
 */

class AIImageGenerator {
  constructor() {
    this.apiKey = null;
    this.apiUrl = "https://api.openai.com/v1/images/generations";
  }

  /**
   * Загружает API ключ из LocalStorage
   */
  loadApiKey() {
    const savedKey = localStorage.getItem("openai_api_key");
    if (savedKey) {
      this.apiKey = savedKey;
      return true;
    }
    return false;
  }

  /**
   * Сохраняет API ключ в LocalStorage
   * @param {string} apiKey - API ключ OpenAI
   */
  saveApiKey(apiKey) {
    this.apiKey = apiKey;
    localStorage.setItem("openai_api_key", apiKey);
  }

  /**
   * Дополняет промпт инструкциями для создания изображения, подходящего для бусин
   * @param {string} userPrompt - промпт пользователя
   * @param {string} additionalInstructions - дополнительные инструкции (опционально)
   * @returns {string} - дополненный промпт
   */
  enhancePrompt(userPrompt, additionalInstructions = "") {
    let prompt = userPrompt.trim();
    
    // Если есть дополнительные инструкции, добавляем их
    if (additionalInstructions && additionalInstructions.trim()) {
      prompt = `${prompt}. ${additionalInstructions.trim()}`;
    }
    
    return prompt;
  }

  /**
   * Рассчитывает стоимость генерации изображения
   * @param {string} size - размер изображения
   * @param {string} quality - качество: "standard" или "hd"
   * @returns {number} стоимость в долларах США
   */
  calculateCost(size, quality = "standard") {
    // Цены DALL-E 3 (декабрь 2024-2025):
    // Standard Quality:
    //   - 1024×1024: $0.04 за изображение
    //   - 1024×1792 или 1792×1024: $0.08 за изображение
    // HD Quality:
    //   - 1024×1024: $0.08 за изображение
    //   - 1024×1792 или 1792×1024: $0.12 за изображение

    const isSquare = size === "1024x1024";
    const isStandard = quality === "standard";

    if (isSquare && isStandard) return 0.04;
    if (isSquare && !isStandard) return 0.08;
    if (!isSquare && isStandard) return 0.08;
    if (!isSquare && !isStandard) return 0.12;

    return 0.04; // По умолчанию минимальная стоимость
  }

  /**
   * Возвращает размер изображения для генерации
   * @param {string} selectedSize - выбранный размер из списка
   * @returns {string} - размер изображения
   */
  calculateOptimalSize(selectedSize = "1024x1024") {
    // Валидируем выбранный размер
    const validSizes = ["1024x1024", "1792x1024", "1024x1792"];
    if (validSizes.includes(selectedSize)) {
      return selectedSize;
    }
    // По умолчанию квадратное изображение
    return "1024x1024";
  }

  /**
   * Генерирует изображение через OpenAI API с автоматическим повтором при временных ошибках
   * @param {string} prompt - промпт пользователя
   * @param {string} selectedSize - выбранный размер изображения
   * @param {string} additionalInstructions - дополнительные инструкции (опционально)
   * @param {Function} onProgress - callback для обновления прогресса
   * @param {number} retryCount - количество попыток повтора
   * @returns {Promise<string>} - base64 строка сгенерированного изображения
   */
  async generateImage(
    prompt,
    selectedSize = "1024x1024",
    additionalInstructions = "",
    onProgress,
    retryCount = 0
  ) {
    if (!this.apiKey) {
      throw new Error(
        "API ключ не установлен. Пожалуйста, введите ваш OpenAI API ключ."
      );
    }

    if (!prompt || prompt.trim().length === 0) {
      throw new Error("Промпт не может быть пустым.");
    }

    // Дополняем промпт инструкциями
    const enhancedPrompt = this.enhancePrompt(
      prompt.trim(),
      additionalInstructions
    );

    // Используем выбранный размер
    const size = this.calculateOptimalSize(selectedSize);

    if (onProgress) {
      if (retryCount > 0) {
        onProgress(`Повторная попытка ${retryCount + 1}/3...`);
      } else {
        onProgress("Отправка запроса в OpenAI...");
      }
    }

    try {
      // Формируем тело запроса
      const requestBody = {
        model: "dall-e-3",
        prompt: enhancedPrompt,
        n: 1, // Одно изображение
        size: size,
        quality: "standard", // "standard" дешевле чем "hd" ($0.04-0.08 vs $0.08-0.12)
        response_format: "b64_json", // Получаем base64 для обхода CORS
      };

      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          errorData = {
            error: {
              message: `HTTP ${response.status}: ${response.statusText}`,
            },
          };
        }

        const errorMessage =
          errorData.error?.message ||
          `Ошибка API: ${response.status} ${response.statusText}`;
        const errorType = errorData.error?.type || "";
        const errorCode = errorData.error?.code || "";

        // Автоматический повтор при временных ошибках сервера (максимум 3 попытки)
        if (
          (errorType === "server_error" ||
            errorCode === "server_error" ||
            response.status >= 500) &&
          retryCount < 2
        ) {
          const delay = (retryCount + 1) * 2000; // 2, 4 секунды задержки
          await new Promise((resolve) => setTimeout(resolve, delay));
          return this.generateImage(
            prompt,
            selectedSize,
            additionalInstructions,
            onProgress,
            retryCount + 1
          );
        }

        // Обработка специфичных ошибок
        if (errorType === "server_error" || errorCode === "server_error") {
          throw new Error(
            "Временная ошибка сервера OpenAI. Пожалуйста, попробуйте снова через несколько секунд."
          );
        }
        if (
          errorMessage.includes("rate_limit") ||
          errorCode === "rate_limit_exceeded"
        ) {
          throw new Error(
            "Превышен лимит запросов. Пожалуйста, подождите немного и попробуйте снова."
          );
        }
        if (
          errorMessage.includes("insufficient_quota") ||
          errorCode === "insufficient_quota"
        ) {
          throw new Error(
            "Недостаточно средств на счету OpenAI. Пожалуйста, пополните баланс."
          );
        }
        if (
          errorMessage.includes("invalid_api_key") ||
          errorCode === "invalid_api_key"
        ) {
          throw new Error(
            "Неверный API ключ. Пожалуйста, проверьте правильность ключа."
          );
        }

        throw new Error(errorMessage);
      }

      if (onProgress) {
        onProgress("Обработка ответа...");
      }

      const data = await response.json();

      // Проверяем структуру ответа для обеих моделей
      if (!data.data || !data.data[0]) {
        throw new Error("Неожиданный формат ответа от API. Попробуйте снова.");
      }

      // DALL-E 3 возвращает base64 в поле b64_json
      const imageData = data.data[0].b64_json || data.data[0].url;

      if (!imageData) {
        throw new Error(
          "Не удалось получить изображение из ответа API. Попробуйте снова."
        );
      }

      // Если получили URL вместо base64 (для совместимости)
      if (imageData.startsWith("http")) {
        throw new Error(
          "Получен URL вместо base64. Пожалуйста, убедитесь, что используется response_format: 'b64_json'."
        );
      }

      return imageData;
    } catch (error) {
      // Перебрасываем уже обработанные ошибки
      if (
        error.message.includes("API ключ") ||
        error.message.includes("Временная ошибка") ||
        error.message.includes("Превышен лимит") ||
        error.message.includes("Недостаточно средств") ||
        error.message.includes("Неверный API ключ")
      ) {
        throw error;
      }

      // Обрабатываем сетевые ошибки
      if (error.name === "TypeError" && error.message.includes("fetch")) {
        throw new Error(
          "Ошибка сети. Проверьте подключение к интернету и попробуйте снова."
        );
      }

      throw new Error(`Ошибка генерации изображения: ${error.message}`);
    }
  }

  /**
   * Конвертирует base64 строку в File объект
   * @param {string} base64String - base64 строка изображения
   * @param {Function} onProgress - callback для обновления прогресса
   * @returns {Promise<File>} - File объект изображения
   */
  async loadImageFromBase64(base64String, onProgress) {
    if (onProgress) {
      onProgress("Конвертация изображения...");
    }

    try {
      // Конвертируем base64 в blob
      const byteCharacters = atob(base64String);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "image/png" });

      // Создаем File объект
      const file = new File([blob], "ai-generated-image.png", {
        type: "image/png",
      });
      return file;
    } catch (error) {
      throw new Error(`Ошибка конвертации изображения: ${error.message}`);
    }
  }
}

export default AIImageGenerator;
