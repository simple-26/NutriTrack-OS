class MealTracker {
    constructor() {
        this.meals = [];
        this.exercises = [];
        this.waterIntake = 0;
        this.waterGoal = 8; // 8 cups per day
        this.goal = 2000;
        this.macroGoals = { protein: 120, carbs: 250, fat: 70 };
        this.dark = false;
        this.chart = null;
        this.achievements = this.initializeAchievements();
        this.streak = 0;
        this.bestStreak = 0;
        
        this.loadFromStorage();
        this.initEventListeners();
        this.render();
    }

    initializeAchievements() {
        return {
            firstMeal: { unlocked: false, icon: '🎯', name: 'First Meal', description: 'Add your first meal' },
            proteinMaster: { unlocked: false, icon: '🥩', name: 'Protein Master', description: 'Hit protein goal 7 days in a row' },
            waterKing: { unlocked: false, icon: '💧', name: 'Water King', description: 'Drink 8 cups for 5 days' },
            calorieControl: { unlocked: false, icon: '⚖️', name: 'Calorie Control', description: 'Stay under goal for 7 days' },
            variety: { unlocked: false, icon: '🎨', name: 'Variety Master', description: 'Try all meal categories' },
            photoPro: { unlocked: false, icon: '📸', name: 'Photo Pro', description: 'Add photos to 10 meals' },
            earlyBird: { unlocked: false, icon: '🌅', name: 'Early Bird', description: 'Log breakfast for 5 days' },
            nightOwl: { unlocked: false, icon: '🌙', name: 'Night Owl', description: 'Log dinner for 5 days' }
        };
    }

    loadFromStorage() {
        try {
            this.meals = JSON.parse(localStorage.getItem('meals')) || [];
            this.exercises = JSON.parse(localStorage.getItem('exercises')) || [];
            this.waterIntake = parseInt(localStorage.getItem('waterIntake')) || 0;
            this.goal = parseInt(localStorage.getItem('goal')) || 2000;
            this.dark = localStorage.getItem('dark') === 'true';
            this.achievements = JSON.parse(localStorage.getItem('achievements')) || this.initializeAchievements();
            this.bestStreak = parseInt(localStorage.getItem('bestStreak')) || 0;
            
            if (this.dark) document.body.classList.add('dark');
        } catch (e) {
            console.error('Error loading data:', e);
            this.showToast('Error loading data', 'error');
        }
    }

    saveToStorage() {
        try {
            localStorage.setItem('meals', JSON.stringify(this.meals));
            localStorage.setItem('exercises', JSON.stringify(this.exercises));
            localStorage.setItem('waterIntake', this.waterIntake);
            localStorage.setItem('goal', this.goal);
            localStorage.setItem('dark', this.dark);
            localStorage.setItem('achievements', JSON.stringify(this.achievements));
            localStorage.setItem('bestStreak', this.bestStreak);
        } catch (e) {
            this.showToast('Error saving data', 'error');
        }
    }

    initEventListeners() {
        document.getElementById('search').addEventListener('input', () => this.render());
        document.getElementById('categoryFilter').addEventListener('change', () => this.render());
        document.getElementById('chartType').addEventListener('change', () => this.drawChart());
        document.getElementById('chartRange').addEventListener('change', () => this.drawChart());
        document.getElementById('importFile').addEventListener('change', (e) => this.importData(e));
        document.getElementById('mealPhoto').addEventListener('change', (e) => this.handlePhotoUpload(e));
    }

    addMeal() {
        try {
            const food = document.getElementById('food').value.trim();
            const category = document.getElementById('category').value;
            const calories = parseInt(document.getElementById('calories').value);
            const protein = parseInt(document.getElementById('protein').value) || 0;
            const carbs = parseInt(document.getElementById('carbs').value) || 0;
            const fat = parseInt(document.getElementById('fat').value) || 0;
            
            if (!food) throw new Error('Please enter a meal name');
            if (isNaN(calories) || calories <= 0) throw new Error('Please enter valid calories');

            const photoPreview = document.getElementById('photoPreview');
            const photo = photoPreview.querySelector('img') ? photoPreview.querySelector('img').src : null;

            const meal = {
                id: Date.now() + Math.random().toString(36),
                name: food,
                category: category,
                calories: calories,
                protein: protein,
                carbs: carbs,
                fat: fat,
                date: new Date().toLocaleDateString(),
                timestamp: Date.now(),
                photo: photo
            };

            this.meals.push(meal);
            
            // Check achievements
            this.checkAchievements();
            
            // Clear inputs
            document.getElementById('food').value = '';
            document.getElementById('calories').value = '300';
            document.getElementById('protein').value = '0';
            document.getElementById('carbs').value = '0';
            document.getElementById('fat').value = '0';
            document.getElementById('photoPreview').innerHTML = '<span>📸 Add Photo</span>';
            
            this.saveToStorage();
            this.render();
            this.showToast('Meal added successfully! 🎉');
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    }

    handlePhotoUpload(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const preview = document.getElementById('photoPreview');
                preview.innerHTML = `<img src="${e.target.result}" alt="Meal photo">`;
            };
            reader.readAsDataURL(file);
        }
    }

    addWater() {
        this.waterIntake = Math.min(this.waterIntake + 1, this.waterGoal);
        this.saveToStorage();
        this.renderWaterTracker();
        this.checkAchievements();
        this.showToast('💧 Water cup added!');
    }

    addExercise() {
        const name = document.getElementById('exerciseName').value.trim();
        const minutes = parseInt(document.getElementById('exerciseMinutes').value);
        const calories = parseInt(document.getElementById('exerciseCalories').value);

        if (!name || isNaN(minutes) || isNaN(calories)) {
            this.showToast('Please fill all exercise fields', 'error');
            return;
        }

        this.exercises.push({
            id: Date.now(),
            name: name,
            minutes: minutes,
            calories: calories,
            date: new Date().toLocaleDateString(),
            timestamp: Date.now()
        });

        // Clear inputs
        document.getElementById('exerciseName').value = '';
        document.getElementById('exerciseMinutes').value = '';
        document.getElementById('exerciseCalories').value = '';

        this.saveToStorage();
        this.renderExercises();
        this.showToast('Exercise added! 🔥');
    }

    deleteExercise(index) {
        if (confirm('Delete this exercise?')) {
            this.exercises.splice(index, 1);
            this.saveToStorage();
            this.renderExercises();
            this.showToast('Exercise deleted');
        }
    }

    deleteMeal(index) {
        if (confirm('Delete this meal?')) {
            this.meals.splice(index, 1);
            this.saveToStorage();
            this.render();
            this.showToast('Meal deleted');
        }
    }

    editMeal(index) {
        const meal = this.meals[index];
        
        document.getElementById('food').value = meal.name;
        document.getElementById('category').value = meal.category;
        document.getElementById('calories').value = meal.calories;
        document.getElementById('protein').value = meal.protein || 0;
        document.getElementById('carbs').value = meal.carbs || 0;
        document.getElementById('fat').value = meal.fat || 0;
        
        if (meal.photo) {
            const preview = document.getElementById('photoPreview');
            preview.innerHTML = `<img src="${meal.photo}" alt="Meal photo">`;
        }
        
        this.deleteMeal(index);
    }

    confirmDeleteAll() {
        if (confirm('⚠️ Delete ALL meals? This cannot be undone!')) {
            this.meals = [];
            this.saveToStorage();
            this.render();
            this.showToast('All meals deleted');
        }
    }

    setGoal() {
        const newGoal = parseInt(document.getElementById('goalInput').value);
        if (isNaN(newGoal) || newGoal <= 0) {
            this.showToast('Please enter a valid goal', 'error');
            return;
        }
        this.goal = newGoal;
        this.saveToStorage();
        this.render();
        this.showToast('Goal updated!');
    }

    toggleTheme() {
        this.dark = !this.dark;
        document.body.classList.toggle('dark');
        this.saveToStorage();
        this.drawChart();
    }

    getFilteredMeals() {
        const searchTerm = document.getElementById('search').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;
        const today = new Date().toLocaleDateString();

        return this.meals
            .filter(m => m.date === today)
            .filter(m => !searchTerm || m.name.toLowerCase().includes(searchTerm))
            .filter(m => !categoryFilter || m.category === categoryFilter)
            .sort((a, b) => b.timestamp - a.timestamp);
    }

    calculateTotals() {
        const today = new Date().toLocaleDateString();
        const todayMeals = this.meals.filter(m => m.date === today);
        
        return {
            calories: todayMeals.reduce((sum, m) => sum + m.calories, 0),
            protein: todayMeals.reduce((sum, m) => sum + (m.protein || 0), 0),
            carbs: todayMeals.reduce((sum, m) => sum + (m.carbs || 0), 0),
            fat: todayMeals.reduce((sum, m) => sum + (m.fat || 0), 0),
            count: todayMeals.length
        };
    }

    calculateStats() {
        const totals = this.calculateTotals();
        const remaining = this.goal - totals.calories;
        const percentage = Math.min(Math.round((totals.calories / this.goal) * 100), 100);

        // Calculate streak
        const dates = [...new Set(this.meals.map(m => m.date))].sort();
        let currentStreak = 0;
        const today = new Date().toLocaleDateString();
        
        if (dates.includes(today)) {
            currentStreak = 1;
            let checkDate = new Date();
            for (let i = 1; i < 30; i++) {
                checkDate.setDate(checkDate.getDate() - 1);
                if (dates.includes(checkDate.toLocaleDateString())) {
                    currentStreak++;
                } else {
                    break;
                }
            }
        }
        
        this.streak = currentStreak;
        if (currentStreak > this.bestStreak) {
            this.bestStreak = currentStreak;
        }

        // Calculate daily average
        const uniqueDates = [...new Set(this.meals.map(m => m.date))];
        const avgDaily = uniqueDates.length > 0 
            ? Math.round(this.meals.reduce((sum, m) => sum + m.calories, 0) / uniqueDates.length)
            : 0;

        // Find favorite meal
        const mealFreq = {};
        this.meals.forEach(m => mealFreq[m.name] = (mealFreq[m.name] || 0) + 1);
        let favMeal = '-';
        let maxFreq = 0;
        for (let [name, freq] of Object.entries(mealFreq)) {
            if (freq > maxFreq) {
                maxFreq = freq;
                favMeal = name;
            }
        }

        return {
            totals,
            remaining,
            percentage,
            currentStreak,
            avgDaily,
            favMeal
        };
    }

    checkAchievements() {
        const totals = this.calculateTotals();
        
        // First meal
        if (this.meals.length > 0) {
            this.achievements.firstMeal.unlocked = true;
        }
        
        // Variety master
        const categories = new Set(this.meals.map(m => m.category));
        if (categories.size >= 4) {
            this.achievements.variety.unlocked = true;
        }
        
        // Photo pro
        const mealsWithPhoto = this.meals.filter(m => m.photo).length;
        if (mealsWithPhoto >= 10) {
            this.achievements.photoPro.unlocked = true;
        }
        
        // Early bird
        const breakfastCount = this.meals.filter(m => m.category === 'Breakfast').length;
        if (breakfastCount >= 5) {
            this.achievements.earlyBird.unlocked = true;
        }
        
        // Night owl
        const dinnerCount = this.meals.filter(m => m.category === 'Dinner').length;
        if (dinnerCount >= 5) {
            this.achievements.nightOwl.unlocked = true;
        }
        
        this.saveToStorage();
    }

    render() {
        this.renderMealList();
        this.updateSummary();
        this.renderWaterTracker();
        this.renderExercises();
        this.drawChart();
        this.renderAchievements();
    }

    renderMealList() {
        const list = document.getElementById('mealList');
        const filteredMeals = this.getFilteredMeals();
        
        if (filteredMeals.length === 0) {
            list.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--text-light);">No meals logged today</div>';
            return;
        }

        const fragment = document.createDocumentFragment();
        
        filteredMeals.forEach((meal) => {
            const originalIndex = this.meals.findIndex(m => m.id === meal.id);
            const div = document.createElement('div');
            div.className = 'meal-item';
            
            div.innerHTML = `
                <div style="display: flex; gap: 15px; align-items: center;">
                    ${meal.photo ? 
                        `<img src="${meal.photo}" class="meal-photo" onclick="tracker.viewPhoto('${meal.photo}')">` : 
                        '<div class="meal-photo" style="background: var(--border); display: flex; align-items: center; justify-content: center;">📸</div>'
                    }
                    <div class="meal-info">
                        <span class="meal-name">${this.escapeHtml(meal.name)}</span>
                        <span class="meal-category">${meal.category}</span>
                        <span class="meal-calories">${meal.calories} cal</span>
                        <div class="meal-macros">
                            <span>🥩 ${meal.protein || 0}g</span>
                            <span>🍚 ${meal.carbs || 0}g</span>
                            <span>🥑 ${meal.fat || 0}g</span>
                        </div>
                    </div>
                </div>
                <div class="meal-actions">
                    <button class="action-btn" onclick="tracker.editMeal(${originalIndex})" title="Edit">✏️</button>
                    <button class="action-btn" onclick="tracker.deleteMeal(${originalIndex})" title="Delete">❌</button>
                </div>
            `;
            
            fragment.appendChild(div);
        });
        
        list.innerHTML = '';
        list.appendChild(fragment);
    }

    renderWaterTracker() {
        const container = document.getElementById('waterCups');
        container.innerHTML = '';
        
        for (let i = 0; i < this.waterGoal; i++) {
            const cup = document.createElement('div');
            cup.className = `water-cup ${i < this.waterIntake ? 'filled' : ''}`;
            cup.onclick = () => {
                if (i < this.waterIntake) {
                    this.waterIntake = i;
                } else {
                    this.waterIntake = i + 1;
                }
                this.saveToStorage();
                this.renderWaterTracker();
                this.checkAchievements();
            };
            container.appendChild(cup);
        }
        
        document.getElementById('waterCount').textContent = this.waterIntake;
        document.getElementById('waterTotal').textContent = (this.waterIntake * 250) + 'ml';
    }

    renderExercises() {
        const list = document.getElementById('exerciseList');
        const today = new Date().toLocaleDateString();
        const todayExercises = this.exercises.filter(e => e.date === today);
        
        if (todayExercises.length === 0) {
            list.innerHTML = '<div style="text-align: center; padding: 20px; color: var(--text-light);">No exercises today</div>';
            return;
        }

        list.innerHTML = todayExercises.map((exercise) => `
            <div class="exercise-item">
                <div class="exercise-info">
                    <h4>${exercise.name}</h4>
                    <div class="exercise-meta">
                        <span>⏱️ ${exercise.minutes} min</span>
                        <span class="calories-burned">🔥 -${exercise.calories} cal</span>
                    </div>
                </div>
                <button class="action-btn" onclick="tracker.deleteExercise(${this.exercises.findIndex(e => e.id === exercise.id)})">❌</button>
            </div>
        `).join('');
    }

    updateSummary() {
        const stats = this.calculateStats();
        
        document.getElementById('total').textContent = stats.totals.calories;
        document.getElementById('goal').textContent = this.goal;
        document.getElementById('remain').textContent = stats.remaining;
        document.getElementById('percentage').textContent = stats.percentage + '%';
        document.getElementById('progressText').textContent = stats.percentage + '%';
        
        document.getElementById('proteinProgress').textContent = stats.totals.protein + 'g';
        document.getElementById('carbsProgress').textContent = stats.totals.carbs + 'g';
        document.getElementById('fatProgress').textContent = stats.totals.fat + 'g';
        
        document.getElementById('avgDaily').textContent = stats.avgDaily;
        document.getElementById('bestStreak').textContent = this.bestStreak;
        document.getElementById('totalMeals').textContent = this.meals.length;
        document.getElementById('favMeal').textContent = stats.favMeal.length > 10 ? stats.favMeal.substring(0, 10) + '...' : stats.favMeal;
        
        const bar = document.getElementById('bar');
        bar.style.width = stats.percentage + '%';
    }

    drawChart() {
        const ctx = document.getElementById('chart').getContext('2d');
        const chartType = document.getElementById('chartType').value;
        const range = parseInt(document.getElementById('chartRange').value);
        
        if (this.chart) this.chart.destroy();

        const now = new Date();
        const dates = [];
        for (let i = range - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            dates.push(date.toLocaleDateString());
        }

        if (chartType === 'doughnut') {
            // Category distribution
            const categories = {};
            this.meals.forEach(m => {
                categories[m.category] = (categories[m.category] || 0) + m.calories;
            });

            this.chart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(categories),
                    datasets: [{
                        data: Object.values(categories),
                        backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: this.dark ? '#f1f5f9' : '#1e293b' }
                        }
                    }
                }
            });
        } else if (chartType === 'radar') {
            // Macro balance
            const totals = this.meals.reduce((acc, m) => ({
                protein: acc.protein + (m.protein || 0),
                carbs: acc.carbs + (m.carbs || 0),
                fat: acc.fat + (m.fat || 0)
            }), { protein: 0, carbs: 0, fat: 0 });

            this.chart = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: ['Protein', 'Carbs', 'Fat'],
                    datasets: [{
                        label: 'Macros (g)',
                        data: [totals.protein, totals.carbs, totals.fat],
                        backgroundColor: 'rgba(99, 102, 241, 0.2)',
                        borderColor: '#6366f1',
                        pointBackgroundColor: '#6366f1'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        r: {
                            grid: { color: this.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' },
                            pointLabels: { color: this.dark ? '#f1f5f9' : '#1e293b' }
                        }
                    }
                }
            });
        } else {
            // Time series data
            const caloriesByDate = {};
            dates.forEach(date => caloriesByDate[date] = 0);
            
            this.meals.forEach(meal => {
                if (caloriesByDate.hasOwnProperty(meal.date)) {
                    caloriesByDate[meal.date] += meal.calories;
                }
            });

            this.chart = new Chart(ctx, {
                type: chartType,
                data: {
                    labels: dates,
                    datasets: [{
                        label: 'Calories',
                        data: dates.map(d => caloriesByDate[d]),
                        backgroundColor: chartType === 'bar' ? '#6366f1' : 'rgba(99, 102, 241, 0.2)',
                        borderColor: '#6366f1',
                        tension: 0.4,
                        fill: chartType === 'line'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: this.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' },
                            ticks: { color: this.dark ? '#f1f5f9' : '#1e293b' }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { 
                                color: this.dark ? '#f1f5f9' : '#1e293b',
                                maxRotation: 45
                            }
                        }
                    }
                }
            });
        }
    }

    renderAchievements() {
        const container = document.getElementById('achievementsList');
        if (!container) return;
        
        container.innerHTML = Object.values(this.achievements).map(a => `
            <div class="achievement ${a.unlocked ? 'unlocked' : ''}">
                <div class="achievement-icon">${a.icon}</div>
                <h4>${a.name}</h4>
                <p style="font-size: 0.8rem; color: var(--text-light);">${a.description}</p>
            </div>
        `).join('');
    }

    showAchievements() {
        this.renderAchievements();
        document.getElementById('achievementsModal').classList.add('active');
    }

    showRecipes() {
        const recipes = [
            { name: 'Protein Oatmeal', calories: 350, protein: 20, carbs: 45, fat: 10, image: '🥣' },
            { name: 'Grilled Chicken Salad', calories: 400, protein: 35, carbs: 15, fat: 12, image: '🥗' },
            { name: 'Salmon with Veggies', calories: 450, protein: 40, carbs: 20, fat: 18, image: '🐟' },
            { name: 'Protein Smoothie', calories: 300, protein: 25, carbs: 35, fat: 8, image: '🥤' },
            { name: 'Quinoa Bowl', calories: 380, protein: 15, carbs: 50, fat: 12, image: '🍚' },
            { name: 'Greek Yogurt Parfait', calories: 280, protein: 20, carbs: 30, fat: 8, image: '🍨' }
        ];

        const container = document.getElementById('recipesList');
        container.innerHTML = recipes.map(r => `
            <div class="recipe-card" onclick="tracker.addRecipeToMeal('${r.name}', ${r.calories}, ${r.protein}, ${r.carbs}, ${r.fat})">
                <div class="recipe-image" style="background: var(--gradient); display: flex; align-items: center; justify-content: center; font-size: 3rem;">
                    ${r.image}
                </div>
                <h4 class="recipe-title">${r.name}</h4>
                <div class="recipe-meta">
                    <span>🔥 ${r.calories} cal</span>
                    <span>🥩 ${r.protein}g</span>
                </div>
            </div>
        `).join('');

        document.getElementById('recipesModal').classList.add('active');
    }

    addRecipeToMeal(name, calories, protein, carbs, fat) {
        document.getElementById('food').value = name;
        document.getElementById('calories').value = calories;
        document.getElementById('protein').value = protein;
        document.getElementById('carbs').value = carbs;
        document.getElementById('fat').value = fat;
        
        this.closeModal();
        this.showToast('Recipe loaded! Add meal to confirm');
    }

    viewPhoto(photoSrc) {
        document.getElementById('fullSizePhoto').src = photoSrc;
        document.getElementById('photoModal').classList.add('active');
    }

    closeModal() {
        document.querySelectorAll('.modal').forEach(m => m.classList.remove('active'));
    }

    generateReport() {
        const stats = this.calculateStats();
        const totalCalories = this.meals.reduce((sum, m) => sum + m.calories, 0);
        const avgPerMeal = this.meals.length > 0 ? Math.round(totalCalories / this.meals.length) : 0;
        
        const report = `
            📊 Nutrition Report
            ════════════════════
            
            📅 Period: All Time
            
            📈 Overview:
            • Total Meals: ${this.meals.length}
            • Total Calories: ${totalCalories}
            • Average per Meal: ${avgPerMeal}
            • Current Streak: ${this.streak} days
            • Best Streak: ${this.bestStreak} days
            
            💧 Water:
            • Today's Intake: ${this.waterIntake}/8 cups
            
            🏆 Achievements:
            ${Object.values(this.achievements).filter(a => a.unlocked).length}/${Object.keys(this.achievements).length} Unlocked
            
            Generated: ${new Date().toLocaleString()}
        `;
        
        // Create download
        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `nutrition-report-${new Date().toISOString().split('T')[0]}.txt`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showToast('Report generated!');
    }

    shareProgress() {
        const stats = this.calculateStats();
        const text = `🍎 My Progress Today:\n` +
            `• Calories: ${stats.totals.calories}/${this.goal}\n` +
            `• Water: ${this.waterIntake}/8 cups\n` +
            `• Streak: ${this.streak} days\n` +
            `• Meals: ${stats.totals.count}\n` +
            `#MealTracker #Fitness #Health`;
        
        if (navigator.share) {
            navigator.share({
                title: 'My Meal Tracker Progress',
                text: text,
            }).catch(() => {
                this.copyToClipboard(text);
            });
        } else {
            this.copyToClipboard(text);
        }
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showToast('Copied to clipboard!');
        });
    }

    clearFilters() {
        document.getElementById('search').value = '';
        document.getElementById('categoryFilter').value = '';
        this.render();
    }

    exportData() {
        const data = {
            meals: this.meals,
            exercises: this.exercises,
            waterIntake: this.waterIntake,
            goal: this.goal,
            achievements: this.achievements,
            bestStreak: this.bestStreak,
            exportDate: new Date().toISOString()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `meal-tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showToast('Data exported!');
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.meals) this.meals = data.meals;
                if (data.exercises) this.exercises = data.exercises;
                if (data.waterIntake) this.waterIntake = data.waterIntake;
                if (data.goal) this.goal = data.goal;
                if (data.achievements) this.achievements = data.achievements;
                if (data.bestStreak) this.bestStreak = data.bestStreak;
                
                this.saveToStorage();
                this.render();
                this.showToast('Data imported!');
            } catch (error) {
                this.showToast('Invalid file format', 'error');
            }
            
            event.target.value = '';
        };
        
        reader.readAsText(file);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.style.borderLeftColor = type === 'success' ? '#10b981' : '#ef4444';
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => toast.remove(), 3000);
    }
}

// Initialize tracker when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.tracker = new MealTracker();
});