FROM python:3.11-slim

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файл зависимостей
COPY requirements.txt .

# Устанавливаем зависимости
RUN pip install --no-cache-dir -r requirements.txt

# Копируем скрипт
COPY currency_rates.py .

# Устанавливаем права на выполнение
RUN chmod +x currency_rates.py

# Команда по умолчанию
CMD ["python", "currency_rates.py"]
