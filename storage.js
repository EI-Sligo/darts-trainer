export const storage = {
    saveMatch: function(gameType, data) {
        // data = { date, score, average, dartsThrown, opponent, win }
        const key = `darts_history_${gameType}`;
        const history = this.getHistory(gameType);
        
        history.push({
            id: Date.now(),
            date: new Date().toISOString(),
            ...data
        });
        
        // Keep only last 50 matches to save space
        if (history.length > 50) history.shift();
        
        localStorage.setItem(key, JSON.stringify(history));
    },

    getHistory: function(gameType) {
        const data = localStorage.getItem(`darts_history_${gameType}`);
        return data ? JSON.parse(data) : [];
    },

    getCareerStats: function(gameType) {
        const history = this.getHistory(gameType);
        if (history.length === 0) return null;

        const wins = history.filter(m => m.win).length;
        const totalAvg = history.reduce((acc, m) => acc + (m.average || 0), 0);
        
        return {
            matches: history.length,
            wins: wins,
            winRate: Math.round((wins / history.length) * 100),
            careerAvg: (totalAvg / history.length).toFixed(1),
            history: history // Return full array for graphing
        };
    }
};