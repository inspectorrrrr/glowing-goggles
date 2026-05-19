#!/usr/bin/env python3
"""
Скрипт для получения и анализа курсов валют из API ЦБ РФ
Выводит структурированную информацию о курсах валют с анализом изменений
"""

import requests
import json
from datetime import datetime, timedelta
import sys


class CurrencyAnalyzer:
    """Класс для анализа курсов валют ЦБ РФ"""
    
    BASE_URL = "https://www.cbr-xml-daily.ru"
    
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'CurrencyAnalyzer/1.0'
        })
    
    def fetch_daily_rates(self):
        """
        Получает ежедневные курсы валют
        
        Returns:
            dict: Словарь с курсами валют или None при ошибке
        """
        try:
            url = f"{self.BASE_URL}/daily_json.js"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            if 'Valute' not in data:
                print("Ошибка: Некорректный формат ответа API")
                return None
                
            return data
            
        except requests.exceptions.RequestException as e:
            print(f"Ошибка при запросе к API: {e}")
            return None
        except json.JSONDecodeError as e:
            print(f"Ошибка при парсинге JSON: {e}")
            return None
    
    def fetch_previous_rates(self, date_str):
        """
        Получает курсы валют за предыдущую дату
        
        Args:
            date_str (str): Дата в формате DD/MM/YYYY
            
        Returns:
            dict: Словарь с курсами валют или None при ошибке
        """
        try:
            url = f"{self.BASE_URL}/archive/{date_str}/daily_json.js"
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            
            data = response.json()
            
            if 'Valute' not in data:
                return None
                
            return data
            
        except requests.exceptions.RequestException:
            return None
    
    def analyze_rates(self, current_data, previous_data=None):
        """
        Анализирует курсы валют и рассчитывает изменения
        
        Args:
            current_data (dict): Текущие курсы
            previous_data (dict): Предыдущие курсы (опционально)
            
        Returns:
            list: Список с проанализированными данными
        """
        analyzed = []
        
        for code, currency in current_data['Valute'].items():
            item = {
                'code': code,
                'name': currency['Name'],
                'nominal': currency['Nominal'],
                'value': currency['Value'],
                'previous': currency.get('Previous', currency['Value'])
            }
            
            # Рассчитываем изменение
            change = item['value'] - item['previous']
            change_percent = (change / item['previous']) * 100 if item['previous'] != 0 else 0
            
            item['change'] = round(change, 4)
            item['change_percent'] = round(change_percent, 4)
            
            # Определяем тренд
            if change > 0:
                item['trend'] = '▲ Рост'
            elif change < 0:
                item['trend'] = '▼ Падение'
            else:
                item['trend'] = '→ Без изменений'
            
            analyzed.append(item)
        
        # Сортируем по проценту изменения (по убыванию)
        analyzed.sort(key=lambda x: abs(x['change_percent']), reverse=True)
        
        return analyzed
    
    def get_top_movers(self, analyzed_data, top_n=5):
        """
        Возвращает топ валют с наибольшими изменениями
        
        Args:
            analyzed_data (list): Проанализированные данные
            top_n (int): Количество валют для вывода
            
        Returns:
            tuple: (топ растущих, топ падающих)
        """
        growing = [x for x in analyzed_data if x['change'] > 0][:top_n]
        falling = [x for x in analyzed_data if x['change'] < 0][:top_n]
        
        return growing, falling
    
    def calculate_statistics(self, analyzed_data):
        """
        Рассчитывает статистику по курсам валют
        
        Args:
            analyzed_data (list): Проанализированные данные
            
        Returns:
            dict: Статистика
        """
        changes = [x['change_percent'] for x in analyzed_data]
        
        stats = {
            'total_currencies': len(analyzed_data),
            'growing': len([x for x in analyzed_data if x['change'] > 0]),
            'falling': len([x for x in analyzed_data if x['change'] < 0]),
            'stable': len([x for x in analyzed_data if x['change'] == 0]),
            'max_growth': max(changes) if changes else 0,
            'max_decline': min(changes) if changes else 0,
            'avg_change': round(sum(changes) / len(changes), 4) if changes else 0
        }
        
        return stats
    
    def print_results(self, analyzed_data, stats):
        """
        Выводит результаты анализа в консоль
        
        Args:
            analyzed_data (list): Проанализированные данные
            stats (dict): Статистика
        """
        print("=" * 80)
        print("📊 АНАЛИЗ КУРСОВ ВАЛЮТ ЦБ РФ")
        print("=" * 80)
        print(f"📅 Дата: {datetime.now().strftime('%d.%m.%Y %H:%M:%S')}")
        print()
        
        # Вывод статистики
        print("📈 ОБЩАЯ СТАТИСТИКА")
        print("-" * 80)
        print(f"Всего валют: {stats['total_currencies']}")
        print(f"Растут: {stats['growing']} | Падают: {stats['falling']} | Без изменений: {stats['stable']}")
        print(f"Макс. рост: {stats['max_growth']:.4f}%")
        print(f"Макс. падение: {stats['max_decline']:.4f}%")
        print(f"Среднее изменение: {stats['avg_change']:.4f}%")
        print()
        
        # Топ растущих
        growing, falling = self.get_top_movers(analyzed_data)
        
        if growing:
            print("🔺 ТОП-5 РАСТУЩИХ ВАЛЮТ")
            print("-" * 80)
            for i, currency in enumerate(growing, 1):
                print(f"{i}. {currency['code']} - {currency['name']}")
                print(f"   Курс: {currency['value']:.4f} руб. | Изменение: +{currency['change']:.4f} (+{currency['change_percent']:.4f}%)")
            print()
        
        # Топ падающих
        if falling:
            print("🔻 ТОП-5 ПАДАЮЩИХ ВАЛЮТ")
            print("-" * 80)
            for i, currency in enumerate(falling, 1):
                print(f"{i}. {currency['code']} - {currency['name']}")
                print(f"   Курс: {currency['value']:.4f} руб. | Изменение: {currency['change']:.4f} ({currency['change_percent']:.4f}%)")
            print()
        
        # Все валюты (топ-10 по изменению)
        print("📋 ТОП-10 ВАЛЮТ ПО ИЗМЕНЕНИЮ")
        print("-" * 80)
        print(f"{'Код':<6} {'Название':<30} {'Курс':<12} {'Изменение':<15} {'Тренд':<15}")
        print("-" * 80)
        
        for currency in analyzed_data[:10]:
            change_str = f"{currency['change']:+.4f} ({currency['change_percent']:+.4f}%)"
            print(f"{currency['code']:<6} {currency['name'][:30]:<30} {currency['value']:<12.4f} {change_str:<15} {currency['trend']:<15}")
        
        print("=" * 80)
    
    def save_to_json(self, analyzed_data, stats, filename='currency_rates.json'):
        """
        Сохраняет результаты в JSON файл
        
        Args:
            analyzed_data (list): Проанализированные данные
            stats (dict): Статистика
            filename (str): Имя файла для сохранения
        """
        try:
            output = {
                'timestamp': datetime.now().isoformat(),
                'statistics': stats,
                'currencies': analyzed_data
            }
            
            with open(filename, 'w', encoding='utf-8') as f:
                json.dump(output, f, ensure_ascii=False, indent=2)
            
            print(f"✅ Данные сохранены в файл: {filename}")
            
        except IOError as e:
            print(f"❌ Ошибка при сохранении файла: {e}")


def main():
    """Главная функция"""
    print("🚀 Запуск анализа курсов валют ЦБ РФ...\n")
    
    analyzer = CurrencyAnalyzer()
    
    # Получаем текущие курсы
    current_data = analyzer.fetch_daily_rates()
    
    if not current_data:
        print("❌ Не удалось получить данные от API")
        sys.exit(1)
    
    # Анализируем данные
    analyzed_data = analyzer.analyze_rates(current_data)
    
    # Рассчитываем статистику
    stats = analyzer.calculate_statistics(analyzed_data)
    
    # Выводим результаты
    analyzer.print_results(analyzed_data, stats)
    
    # Сохраняем в JSON
    analyzer.save_to_json(analyzed_data, stats)
    
    print("\n✅ Анализ завершён успешно")


if __name__ == "__main__":
    main()
