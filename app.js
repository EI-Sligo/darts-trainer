import { bobs27 } from './games/bobs27.js';
import { x01 } from './games/x01.js';
import { routine } from './games/routine.js';
import { requestWakeLock } from './utils.js';
import { storage } from './storage.js';

const app = {
    settings: { startScore: 501, botLevel: 0 },

    loadGame: function(gameType) {
        if (gameType === 'x01') this.switchView('settings-modal');
        else if (gameType === 'bobs27') { this.switchView('game-view'); bobs27.init(); }
        else if (gameType === 'routine') { this.switchView('routine-view'); routine.init(); }
    },

    loadStats: function() {
        this.switchView('stats-view');
        const stats = storage.getCareerStats('x01');
        const container = document.getElementById('stats-content');
        
        if (!stats) {
            container.innerHTML = "<p>No matches played yet.</p>";
            return;
        }

        const history = stats.history.slice(-10);
        const maxAvg = Math.max(...history.map(m => m.average)) + 10;
        const points = history.map((m, i) => {
            const x = (i / (history.length - 1 || 1)) * 300;
            const y = 150 - (m.average / maxAvg) * 150;
            return `${x},${y}`;
        }).join(" ");

        container.innerHTML = `
            <div class="stat-grid">
                <div class="stat-box"><span class="stat-label">Matches</span><span class="stat-value">${stats.matches}</span></div>
                <div class="stat-box"><span class="stat-label">Win %</span><span class="stat-value">${stats.winRate}%</span></div>
                <div class="stat-box"><span class="stat-label">Career Avg</span><span class="stat-value">${stats.careerAvg}</span></div>
            </div>
            <h3>Avg Trend (Last 10)</h3>
            <svg viewBox="0 0 300 150" style="width:100%; background:#222; border-radius:10px; padding:10px;">
                <polyline points="${points}" fill="none" stroke="#00e676" stroke-width="3" />
            </svg>
        `;
    },

    setScore: function(score, btn) {
        this.settings.startScore = score;
        if (btn) {
            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        }
    },

    updateBotLabel: function(val) {
        const labels = ["Solo", "Avg 30", "Avg 40", "Avg 50", "Avg 60", "Avg 70", "Avg 80", "Avg 90", "Avg 100", "Avg 110"];
        document.getElementById('bot-slider-label').textContent = labels[val] || "Avg " + (30 + (val*10));
        this.settings.botLevel = parseInt(val);
    },

    toggleInput: function() { x01.toggleInputMode(); },

    startGame: function() {
        this.switchView('x01-view');
        x01.init(this.settings.startScore, this.settings.botLevel);
    },

    closeSettings: function() { this.switchView('menu-view'); },
    goHome: function() { 
        this.switchView('menu-view'); 
        bobs27.isActive = false; x01.isActive = false; 
    },

    switchView: function(viewId) {
        ['menu-view', 'game-view', 'x01-view', 'settings-modal', 'summary-modal', 'stats-view', 'routine-view'].forEach(id => {
            const el = document.getElementById(id);
            if(el) el.classList.add('hidden');
        });
        document.getElementById(viewId).classList.remove('hidden');
    }
};

window.app = app;
window.routine = routine;

// Listeners
document.getElementById('back-btn').addEventListener('click', () => app.goHome());
document.querySelector('.back-btn-x01').addEventListener('click', () => app.goHome());
document.querySelectorAll('.key').forEach(key => key.addEventListener('click', (e) => bobs27.handleInput(parseInt(e.target.dataset.value))));
document.getElementById('undo-btn').addEventListener('click', () => bobs27.undo());
document.getElementById('reset-btn').addEventListener('click', () => bobs27.init());
document.querySelectorAll('.num-key').forEach(key => key.addEventListener('click', (e) => x01.handleKey(e.target.dataset.key)));
document.querySelector('.reset-btn-x01').addEventListener('click', () => x01.init(x01.startScore, x01.botLevel));

document.addEventListener('keydown', (e) => {
    if (bobs27.isActive) {
        if (['0','1','2','3',' '].includes(e.key)) bobs27.handleInput((e.key === ' ') ? 0 : parseInt(e.key));
        else if ((e.ctrlKey) && e.key === 'z') bobs27.undo();
    } else if (x01.isActive) {
        if (isFinite(e.key)) x01.handleKey(e.key);
        else if (e.key === 'Enter') x01.handleKey('enter');
        else if (e.key === 'Backspace') x01.handleKey('del');
    }
});