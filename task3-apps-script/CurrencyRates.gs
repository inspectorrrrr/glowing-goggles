/**
 * Apps Script для получения курсов валют ЦБ РФ и записи в Google Таблицу
 * Запускается по кнопке в меню или по триггеру
 */

// API ЦБ РФ для получения курсов валют
const CBR_API_URL = 'https://www.cbr-xml-daily.ru/daily_json.js';

/**
 * Создаёт пользовательское меню в таблице
 * Вызывается автоматически при открытии таблицы
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('💱 Курсы валют')
    .addItem('📊 Обновить курсы валют', 'fetchAndWriteCurrencyRates')
    .addItem('🗑️ Очистить данные', 'clearSheet')
    .addToUi();
}

/**
 * Основная функция: получает данные из API ЦБ РФ и записывает в таблицу
 * Обрабатывает ошибки и записывает статус операции
 */
function fetchAndWriteCurrencyRates() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const ui = SpreadsheetApp.getUi();
  
  try {
    // Получаем данные из API
    const response = UrlFetchApp.fetch(CBR_API_URL, {
      muteHttpExceptions: true,
      headers: {
        'User-Agent': 'GoogleAppsScript/1.0'
      }
    });
    
    // Проверяем статус ответа
    if (response.getResponseCode() !== 200) {
      throw new Error(`API вернул статус: ${response.getResponseCode()}`);
    }
    
    // Парсим JSON
    const data = JSON.parse(response.getContentText());
    
    if (!data.Valute) {
      throw new Error('Некорректный формат ответа API');
    }
    
    // Подготавливаем данные для записи
    const currencies = [];
    const timestamp = new Date();
    
    // Заголовки таблицы
    const headers = [
      'Код валюты',
      'Название',
      'Номинал',
      'Курс (руб)',
      'Предыдущий курс',
      'Изменение',
      'Изменение (%)',
      'Тренд',
      'Дата обновления'
    ];
    
    // Обрабатываем каждую валюту
    for (const code in data.Valute) {
      const currency = data.Valute[code];
      const value = currency.Value;
      const previous = currency.Previous;
      const change = value - previous;
      const changePercent = (change / previous) * 100;
      
      let trend = '→';
      if (change > 0) trend = '▲';
      else if (change < 0) trend = '▼';
      
      currencies.push([
        code,
        currency.Name,
        currency.Nominal,
        value,
        previous,
        change.toFixed(4),
        changePercent.toFixed(4),
        trend,
        timestamp
      ]);
    }
    
    // Сортируем по абсолютному изменению (по убыванию)
    currencies.sort((a, b) => Math.abs(b[6]) - Math.abs(a[6]));
    
    // Очищаем лист
    sheet.clear();
    
    // Записываем заголовки
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    
    // Применяем форматирование к заголовкам
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground('#4285F4');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setFontWeight('bold');
    headerRange.setHorizontalAlignment('center');
    
    // Записываем данные
    if (currencies.length > 0) {
      sheet.getRange(2, 1, currencies.length, currencies[0].length).setValues(currencies);
      
      // Применяем форматирование к данным
      const dataRange = sheet.getRange(2, 1, currencies.length, currencies[0].length);
      
      // Форматируем числовые колонки
      sheet.getRange(2, 4, currencies.length, 1).setNumberFormat('#,##0.0000');
      sheet.getRange(2, 5, currencies.length, 1).setNumberFormat('#,##0.0000');
      sheet.getRange(2, 6, currencies.length, 2).setNumberFormat('#,##0.0000');
      
      // Форматируем дату
      sheet.getRange(2, 9, currencies.length, 1).setNumberFormat('dd.mm.yyyy HH:mm:ss');
      
      // Раскрашиваем тренды
      for (let i = 0; i < currencies.length; i++) {
        const trendCell = sheet.getRange(i + 2, 8);
        if (currencies[i][7] === '▲') {
          trendCell.setFontColor('#00C851');
          trendCell.setFontWeight('bold');
        } else if (currencies[i][7] === '▼') {
          trendCell.setFontColor('#FF4444');
          trendCell.setFontWeight('bold');
        }
      }
      
      // Автоматическая ширина колонок
      sheet.autoResizeColumns(1, headers.length);
      
      // Замораживаем заголовок
      sheet.setFrozenRows(1);
    }
    
    // Записываем статус успешного выполнения
    sheet.getRange(currencies.length + 3, 1).setValue('✅ Данные успешно обновлены: ' + timestamp);
    sheet.getRange(currencies.length + 3, 1).setFontColor('#00C851');
    
    // Показываем уведомление
    ui.alert('✅ Курсы валют успешно обновлены!\nОбработано валют: ' + currencies.length);
    
  } catch (error) {
    // Обработка ошибок
    console.error('Ошибка при получении курсов валют:', error);
    
    // Записываем ошибку в таблицу
    sheet.getRange(1, 1).setValue('❌ Ошибка при получении данных');
    sheet.getRange(2, 1).setValue('Сообщение: ' + error.message);
    sheet.getRange(3, 1).setValue('Время: ' + new Date());
    sheet.getRange(1, 1).setFontColor('#FF4444');
    
    // Показываем уведомление об ошибке
    ui.alert('❌ Произошла ошибка:\n' + error.message);
  }
}

/**
 * Очищает лист с данными
 */
function clearSheet() {
  const ui = SpreadsheetApp.getUi();
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  
  const result = ui.alert(
    'Подтверждение',
    'Вы уверены, что хотите очистить все данные?',
    ui.ButtonSet.YES_NO
  );
  
  if (result === ui.Button.YES) {
    sheet.clear();
    ui.alert('✅ Данные очищены');
  }
}

/**
 * Функция для запуска по расписанию (триггер)
 * Можно настроить в Ресурсы -> Триггеры текущего проекта
 * Пример: каждый день в 9:00
 */
function scheduledUpdate() {
  fetchAndWriteCurrencyRates();
}

/**
 * Получает статистику по курсам валют
 * Дополнительная функция для анализа данных
 */
function getCurrencyStatistics() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const lastRow = sheet.getLastRow();
  
  if (lastRow < 2) {
    SpreadsheetApp.getUi().alert('Нет данных для анализа. Сначала обновите курсы валют.');
    return;
  }
  
  const data = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  
  let growing = 0;
  let falling = 0;
  let stable = 0;
  
  for (let i = 0; i < data.length; i++) {
    const trend = data[i][7];
    if (trend === '▲') growing++;
    else if (trend === '▼') falling++;
    else stable++;
  }
  
  const stats = `
📊 Статистика по курсам валют:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Всего валют: ${data.length}
Растущих: ${growing}
Падающих: ${falling}
Без изменений: ${stable}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  `;
  
  SpreadsheetApp.getUi().alert(stats);
}
