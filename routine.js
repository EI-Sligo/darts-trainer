import { speak, playBuzzer, Timer, requestWakeLock } from '../utils.js';
import { storage } from '../storage.js';
import { x01 } from './x01.js';

export const routine = {
    stage: 0, 
    data: {}, 
    timer: null,
    dartLimit: 30,
    dartsRem: 0,
    skipWarmup: false, // New setting
    
    els: null,

    init: function() {
        this.els = {
            title: document.getElementById('routine-title'),
            timer: document.getElementById('routine-timer'),
            instruction: document.getElementById('routine-instruction'),
            counterDisplay: document.getElementById('routine-counter-display'),
            actionArea: document.getElementById('routine-action-area'),
            nextBtn: document.getElementById('routine-next-btn')
        };
        
        this.stage = 0;
        this.data = { hits20: 0, hits50: 0, high121: 121 };
        
        this.showSelectionScreen();
        requestWakeLock();
    },

    showSelectionScreen: function() {
        this.els.title.textContent = "Select Intensity";
        this.els.instruction.textContent = "Choose dart limit for scoring drills:";
        this.els.timer.textContent = "--";
        this.els.counterDisplay.textContent = "";
        this.els.actionArea.innerHTML = '';
        this.els.nextBtn.style.display = 'none';

        // 1. Skip Warmup Checkbox
        const checkContainer = document.createElement('div');
        checkContainer.style.marginBottom = '20px';
        checkContainer.style.textAlign = 'center';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = 'skip-warmup-check';
        checkbox.style.transform = "scale(1.5)";
        checkbox.style.marginRight = "10px";
        
        const label = document.createElement('label');
        label.htmlFor = 'skip-warmup-check';
        label.textContent = "Skip Warmup";
        label.style.fontSize = "1.2rem";
        
        checkContainer.appendChild(checkbox);
        checkContainer.appendChild(label);
        this.els.actionArea.appendChild(checkContainer);

        // 2. Limit Buttons
        const opts = [30, 60, 90];
        opts.forEach(amt => {
            const btn = document.createElement('button');
            btn.className = 'menu-card'; 
            btn.style.width = '100%';
            btn.style.justifyContent = 'center';
            btn.style.marginBottom = '10px';
            btn.innerHTML = `<div class="card-title">${amt} Darts</div>`;
            btn.onclick = () => {
                this.dartLimit = amt;
                this.skipWarmup = checkbox.checked; // Save preference
                
                if (this.skipWarmup) {
                    this.startStage(2); // Jump straight to Stage 2
                } else {
                    this.startStage(1);
                }
            };
            this.els.actionArea.appendChild(btn);
        });
    },

    // NEW: Skip function called by HTML button
    skip: function() {
        // Stop any active timer immediately
        if (this.timer) this.timer.stop();
        speak("Skipping");
        this.next();
    },

    startStage: function(stageNum) {
        // Critical: Stop timer from previous stage if it's still running
        if (this.timer) this.timer.stop();

        this.stage = stageNum;
        this.els.actionArea.innerHTML = ''; 
        this.els.nextBtn.style.display = 'none';
        
        this.dartsRem = this.dartLimit;

        switch(stageNum) {
            case 1: 
                this.setupTimerStage("Warm Up", "Just throw. Get loose.", 180);
                break;
            case 2: 
                this.setupManualInputStage("Score 20s", `Throw ${this.dartLimit} darts at 20. Count hits.`, 'hits20');
                break;
            case 3: 
                this.setupCheckoutStage("50 Checkout", `Finish 50. Darts Left: ${this.dartLimit}`, 'hits50', 50);
                break;
            case 4: 
                this.setup121Stage();
                break;
            case 5: 
                this.setup501Stage();
                break;
        }
    },

    setupTimerStage: function(title, instr, seconds) {
        this.els.title.textContent = title;
        this.els.instruction.textContent = instr;
        this.els.counterDisplay.textContent = "";
        this.startTimer(seconds);
    },

    setupManualInputStage: function(title, instr, dataKey) {
        this.els.title.textContent = title;
        this.els.instruction.textContent = instr;
        this.els.timer.textContent = `${this.dartLimit} Darts`;
        this.els.counterDisplay.textContent = "Go!";

        const wrapper = document.createElement('div');
        wrapper.style.display = 'flex'; wrapper.style.flexDirection = 'column'; wrapper.style.gap = '15px'; wrapper.style.width = '100%';

        const input = document.createElement('input');
        input.type = 'number';
        input.placeholder = `Hits (out of ${this.dartLimit})`;
        input.style.fontSize = '1.5rem'; input.style.padding = '15px'; input.style.textAlign = 'center';
        input.style.borderRadius = '10px'; input.style.border = 'none';

        const btn = document.createElement('button');
        btn.className = 'action-enter full-width';
        btn.textContent = "SUBMIT & NEXT";
        btn.onclick = () => {
            if (!input.value) return alert("Please enter score");
            this.data[dataKey] = parseInt(input.value);
            this.next();
        };

        wrapper.appendChild(input);
        wrapper.appendChild(btn);
        this.els.actionArea.appendChild(wrapper);
    },

    setupCheckoutStage: function(title, instr, dataKey, targetNum) {
        this.els.title.textContent = title;
        this.els.instruction.textContent = instr;
        this.els.counterDisplay.textContent = `Score: 0`;
        this.updateDartsLeftUI();

        const grid = document.createElement('div');
        grid.style.display = 'grid'; grid.style.gridTemplateColumns = '1fr 1fr'; grid.style.gap = '10px'; grid.style.width = '100%';

        const handleThrow = (dartsUsed, success) => {
            this.dartsRem -= dartsUsed;
            if (this.dartsRem < 0) this.dartsRem = 0;
            
            if (success) {
                this.data[dataKey]++;
                this.els.counterDisplay.textContent = `Score: ${this.data[dataKey]}`;
                speak("Yes");
            } else {
                speak("No");
            }

            this.updateDartsLeftUI();

            if (this.dartsRem <= 0) {
                playBuzzer();
                alert(`Drill Finished! Total: ${this.data[dataKey]}`);
                this.next();
            }
        };

        const btn1 = this.createBtn("Hit (1)", "btn-hit", () => handleThrow(1, true));
        const btn2 = this.createBtn("Hit (2)", "btn-hit", () => handleThrow(2, true));
        const btn3 = this.createBtn("Hit (3)", "btn-hit", () => handleThrow(3, true));
        const btnMiss = this.createBtn("Miss", "btn-miss", () => handleThrow(3, false));

        grid.append(btn1, btn2, btn3, btnMiss);
        this.els.actionArea.appendChild(grid);
    },

    setup121Stage: function() {
        this.els.title.textContent = "121 Up";
        this.els.instruction.textContent = `Checkout 121. Pass=Next, Fail=Reset. Darts Left: ${this.dartLimit}`;
        
        let currentTarget = 121;
        this.els.counterDisplay.textContent = `${currentTarget}`;
        this.updateDartsLeftUI();

        const grid = document.createElement('div');
        grid.style.display = 'grid'; grid.style.gridTemplateColumns = '1fr 1fr'; grid.style.gap = '10px'; grid.style.width = '100%';

        const handleThrow = (dartsUsed, success) => {
            this.dartsRem -= dartsUsed;
            if (this.dartsRem < 0) this.dartsRem = 0;

            if (success) {
                currentTarget++;
                if (currentTarget > this.data.high121) this.data.high121 = currentTarget;
                speak("Next " + currentTarget);
            } else {
                currentTarget = 121; 
                speak("Reset");
            }
            
            this.els.counterDisplay.textContent = `${currentTarget}`;
            this.updateDartsLeftUI();

            if (this.dartsRem <= 0) {
                playBuzzer();
                alert(`Drill Finished! Best: ${this.data.high121}`);
                this.next();
            }
        };

        const btn1 = this.createBtn("Hit (1)", "btn-hit", () => handleThrow(1, true));
        const btn2 = this.createBtn("Hit (2)", "btn-hit", () => handleThrow(2, true));
        const btn3 = this.createBtn("Hit (3)", "btn-hit", () => handleThrow(3, true));
        const btnMiss = this.createBtn("Miss", "btn-miss", () => handleThrow(3, false));

        grid.append(btn1, btn2, btn3, btnMiss);
        this.els.actionArea.appendChild(grid);
    },

    setup501Stage: function() {
        window.app.switchView('x01-view');
        alert("Final Stage: 501 Game.");
        x01.init(501, 0); 
        
        const originalFinish = x01.finishGame;
        x01.finishGame = (won) => {
            const totalScored = 501 - x01.playerScore;
            const avg = (x01.dartsThrown > 0) ? (totalScored / x01.dartsThrown) * 3 : 0;
            this.data.finalAvg = avg.toFixed(1);
            this.data.darts = x01.dartsThrown;
            
            x01.finishGame = originalFinish;
            this.showFinalSummary();
        };
    },

    createBtn: function(text, cls, onClick) {
        const btn = document.createElement('button');
        btn.className = `key ${cls}`;
        btn.textContent = text;
        btn.style.height = '60px';
        btn.onclick = onClick;
        return btn;
    },

    updateDartsLeftUI: function() {
        this.els.timer.textContent = `${this.dartsRem} Darts`;
    },

    startTimer: function(seconds) {
        if (this.timer) this.timer.stop();
        this.els.timer.textContent = "Ready...";
        
        this.timer = new Timer(seconds, 
            (timeStr) => { this.els.timer.textContent = timeStr; },
            () => {
                playBuzzer();
                this.els.timer.textContent = "0:00";
                this.els.actionArea.innerHTML = '';
                this.els.nextBtn.style.display = 'block';
                this.els.nextBtn.textContent = "Next Drill";
            }
        );
        this.timer.start();
    },

    next: function() { this.startStage(this.stage + 1); },

    showFinalSummary: function() {
        const msg = `ROUTINE COMPLETE!\n\n20s Hits: ${this.data.hits20}/${this.dartLimit}\n50 Hits: ${this.data.hits50}\nBest 121: ${this.data.high121}\n501 Avg: ${this.data.finalAvg}`;
        alert(msg);
        
        storage.saveMatch('routine', {
            score: this.data.high121,
            average: parseFloat(this.data.finalAvg || 0),
            win: true,
            opponent: `${this.dartLimit} Darts`,
            notes: `20s:${this.data.hits20}, 50s:${this.data.hits50}`
        });

        window.app.goHome();
    }
};