import { requestWakeLock, speak } from '../utils.js';
import { storage } from '../storage.js';
import { boardRender } from '../board-render.js';

export const x01 = {
    startScore: 501, playerScore: 501, cpuScore: 501, 
    isPlayerTurn: true, botLevel: 0,
    inputBuffer: "", history: [], isActive: false,
    dartsThrown: 0, scoresHistory: [], inputMode: 'numpad', // 'numpad' or 'board'

    els: null,

    init: function(startScore = 501, botLevel = 0) {
        this.els = {
            pScore: document.getElementById('x01-score'),
            cScore: document.getElementById('cpu-score'),
            pLegs: document.getElementById('player-legs'),
            cLegs: document.getElementById('cpu-legs'),
            pSide: document.querySelector('.player-side'),
            cSide: document.querySelector('.cpu-side'),
            status: document.getElementById('game-status'),
            input: document.getElementById('input-display'),
            hint: document.getElementById('checkout-guide'),
            statAvg: document.getElementById('stat-avg'),
            statDarts: document.getElementById('stat-darts'),
            statHigh: document.getElementById('stat-high'),
            numpad: document.querySelector('.numpad'),
            boardContainer: document.getElementById('board-input-area')
        };

        this.startScore = startScore; this.playerScore = startScore; this.cpuScore = startScore;
        this.botLevel = botLevel; this.isPlayerTurn = true;
        this.inputBuffer = ""; this.history = []; this.isActive = true;
        this.dartsThrown = 0; this.scoresHistory = [];

        // Setup CPU UI
        if (botLevel === 0) {
            this.els.cSide.style.display = 'none';
            this.els.pSide.style.width = '100%';
        } else {
            this.els.cSide.style.display = 'block';
            this.els.pSide.style.width = '40%';
            document.getElementById('cpu-level-display').textContent = `(Lvl ${botLevel})`;
        }

        // Initialize Board Render
        boardRender.init('board-input-area', (segment) => this.handleBoardClick(segment));
        
        this.updateUI();
        requestWakeLock();
    },

    toggleInputMode: function() {
        this.inputMode = this.inputMode === 'numpad' ? 'board' : 'numpad';
        this.updateUI();
    },

    // --- BOARD INPUT HANDLER ---
    handleBoardClick: function(segment) {
        if (!this.isActive || !this.isPlayerTurn) return;
        
        // Add clicked segment value to current buffer
        let currentVal = parseInt(this.inputBuffer || "0");
        let newVal = currentVal + segment.value;
        
        if (newVal > 180) { alert("Max 180"); this.inputBuffer = ""; } 
        else { this.inputBuffer = newVal.toString(); }
        
        this.updateUI();
    },

    // --- NUMPAD HANDLER ---
    handleKey: function(key) {
        if (!this.isActive || !this.isPlayerTurn) return;

        if (key === 'del') this.inputBuffer = this.inputBuffer.slice(0, -1);
        else if (key === 'enter') this.submitPlayerScore();
        else if (this.inputBuffer.length < 3) this.inputBuffer += key;
        
        this.updateUI();
    },

    submitPlayerScore: function() {
        if (this.inputBuffer === "") return;
        const thrown = parseInt(this.inputBuffer);
        
        if (thrown > 180) { alert("Max 180"); this.inputBuffer = ""; this.updateUI(); return; }

        speak(thrown.toString());
        
        const tempScore = this.playerScore - thrown;

        if (tempScore < 0 || tempScore === 1) {
            speak("No Score");
            this.dartsThrown += 3;
            this.scoresHistory.push(0);
        } else if (tempScore === 0) {
            this.playerScore = 0;
            this.dartsThrown += 3;
            this.scoresHistory.push(thrown);
            speak("Game Shot!");
            this.finishGame(true);
            return;
        } else {
            this.playerScore = tempScore;
            this.dartsThrown += 3;
            this.scoresHistory.push(thrown);
        }

        this.inputBuffer = "";
        
        if (this.botLevel > 0) {
            this.isPlayerTurn = false;
            this.updateUI();
            setTimeout(() => this.playBotTurn(), 1500);
        } else {
            this.updateUI();
        }
    },

    playBotTurn: function() {
        if (!this.isActive) return;
        const targetAvg = 20 + (this.botLevel * 10); 
        let throwScore = Math.floor(this.randomGaussian(targetAvg, 15));
        if (throwScore > 180) throwScore = 180; if (throwScore < 0) throwScore = 0;

        // Bot Checkout Logic
        if (this.cpuScore <= 170) {
             const winChance = this.botLevel * 0.08;
             if (Math.random() < winChance && ![169, 168, 166, 165, 163, 162, 159].includes(this.cpuScore)) {
                throwScore = this.cpuScore;
             }
        }

        const tempScore = this.cpuScore - throwScore;
        this.els.status.textContent = `CPU Throws: ${throwScore}`;

        if (tempScore === 0) {
            this.cpuScore = 0;
            this.updateUI();
            speak("Game Shot. CPU Wins.");
            this.finishGame(false);
        } else if (tempScore <= 1) {
            this.els.status.textContent = `CPU Busts!`;
            this.isPlayerTurn = true;
            this.updateUI();
        } else {
            this.cpuScore = tempScore;
            this.isPlayerTurn = true;
            this.updateUI();
        }
    },

    finishGame: function(playerWon) {
        this.isActive = false;
        
        // 1. Calculate Stats
        const totalScored = this.startScore - this.playerScore; 
        const avg = (this.dartsThrown > 0) ? (totalScored / this.dartsThrown) * 3 : 0;
        
        // 2. Save to Storage
        storage.saveMatch('x01', {
            score: this.playerScore,
            average: parseFloat(avg.toFixed(1)),
            dartsThrown: this.dartsThrown,
            opponent: this.botLevel > 0 ? `Bot Lvl ${this.botLevel}` : 'Solo',
            win: playerWon
        });

        // 3. Show Summary
        const highest = Math.max(...this.scoresHistory, 0);
        this.els.statAvg.textContent = avg.toFixed(1);
        this.els.statDarts.textContent = this.dartsThrown;
        this.els.statHigh.textContent = highest;
        
        window.app.switchView('summary-modal');
    },

    randomGaussian: function(mean, stdev) {
        const u = 1 - Math.random(); const v = Math.random();
        const z = Math.sqrt( -2.0 * Math.log( u ) ) * Math.cos( 2.0 * Math.PI * v );
        return z * stdev + mean;
    },

    updateUI: function() {
        this.els.pScore.textContent = this.playerScore;
        this.els.cScore.textContent = this.cpuScore;
        this.els.input.textContent = this.inputBuffer === "" ? "_" : this.inputBuffer;

        // Toggle Inputs
        if (this.inputMode === 'board') {
            this.els.numpad.classList.add('hidden');
            this.els.boardContainer.classList.remove('hidden');
        } else {
            this.els.numpad.classList.remove('hidden');
            this.els.boardContainer.classList.add('hidden');
        }

        if (this.isPlayerTurn) {
            this.els.pSide.classList.add('active-turn');
            this.els.cSide.classList.remove('active-turn');
            this.els.status.textContent = "Your Throw";
            this.els.status.style.color = "#00e676";
            if (this.playerScore <= 170) this.els.hint.textContent = this.getCheckout(this.playerScore);
        } else {
            this.els.cSide.classList.add('active-turn');
            this.els.pSide.classList.remove('active-turn');
            this.els.status.textContent = "CPU Thinking...";
            this.els.status.style.color = "#ff5252";
            this.els.hint.textContent = "";
        }
    },

    getCheckout: function(score) {
        const outs = {
            170: "T20 T20 Bull", 167: "T20 T19 Bull", 164: "T20 T18 Bull", 161: "T20 T17 Bull", 160: "T20 T20 D20",
            158: "T20 T20 D19", 157: "T20 T19 D20", 156: "T20 T20 D18", 155: "T20 T19 D19", 154: "T20 T18 D20",
            153: "T20 T19 D18", 152: "T20 T20 D16", 151: "T20 T17 D20", 150: "T20 T18 D18", 149: "T20 T19 D16",
            148: "T20 T16 D20", 147: "T20 T17 D18", 146: "T20 T18 D16", 145: "T20 T15 D20", 144: "T20 T20 D12",
            143: "T20 T17 D16", 142: "T20 T14 D20", 141: "T20 T19 D12", 140: "T20 T16 D16", 139: "T19 T14 D20",
            138: "T20 T18 D12", 137: "T19 T16 D16", 136: "T20 T20 D8",  135: "T20 T17 D12", 134: "T20 T14 D16",
            133: "T20 T19 D8",  132: "T20 T16 D12", 131: "T20 T13 D16", 130: "T20 T18 D8",  129: "T19 T20 D6",
            128: "T18 T14 D16", 127: "T20 T17 D8",  126: "T19 T19 D6",  125: "Bull T20 D15", 124: "T20 T16 D8",
            123: "T19 T16 D9",  122: "T18 T20 D4",  121: "T20 T15 D8",  120: "T20 S20 D20", 119: "T19 T10 D16",
            118: "T20 S18 D20", 117: "T20 S17 D20", 116: "T20 S16 D20", 115: "T20 S15 D20", 114: "T20 S14 D20",
            113: "T20 S13 D20", 112: "T20 S12 D20", 111: "T20 S19 D16", 110: "T20 S18 D16", 109: "T20 S17 D16",
            108: "T20 S16 D16", 107: "T19 S18 D16", 106: "T20 S14 D16", 105: "T20 S13 D16", 104: "T18 S18 D16",
            103: "T20 S3 D20",  102: "T20 S10 D16", 101: "T17 S18 D16", 100: "T20 D20",     99: "T19 S10 D16",
            98: "T20 D19",      97: "T19 D20",      96: "T20 D18",      95: "T19 D19",      94: "T18 D20",
            93: "T19 D18",      92: "T20 D16",      91: "T17 D20",      90: "T18 D18",      89: "T19 D16",
            88: "T16 D20",      87: "T17 D18",      86: "T18 D16",      85: "T15 D20",      84: "T20 D12",
            83: "T17 D16",      82: "T14 D20",      81: "T19 D12",      80: "T20 D10",      79: "T13 D20",
            78: "T18 D12",      77: "T19 D10",      76: "T20 D8",       75: "T17 D12",      74: "T14 D16",
            73: "T19 D8",       72: "T16 D12",      71: "T13 D16",      70: "T18 D8",       69: "T15 D12",
            68: "T20 D4",       67: "T17 D8",       66: "T10 D18",      65: "T19 D4",       64: "T16 D8",
            63: "T13 D12",      62: "T10 D16",      61: "T15 D8",       60: "S20 D20",      59: "S19 D20",
            58: "S18 D20",      57: "S17 D20",      56: "S16 D20",      55: "S15 D20",      54: "S14 D20",
            53: "S13 D20",      52: "S12 D20",      51: "S11 D20",      50: "Bull",         49: "S9 D20",
            48: "S16 D16",      47: "S7 D20",       46: "S6 D20",       45: "S13 D16",      44: "S12 D16",
            43: "S3 D20",       42: "S10 D16",      41: "S9 D16",       40: "D20",          39: "S7 D16",
            38: "D19",          37: "S5 D16",       36: "D18",          35: "S3 D16",       34: "D17",
            33: "S1 D16",       32: "D16",          31: "S15 D8",       30: "D15",          29: "S13 D8",
            28: "D14",          27: "S11 D8",       26: "D13",          25: "S9 D8",        24: "D12",
            23: "S7 D8",        22: "D11",          21: "S5 D8",        20: "D10",          19: "S3 D8",
            18: "D9",           17: "S1 D8",        16: "D8",           15: "S7 D4",        14: "D7",
            13: "S5 D4",        12: "D6",           11: "S3 D4",        10: "D5",           9: "S1 D4",
            8: "D4",            7: "S3 D2",         6: "D3",            5: "S1 D2",         4: "D2",
            3: "S1 D1",         2: "D1"
        };
        return outs[score] || "";
    }
};