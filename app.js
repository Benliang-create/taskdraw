// TaskDraw - 抽卡做事，ADHD友好的任务管理
// Inspired by Balatro's juicy feedback

class SoundFX {
    constructor() {
        this.ctx = null;
        this.enabled = true;
    }
    
    init() {
        if (this.ctx) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch(e) {
            this.enabled = false;
        }
    }
    
    play(type) {
        if (!this.enabled || !this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        switch(type) {
            case 'flip':
                osc.frequency.setValueAtTime(800, now);
                osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.15);
                break;
                
            case 'select':
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(900, now + 0.08);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.1);
                break;
                
            case 'complete':
                // Ding! 两个音叠加
                const osc2 = this.ctx.createOscillator();
                const gain2 = this.ctx.createGain();
                osc2.connect(gain2);
                gain2.connect(this.ctx.destination);
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, now);
                osc.frequency.setValueAtTime(1108, now + 0.1);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
                
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(1320, now + 0.1);
                gain2.gain.setValueAtTime(0, now);
                gain2.gain.setValueAtTime(0.15, now + 0.1);
                gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
                
                osc.start(now);
                osc.stop(now + 0.5);
                osc2.start(now);
                osc2.stop(now + 0.5);
                break;
                
            case 'superComplete':
                // 更欢快的完成音
                [0, 0.1, 0.2, 0.3].forEach((delay, i) => {
                    const o = this.ctx.createOscillator();
                    const g = this.ctx.createGain();
                    o.connect(g);
                    g.connect(this.ctx.destination);
                    o.type = 'sine';
                    o.frequency.setValueAtTime([523, 659, 784, 1047][i], now + delay);
                    g.gain.setValueAtTime(0.15, now + delay);
                    g.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.2);
                    o.start(now + delay);
                    o.stop(now + delay + 0.2);
                });
                break;
                
            case 'shuffle':
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.setValueAtTime(300, now + 0.05);
                osc.frequency.setValueAtTime(250, now + 0.1);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.15);
                break;
                
            case 'add':
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
                osc.start(now);
                osc.stop(now + 0.12);
                break;
        }
    }
}

class TaskDrawApp {
    constructor() {
        this.tasks = [];
        this.currentTask = null;
        this.currentTaskType = 'normal';
        this.todayCompleted = [];
        this.streak = 0;
        this.rerollsLeft = 3;
        this.lastCompletedDate = null;
        this.pendingTask = null;
        this.pendingTaskType = 'normal';
        
        this.sound = new SoundFX();
        
        // 特殊卡牌定义
        this.specialCards = [
            { type: 'rest', title: '🧘 休息5分钟', desc: '你获得了一张休息卡！放松一下吧', effect: 'rest' },
            { type: 'skip', title: '⏭️ 免费跳过', desc: '可以跳过下一张不想做的任务', effect: 'skip' },
            { type: 'double', title: '✨ 双倍能量', desc: '下一个完成的任务算2次！', effect: 'double' },
            { type: 'mini', title: '🎯 迷你任务', desc: '做一个2分钟内能完成的小事', effect: 'mini' },
            { type: 'water', title: '💧 喝杯水', desc: '休息一下，喝杯水再继续', effect: 'water' },
            { type: 'stretch', title: '🙆 伸展一下', desc: '站起来活动30秒', effect: 'stretch' }
        ];
        
        // 随机鼓励语 - 更多样化
        this.encouragements = [
            '太棒了！🎉',
            '又搞定一个！💪',
            '你在发光 ✨',
            '继续保持！🔥',
            '厉害！🚀',
            'Nice!',
            '稳！',
            '冲！',
            '漂亮！',
            '搞定！👏',
            '就是这样！',
            'ADHD? 不存在的 😎',
            '你真的很棒 🌟',
            '一步一步来 🏃',
            '今天的你很努力！',
            '这波可以！',
            'GG! 🎮',
            '无敌！',
            '起飞！✈️',
            'Boom! 💥',
            '赢麻了！',
            '绝绝子！',
            'yyds!',
            '秒了 ⚡',
            '拿下！🏆',
            '你行的！',
            '又近了一步',
            '积少成多 📈',
            '这就对了！',
            '做到了！'
        ];
        
        // 彩蛋鼓励语（低概率触发）
        this.easterEggMessages = [
            { emoji: '🦄', text: '传说中的独角兽出现了！' },
            { emoji: '🌈', text: '彩虹降临！运气爆棚！' },
            { emoji: '🎰', text: 'JACKPOT!' },
            { emoji: '👑', text: '今日最佳！' },
            { emoji: '🔮', text: '命运女神眷顾你！' },
            { emoji: '🐉', text: '神龙附体！' },
            { emoji: '💎', text: '稀有成就解锁！' },
            { emoji: '🏅', text: '金牌表现！' }
        ];
        
        this.doubleActive = false;
        this.skipAvailable = false;
        
        this.loadData();
        this.initElements();
        this.bindEvents();
        this.render();
    }
    
    initElements() {
        this.views = {
            main: document.getElementById('main-view'),
            archive: document.getElementById('archive-view'),
            spread: document.getElementById('spread-view'),
            result: document.getElementById('result-view'),
            manage: document.getElementById('manage-view'),
            celebrate: document.getElementById('celebrate-view')
        };
        
        this.els = {
            archive: document.getElementById('archive'),
            archiveCount: document.getElementById('archive-count'),
            currentTask: document.getElementById('current-task'),
            currentTaskContent: document.getElementById('current-task-content'),
            completeBtn: document.getElementById('complete-btn'),
            deckArea: document.getElementById('deck-area'),
            deck: document.getElementById('deck'),
            deckCards: document.getElementById('deck-cards'),
            deckCount: document.getElementById('deck-count'),
            taskInput: document.getElementById('new-task-input'),
            addBtn: document.getElementById('add-task-btn'),
            manageBtn: document.getElementById('manage-btn'),
            archiveBack: document.getElementById('archive-back'),
            archiveClear: document.getElementById('archive-clear'),
            archiveList: document.getElementById('archive-list'),
            cardsSpread: document.getElementById('cards-spread'),
            backToMain: document.getElementById('back-to-main'),
            resultCard: document.getElementById('result-card'),
            resultTask: document.getElementById('result-task'),
            resultDesc: document.getElementById('result-desc'),
            acceptBtn: document.getElementById('accept-btn'),
            rerollBtn: document.getElementById('reroll-btn'),
            rerollLeft: document.getElementById('reroll-left'),
            backBtn: document.getElementById('back-btn'),
            taskList: document.getElementById('task-list'),
            celebrateEmoji: document.getElementById('celebrate-emoji'),
            celebrateText: document.getElementById('celebrate-text'),
            celebrateContainer: document.querySelector('.celebrate-container'),
            continueBtn: document.getElementById('continue-btn'),
            flyingContainer: document.getElementById('flying-cards-container')
        };
    }
    
    bindEvents() {
        // 初始化音效（需要用户交互）
        const initSound = () => {
            this.sound.init();
            document.removeEventListener('click', initSound);
        };
        document.addEventListener('click', initSound);
        
        this.els.addBtn.onclick = () => this.addTask();
        this.els.taskInput.onkeypress = (e) => e.key === 'Enter' && this.addTask();
        this.els.deck.onclick = () => this.openDeck();
        this.els.completeBtn.onclick = () => this.completeTask();
        this.els.manageBtn.onclick = () => this.showView('manage');
        this.els.archive.onclick = () => this.showView('archive');
        this.els.archiveBack.onclick = () => this.showView('main');
        this.els.archiveClear.onclick = () => this.clearArchive();
        this.els.backToMain.onclick = () => this.showView('main');
        this.els.acceptBtn.onclick = () => this.acceptTask();
        this.els.rerollBtn.onclick = () => this.reroll();
        this.els.backBtn.onclick = () => this.showView('main');
        this.els.continueBtn.onclick = () => this.showView('main');
    }
    
    showView(name) {
        Object.values(this.views).forEach(v => v.classList.remove('active'));
        this.views[name].classList.add('active');
        
        if (name === 'manage') this.renderTaskList();
        if (name === 'archive') this.renderArchive();
        if (name === 'main') {
            this.render();
            this.els.resultCard.classList.remove('flipped');
        }
    }
    
    render() {
        this.checkNewDay();
        
        this.els.archiveCount.textContent = this.todayCompleted.length;
        this.els.deckCount.textContent = this.tasks.length;
        
        this.renderDeck();
        
        this.els.rerollLeft.textContent = this.rerollsLeft + (this.skipAvailable ? '+1' : '');
        
        if (this.currentTask) {
            this.els.currentTask.classList.add('active');
            this.els.currentTaskContent.textContent = this.currentTask;
            if (this.currentTaskType === 'special') {
                this.els.completeBtn.textContent = '✅ 好了';
            } else {
                this.els.completeBtn.textContent = this.doubleActive ? '✅ 完成 (x2)' : '✅ 完成';
            }
            this.els.deckArea.style.display = 'none';
        } else {
            this.els.currentTask.classList.remove('active');
            this.els.deckArea.style.display = 'flex';
        }
        
        if (this.tasks.length === 0) {
            this.els.deck.classList.add('empty');
        } else {
            this.els.deck.classList.remove('empty');
        }
    }
    
    renderDeck() {
        this.els.deckCards.innerHTML = '';
        const count = Math.min(this.tasks.length, 3);
        for (let i = 0; i < count; i++) {
            const card = document.createElement('div');
            card.className = 'deck-card';
            this.els.deckCards.appendChild(card);
        }
    }
    
    renderArchive() {
        if (this.todayCompleted.length === 0) {
            this.els.archiveList.innerHTML = '<div class="archive-empty">今天还没有完成任务</div>';
            return;
        }
        
        this.els.archiveList.innerHTML = this.todayCompleted.map(task => `
            <div class="archive-item">
                <span class="archive-item-icon">✓</span>
                <span class="archive-item-text">${this.esc(task)}</span>
            </div>
        `).join('');
    }
    
    clearArchive() {
        if (this.todayCompleted.length === 0) return;
        this.todayCompleted = [];
        this.save();
        this.renderArchive();
        this.els.archiveCount.textContent = 0;
    }
    
    checkNewDay() {
        const today = new Date().toDateString();
        if (this.lastCompletedDate && this.lastCompletedDate !== today) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            if (this.lastCompletedDate !== yesterday.toDateString()) {
                this.streak = 0;
            }
            this.todayCompleted = [];
            this.rerollsLeft = 3;
            this.skipAvailable = false;
            this.doubleActive = false;
            this.save();
        }
    }
    
    addTask() {
        const text = this.els.taskInput.value.trim();
        if (!text) return;
        
        this.tasks.push(text);
        this.els.taskInput.value = '';
        this.sound.play('add');
        this.animateCardToDeck();
        this.save();
    }
    
    animateCardToDeck() {
        const inputRect = this.els.taskInput.getBoundingClientRect();
        const deckRect = this.els.deck.getBoundingClientRect();
        
        const card = document.createElement('div');
        card.className = 'flying-card';
        card.style.left = inputRect.left + 'px';
        card.style.top = inputRect.top + 'px';
        this.els.flyingContainer.appendChild(card);
        
        requestAnimationFrame(() => {
            card.style.left = (deckRect.left + deckRect.width/2 - 25) + 'px';
            card.style.top = (deckRect.top + deckRect.height/2 - 36) + 'px';
            card.style.transform = 'scale(0.8) rotate(5deg)';
        });
        
        setTimeout(() => {
            card.remove();
            this.render();
        }, 500);
    }
    
    openDeck() {
        if (this.tasks.length === 0) return;
        
        // 洗牌动画
        this.els.deck.classList.add('shuffling');
        this.sound.play('shuffle');
        
        setTimeout(() => {
            this.sound.play('shuffle');
        }, 100);
        
        setTimeout(() => {
            this.els.deck.classList.remove('shuffling');
            this.showView('spread');
            this.renderSpreadCards();
        }, 400);
    }
    
    renderSpreadCards() {
        this.els.cardsSpread.innerHTML = '';
        const num = Math.min(5, this.tasks.length);
        
        for (let i = 0; i < num; i++) {
            const card = document.createElement('div');
            card.className = 'spread-card';
            card.textContent = '✦';
            card.onclick = () => {
                this.sound.play('select');
                this.pickCard();
            };
            this.els.cardsSpread.appendChild(card);
            
            setTimeout(() => card.classList.add('show'), 80 + i * 80);
        }
    }
    
    pickCard() {
        const isSpecial = Math.random() < 0.15;
        
        if (isSpecial) {
            const special = this.specialCards[Math.floor(Math.random() * this.specialCards.length)];
            this.pendingTask = special.title;
            this.pendingTaskType = 'special';
            this.pendingSpecialCard = special;
            
            this.showView('result');
            this.els.resultTask.textContent = special.title;
            this.els.resultDesc.textContent = special.desc;
            this.els.resultDesc.style.display = 'block';
            this.els.resultCard.classList.add('special');
        } else {
            this.pendingTask = this.tasks[Math.floor(Math.random() * this.tasks.length)];
            this.pendingTaskType = 'normal';
            this.pendingSpecialCard = null;
            
            this.showView('result');
            this.els.resultTask.textContent = this.pendingTask;
            this.els.resultDesc.style.display = 'none';
            this.els.resultCard.classList.remove('special');
        }
        
        setTimeout(() => {
            this.els.resultCard.classList.add('flipped');
            this.sound.play('flip');
        }, 100);
    }
    
    acceptTask() {
        this.currentTask = this.pendingTask;
        this.currentTaskType = this.pendingTaskType;
        
        if (this.pendingSpecialCard) {
            const effect = this.pendingSpecialCard.effect;
            if (effect === 'skip') {
                this.skipAvailable = true;
            } else if (effect === 'double') {
                this.doubleActive = true;
            }
        }
        
        this.pendingTask = null;
        this.pendingSpecialCard = null;
        this.els.resultCard.classList.remove('flipped');
        this.els.resultCard.classList.remove('special');
        this.showView('main');
        this.save();
    }
    
    reroll() {
        if (this.skipAvailable) {
            this.skipAvailable = false;
        } else if (this.rerollsLeft <= 0) {
            return;
        } else {
            this.rerollsLeft--;
        }
        
        this.els.resultCard.classList.remove('flipped');
        this.els.resultCard.classList.remove('special');
        
        setTimeout(() => {
            this.pickCard();
        }, 350);
        
        this.save();
    }
    
    completeTask() {
        if (!this.currentTask) return;
        
        const completedTask = this.currentTask;
        const wasSpecial = this.currentTaskType === 'special';
        const wasDouble = this.doubleActive && !wasSpecial;
        
        this.currentTask = null;
        this.currentTaskType = 'normal';
        
        if (!wasSpecial) {
            const taskIndex = this.tasks.indexOf(completedTask);
            if (taskIndex > -1) {
                this.tasks.splice(taskIndex, 1);
            }
            
            this.todayCompleted.push(completedTask);
            if (wasDouble) {
                this.todayCompleted.push(completedTask + ' (x2)');
                this.doubleActive = false;
            }
        }
        
        this.lastCompletedDate = new Date().toDateString();
        if (this.todayCompleted.length === 1) this.streak++;
        
        this.save();
        this.showCelebration(wasSpecial);
        this.animateToArchive(completedTask);
    }
    
    showCelebration(wasSpecial) {
        // 8% 概率触发彩蛋
        const isEasterEgg = Math.random() < 0.08;
        
        if (isEasterEgg) {
            const egg = this.easterEggMessages[Math.floor(Math.random() * this.easterEggMessages.length)];
            this.els.celebrateEmoji.textContent = egg.emoji;
            this.els.celebrateText.textContent = egg.text;
            this.els.celebrateContainer.classList.add('super');
            this.sound.play('superComplete');
            this.screenFlash();
            this.superConfetti();
        } else {
            const msg = this.encouragements[Math.floor(Math.random() * this.encouragements.length)];
            this.els.celebrateText.textContent = msg;
            
            const emojis = wasSpecial ? ['🌟', '✨', '💫', '🎁'] : ['🎉', '🎊', '💪', '🚀', '⭐', '🔥', '✅', '🙌'];
            this.els.celebrateEmoji.textContent = emojis[Math.floor(Math.random() * emojis.length)];
            this.els.celebrateContainer.classList.remove('super');
            this.sound.play('complete');
            this.confetti();
        }
        
        this.showView('celebrate');
        
        if (navigator.vibrate) {
            navigator.vibrate(isEasterEgg ? [100, 50, 100, 50, 100] : [100, 50, 100]);
        }
    }
    
    screenFlash() {
        const flash = document.createElement('div');
        flash.className = 'screen-flash';
        document.body.appendChild(flash);
        setTimeout(() => flash.remove(), 300);
    }
    
    confetti() {
        const colors = ['#fbbf24', '#6366f1', '#ec4899', '#10b981', '#f43f5e', '#8b5cf6'];
        const shapes = ['square', 'circle'];
        
        for (let i = 0; i < 40; i++) {
            setTimeout(() => {
                const el = document.createElement('div');
                el.className = 'confetti ' + shapes[Math.floor(Math.random() * shapes.length)];
                el.style.left = Math.random() * 100 + 'vw';
                el.style.background = colors[Math.floor(Math.random() * colors.length)];
                el.style.animationDuration = (2 + Math.random() * 2) + 's';
                document.body.appendChild(el);
                setTimeout(() => el.remove(), 4000);
            }, i * 25);
        }
    }
    
    superConfetti() {
        const colors = ['#fbbf24', '#6366f1', '#ec4899', '#10b981', '#f43f5e', '#8b5cf6', '#fff'];
        const shapes = ['square', 'circle', 'star'];
        
        for (let i = 0; i < 80; i++) {
            setTimeout(() => {
                const el = document.createElement('div');
                const shape = shapes[Math.floor(Math.random() * shapes.length)];
                el.className = 'confetti ' + shape;
                el.style.left = Math.random() * 100 + 'vw';
                if (shape !== 'star') {
                    el.style.background = colors[Math.floor(Math.random() * colors.length)];
                } else {
                    el.style.setProperty('--confetti-color', colors[Math.floor(Math.random() * colors.length)]);
                }
                el.style.animationDuration = (1.5 + Math.random() * 2) + 's';
                document.body.appendChild(el);
                setTimeout(() => el.remove(), 4000);
            }, i * 15);
        }
    }
    
    animateToArchive(taskText) {
        const taskRect = this.els.currentTask.getBoundingClientRect();
        const archiveRect = this.els.archive.getBoundingClientRect();
        
        this.render();
        
        const card = document.createElement('div');
        card.className = 'completed-flying-card';
        card.textContent = taskText.slice(0, 20);
        card.style.left = (taskRect.left || 100) + 'px';
        card.style.top = (taskRect.top || 200) + 'px';
        document.body.appendChild(card);
        
        setTimeout(() => {
            card.style.left = archiveRect.left + 'px';
            card.style.top = archiveRect.top + 'px';
            card.style.transform = 'scale(0.2)';
            card.style.opacity = '0';
        }, 50);
        
        setTimeout(() => {
            card.remove();
            this.els.archiveCount.textContent = this.todayCompleted.length;
            this.els.archive.style.transform = 'scale(1.3)';
            setTimeout(() => {
                this.els.archive.style.transform = 'scale(1)';
            }, 150);
        }, 600);
    }
    
    renderTaskList() {
        if (this.tasks.length === 0) {
            this.els.taskList.innerHTML = '<div class="empty-state">没有卡牌</div>';
            return;
        }
        this.els.taskList.innerHTML = this.tasks.map((t, i) => `
            <div class="task-item">
                <span class="task-item-text">${this.esc(t)}</span>
                <button class="task-item-delete" onclick="app.deleteTask(${i})">×</button>
            </div>
        `).join('');
    }
    
    deleteTask(i) {
        this.tasks.splice(i, 1);
        this.save();
        this.renderTaskList();
    }
    
    esc(s) {
        const d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }
    
    save() {
        localStorage.setItem('taskdraw', JSON.stringify({
            tasks: this.tasks,
            currentTask: this.currentTask,
            currentTaskType: this.currentTaskType,
            todayCompleted: this.todayCompleted,
            streak: this.streak,
            rerollsLeft: this.rerollsLeft,
            lastCompletedDate: this.lastCompletedDate,
            skipAvailable: this.skipAvailable,
            doubleActive: this.doubleActive
        }));
    }
    
    loadData() {
        const d = localStorage.getItem('taskdraw');
        if (d) {
            const data = JSON.parse(d);
            this.tasks = data.tasks || [];
            this.currentTask = data.currentTask;
            this.currentTaskType = data.currentTaskType || 'normal';
            this.todayCompleted = Array.isArray(data.todayCompleted) ? data.todayCompleted : [];
            this.streak = data.streak || 0;
            this.rerollsLeft = data.rerollsLeft ?? 3;
            this.lastCompletedDate = data.lastCompletedDate;
            this.skipAvailable = data.skipAvailable || false;
            this.doubleActive = data.doubleActive || false;
        } else {
            // 新用户：预置示例任务
            this.tasks = [
                '整理桌面',
                '回复一条消息',
                '喝一杯水',
                '站起来伸展一下',
                '写下今天要做的一件事'
            ];
            this.save();
        }
    }
}

const app = new TaskDrawApp();
