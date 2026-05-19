// Калькулятор дозировки лекарств
// Основная логика расчёта и валидации

class DosageCalculator {
    constructor() {
        this.form = document.getElementById('dosageForm');
        this.resultsDiv = document.getElementById('results');
        this.historyList = document.getElementById('historyList');
        this.history = this.loadHistory();
        
        this.init();
    }

    init() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        document.getElementById('resetBtn').addEventListener('click', () => this.resetForm());
        document.getElementById('clearHistory').addEventListener('click', () => this.clearHistory());
        this.renderHistory();
    }

    handleSubmit(e) {
        e.preventDefault();
        
        if (!this.validateForm()) {
            return;
        }

        const formData = this.getFormData();
        const calculations = this.calculateDosage(formData);
        this.displayResults(calculations);
        this.addToHistory(formData, calculations);
    }

    validateForm() {
        let isValid = true;
        
        const weight = parseFloat(document.getElementById('weight').value);
        const dose = parseFloat(document.getElementById('standardDose').value);
        const concentration = parseFloat(document.getElementById('concentration').value);
        const duration = parseInt(document.getElementById('duration').value);

        // Валидация веса
        if (weight < 0.5 || weight > 300) {
            this.showError('weightError', 'Вес должен быть от 0.5 до 300 кг');
            isValid = false;
        } else {
            this.showError('weightError', '');
        }

        // Валидация дозы
        if (dose < 0.1 || dose > 1000) {
            this.showError('doseError', 'Доза должна быть от 0.1 до 1000 мг/кг');
            isValid = false;
        } else {
            this.showError('doseError', '');
        }

        // Валидация концентрации
        if (concentration < 0.1 || concentration > 1000) {
            this.showError('concentrationError', 'Концентрация должна быть от 0.1 до 1000 мг/мл');
            isValid = false;
        } else {
            this.showError('concentrationError', '');
        }

        // Валидация длительности
        if (duration < 1 || duration > 365) {
            this.showError('durationError', 'Длительность должна быть от 1 до 365 дней');
            isValid = false;
        } else {
            this.showError('durationError', '');
        }

        return isValid;
    }

    showError(elementId, message) {
        const element = document.getElementById(elementId);
        element.textContent = message;
    }

    getFormData() {
        return {
            weight: parseFloat(document.getElementById('weight').value),
            standardDose: parseFloat(document.getElementById('standardDose').value),
            concentration: parseFloat(document.getElementById('concentration').value),
            frequency: parseInt(document.getElementById('frequency').value),
            duration: parseInt(document.getElementById('duration').value)
        };
    }

    calculateDosage(data) {
        // Расчёт разовой дозы в миллиграммах
        const singleDoseMg = data.weight * data.standardDose;
        
        // Расчёт разовой дозы в миллилитрах
        const singleDoseMl = singleDoseMg / data.concentration;
        
        // Расчёт суточной дозы
        const dailyDoseMg = singleDoseMg * data.frequency;
        const dailyDoseMl = singleDoseMl * data.frequency;
        
        // Расчёт общего объёма на курс
        const totalMg = dailyDoseMg * data.duration;
        const totalMl = dailyDoseMl * data.duration;

        return {
            singleDoseMg: this.roundToTwo(singleDoseMg),
            singleDoseMl: this.roundToTwo(singleDoseMl),
            dailyDoseMg: this.roundToTwo(dailyDoseMg),
            dailyDoseMl: this.roundToTwo(dailyDoseMl),
            totalMg: this.roundToTwo(totalMg),
            totalMl: this.roundToTwo(totalMl)
        };
    }

    roundToTwo(num) {
        return Math.round((num + Number.EPSILON) * 100) / 100;
    }

    displayResults(calculations) {
        document.getElementById('singleDoseMg').textContent = calculations.singleDoseMg;
        document.getElementById('singleDoseMl').textContent = calculations.singleDoseMl;
        document.getElementById('dailyDoseMg').textContent = calculations.dailyDoseMg;
        document.getElementById('dailyDoseMl').textContent = calculations.dailyDoseMl;
        document.getElementById('totalMg').textContent = calculations.totalMg;
        document.getElementById('totalMl').textContent = calculations.totalMl;
        
        this.resultsDiv.classList.remove('hidden');
        
        // Плавная прокрутка к результатам
        this.resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    resetForm() {
        this.form.reset();
        this.resultsDiv.classList.add('hidden');
        this.clearErrors();
    }

    clearErrors() {
        const errors = document.querySelectorAll('.error');
        errors.forEach(error => error.textContent = '');
    }

    addToHistory(formData, calculations) {
        const historyItem = {
            timestamp: new Date().toISOString(),
            formData: formData,
            calculations: calculations
        };
        
        this.history.unshift(historyItem);
        
        // Храним только последние 10 записей
        if (this.history.length > 10) {
            this.history = this.history.slice(0, 10);
        }
        
        this.saveHistory();
        this.renderHistory();
    }

    loadHistory() {
        const saved = localStorage.getItem('dosageHistory');
        return saved ? JSON.parse(saved) : [];
    }

    saveHistory() {
        localStorage.setItem('dosageHistory', JSON.stringify(this.history));
    }

    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<p style="color: #888; text-align: center;">История пуста</p>';
            return;
        }

        this.historyList.innerHTML = this.history.map(item => `
            <div class="history-item">
                <div class="date">${new Date(item.timestamp).toLocaleString('ru-RU')}</div>
                <div class="data">
                    Вес: ${item.formData.weight} кг | Доза: ${item.formData.standardDose} мг/кг | 
                    Концентрация: ${item.formData.concentration} мг/мл<br>
                    Разовая доза: ${item.calculations.singleDoseMl} мл (${item.calculations.singleDoseMg} мг)
                </div>
            </div>
        `).join('');
    }

    clearHistory() {
        if (confirm('Очистить всю историю расчётов?')) {
            this.history = [];
            this.saveHistory();
            this.renderHistory();
        }
    }
}

// Инициализация калькулятора при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    new DosageCalculator();
});
