import { requestWakeLock } from '../utils.js';

export const bobs27 = {
    score: 27, currentDouble: 1, history: [], isActive: false,
    highScore: localStorage.getItem('bobs27_highscore') || 0,
    els: null,

    init: function() {
        this.els = {
            score: document.getElementById('player-score'),
            target: document.getElementById('current-target'),
            highScore: document.getElementById('high-score')
        };
        this.score = 27; this.currentDouble = 1; this.history = []; this.isActive = true;
        this.highScore = localStorage.getItem('bobs27_highscore') || 0;
        
        this.updateUI();
        this.els.highScore.textContent = this.highScore;
        requestWakeLock();
    },

    handleInput: function(hits) {
        if (!this.isActive) return;
        this.history.push({ score: this.score, double: this.currentDouble });
        const targetValue = this.currentDouble * 2;
        if (hits === 0) this.score -= targetValue;
        else this.score += (targetValue * hits);

        if (this.score < 0) return this.gameOver();
        this.nextRound();
        this.updateUI();
    },

    nextRound: function() {
        if (this.currentDouble === 20) this.currentDouble = 25;
        else if (this.currentDouble === 25) this.gameWin();
        else this.currentDouble++;
    },

    undo: function() {
        if (this.history.length === 0 || !this.isActive) return;
        const last = this.history.pop();
        this.score = last.score; this.currentDouble = last.double;
        this.updateUI();
    },

    updateUI: function() {
        this.els.score.textContent = this.score;
        this.els.target.textContent = (this.currentDouble === 25) ? "BULL" : this.currentDouble;
        this.els.score.style.color = (this.score < 10) ? '#ff5252' : '#ffffff';
    },

    gameOver: function() {
        this.isActive = false;
        this.els.score.textContent = "BUST";
        setTimeout(() => alert(`Game Over! Busted on D${this.currentDouble}`), 10);
    },

    gameWin: function() {
        this.isActive = false;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('bobs27_highscore', this.score);
            alert(`New High Score: ${this.score}!`);
        } else alert(`Finished! Score: ${this.score}`);
    }
};