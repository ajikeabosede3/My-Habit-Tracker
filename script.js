document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    let habits = JSON.parse(localStorage.getItem('habits')) || [];
    let history = JSON.parse(localStorage.getItem('history')) || {}; // { "YYYY-MM-DD": { "habitId": true } }
    let currentView = 'view-daily';

    const saveDetails = () => {
        localStorage.setItem('habits', JSON.stringify(habits));
        localStorage.setItem('history', JSON.stringify(history));
    };

    const getTodayDateStr = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    }

    const todayStr = getTodayDateStr();

    // --- DOM Elements ---
    const appContainer = document.getElementById('app-container');
    const views = document.querySelectorAll('.view');
    const navItems = document.querySelectorAll('.nav-item');
    const dailyList = document.getElementById('daily-habits-list');
    const allHabitsList = document.getElementById('all-habits-list');
    const dateDisplay = document.getElementById('date-display');

    // Modal & Forms
    const modalAdd = document.getElementById('modal-add-habit');
    const btnFab = document.getElementById('fab-add');
    const btnAddView = document.getElementById('btn-add-habit-view'); // Plus btn in Habits view
    const btnCancelAdd = document.getElementById('btn-cancel-add');
    const formAddHabit = document.getElementById('form-add-habit');

    // Stats
    const streakDisplay = document.getElementById('streak-count');
    const completionDisplay = document.getElementById('completion-rate');

    // --- Install Logic ---
    let deferredPrompt;
    const btnInstall = document.getElementById('btn-install');

    window.addEventListener('beforeinstallprompt', (e) => {
        // Prevent Chrome 67 and earlier from automatically showing the prompt
        e.preventDefault();
        // Stash the event so it can be triggered later.
        deferredPrompt = e;
        // Update UI to notify the user they can add to home screen
        btnInstall.style.display = 'block';
    });

    btnInstall.addEventListener('click', (e) => {
        // Hide our user interface that shows our A2HS button
        btnInstall.style.display = 'none';
        // Show the prompt
        deferredPrompt.prompt();
        // Wait for the user to respond to the prompt
        deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                console.log('User accepted the A2HS prompt');
            } else {
                console.log('User dismissed the A2HS prompt');
            }
            deferredPrompt = null;
        });
    });

    // --- Initialization ---
    dateDisplay.textContent = new Date().toDateString();

    // --- Navigation Logic ---
    const switchView = (targetId) => {
        views.forEach(view => {
            view.classList.remove('active-view');
            if (view.id === targetId) {
                view.classList.add('active-view');
            }
        });
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.target === targetId) {
                item.classList.add('active');
            }
        });
        currentView = targetId;

        if (targetId === 'view-daily') renderDailyView();
        if (targetId === 'view-habits') renderHabitsView();
        if (targetId === 'view-progress') renderProgressView();
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            switchView(item.dataset.target);
        });
    });

    // --- Add Habit Logic ---
    const openModal = () => {
        modalAdd.classList.remove('hidden');
        document.getElementById('habit-name').focus();
    };

    const closeModal = () => {
        modalAdd.classList.add('hidden');
        formAddHabit.reset();
    };

    btnFab.addEventListener('click', openModal);
    if (btnAddView) btnAddView.addEventListener('click', openModal);
    btnCancelAdd.addEventListener('click', closeModal);

    formAddHabit.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('habit-name').value;
        const days = Array.from(document.querySelectorAll('input[name="day"]:checked')).map(cb => cb.value);

        const newHabit = {
            id: Date.now().toString(),
            name,
            days,
            created: todayStr
        };

        habits.push(newHabit);
        saveDetails();
        closeModal();

        // Refresh current view
        if (currentView === 'view-daily') renderDailyView();
        else renderHabitsView();

        // Switch to daily if added
        // switchView('view-daily');
    });

    // --- Rendering Logic ---

    // 1. Daily View
    /*
        history = {
            "2023-10-27": {
                "1698421000000": true // completed
            }
        }
    */
    const toggleHabit = (id) => {
        if (!history[todayStr]) history[todayStr] = {};

        if (history[todayStr][id]) {
            delete history[todayStr][id];
        } else {
            history[todayStr][id] = true;
        }
        saveDetails();
        renderDailyView();
    };

    const renderDailyView = () => {
        dailyList.innerHTML = '';
        const todayDay = new Date().toLocaleDateString('en-US', { weekday: 'short' }); // Mon, Tue...

        const todaysHabits = habits.filter(h => h.days.includes(todayDay));

        if (todaysHabits.length === 0) {
            dailyList.innerHTML = '<div class="empty-state"><p>No habits scheduled for today.</p></div>';
            return;
        }

        todaysHabits.forEach(habit => {
            const isCompleted = history[todayStr] && history[todayStr][habit.id];

            const card = document.createElement('div');
            card.className = 'habit-card';
            card.innerHTML = `
                <div class="habit-info">
                    <h3>${habit.name}</h3>
                    <p>Tap to complete</p>
                </div>
                <div class="checkbox ${isCompleted ? 'checked' : ''}" data-id="${habit.id}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
            `;

            card.addEventListener('click', () => toggleHabit(habit.id));
            dailyList.appendChild(card);
        });
    };

    // 2. Habits List (Management)
    const deleteHabit = (id) => {
        if (confirm('Delete this habit?')) {
            habits = habits.filter(h => h.id !== id);
            saveDetails();
            renderHabitsView();
        }
    };

    const renderHabitsView = () => {
        allHabitsList.innerHTML = '';
        if (habits.length === 0) {
            allHabitsList.innerHTML = '<div class="empty-state"><p>You haven\'t added any habits yet.</p></div>';
            return;
        }

        habits.forEach(habit => {
            const card = document.createElement('div');
            card.className = 'habit-card';
            card.innerHTML = `
                <div class="habit-info">
                    <h3>${habit.name}</h3>
                    <p>${habit.days.join(', ')}</p>
                </div>
                <button class="icon-btn delete-btn" style="border:none;background:none;color:#ff5252;cursor:pointer;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            `;

            card.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteHabit(habit.id);
            });

            allHabitsList.appendChild(card);
        });
    };

    // 3. Progress Logic
    const renderProgressView = () => {
        // Calculate total completions
        let totalCompleted = 0;
        let totalPossible = 0; // Rough estimate or precise based on creation date

        // Simple Streak: check consecutive days backwards from today for ANY habit completion? 
        // Or specific streak? Let's do "Global Streak" = days in a row with at least 1 habit done.

        // Check today
        let currentStreak = 0;
        let checkDate = new Date();

        // Check if ANY habit done today
        // Loop backwards
        for (let i = 0; i < 365; i++) { // Check last year max
            const dateKey = checkDate.toISOString().split('T')[0];
            if (history[dateKey] && Object.keys(history[dateKey]).length > 0) {
                currentStreak++;
            } else {
                // If it's today and we haven't done anything yet, don't break streak from yesterday immediately?
                // Standard logic: if yesterday was skipped, streak is 0. 
                // If today is 0 but Yesterday was 1, streak is active but pending today. 
                // We'll simplify: strictly days with data.
                if (dateKey !== todayStr) break;
            }
            checkDate.setDate(checkDate.getDate() - 1);
        }

        // Completion Rate (All time)
        // Count entries in history vs total habits count * days? Too complex for quick JS.
        // Let's count Total Completed Items
        Object.values(history).forEach(dayRecord => {
            totalCompleted += Object.keys(dayRecord).length;
        });

        streakDisplay.textContent = `${currentStreak} Days`;
        completionDisplay.textContent = `${totalCompleted} Total`;
        // changed completion rate label context dynamically or just simple stats
    };

    // --- Swipe Gestures ---
    let touchStartX = 0;
    let touchEndX = 0;
    const minSwipeDistance = 50;

    appContainer.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    appContainer.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });

    const handleSwipe = () => {
        const distance = touchEndX - touchStartX;

        if (Math.abs(distance) < minSwipeDistance) return;

        // Left Swipe (Next View)
        if (distance < 0) {
            if (currentView === 'view-daily') switchView('view-habits');
            else if (currentView === 'view-habits') switchView('view-progress');
        }

        // Right Swipe (Prev View)
        if (distance > 0) {
            if (currentView === 'view-progress') switchView('view-habits');
            else if (currentView === 'view-habits') switchView('view-daily');
        }
    };

    // Initial Render
    renderDailyView();

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW Registered'))
            .catch(err => console.log('SW Failed', err));
    }
});
