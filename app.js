// App State
const state = {
    matchInfo: {
        date: new Date().toISOString().split('T')[0],
        place: '',
        weather: '',
        wind: '',
        recorder: '',
        matchName: '',
        firstServerTeam: 1, // 1 or 2
        teamName: '',
        player1: '',
        player2: '',
        opponentTeamName: '',
        opponent1: '',
        opponent2: ''
    },
    scores: {
        team1Game: 0,
        team2Game: 0,
        team1Point: 0,
        team2Point: 0
    },
    history: [],
    savedMatches: [],
    currentSelection: { type: null, val: null },
    server: 1,
    currentServerId: 1,
    gameCount: 1,
    isFinalGame: false,
    finalServerTeam: null,
    apiKey: '', // Gemini API Key
    aiModel: 'gemini-1.5-flash' // Default Model
};

// Player definitions
const PLAYERS = {
    1: { nameKey: 'player1', team: 1, label: '自 後衛', role: 'back' },
    2: { nameKey: 'player2', team: 1, label: '自 前衛', role: 'front' },
    3: { nameKey: 'opponent1', team: 2, label: '相手 後衛', role: 'back' },
    4: { nameKey: 'opponent2', team: 2, label: '相手 前衛', role: 'front' }
};

// DOM Elements
const els = {
    toggleInfoBtn: document.getElementById('toggle-info-btn'),
    matchInfoPanel: document.getElementById('match-info-panel'),
    saveInfoBtn: document.getElementById('save-info-btn'),

    showStatsBtn: document.getElementById('show-stats-btn'),
    statsPanel: document.getElementById('stats-panel'),
    closeStatsBtn: document.getElementById('close-stats-btn'),
    statsList: document.getElementById('stats-list'),

    showHistoryBtn: document.getElementById('show-history-btn'),
    historyPanel: document.getElementById('history-panel'),
    closeHistoryBtn: document.getElementById('close-history-btn'),
    savedMatchesList: document.getElementById('saved-matches-list'),
    exportAllBtn: document.getElementById('export-all-btn'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),

    // Settings
    showSettingsBtn: document.getElementById('show-settings-btn'),
    settingsPanel: document.getElementById('settings-panel'),
    saveSettingsBtn: document.getElementById('save-settings-btn'),
    apiKeyInput: document.getElementById('api-key-input'),
    aiModelInput: document.getElementById('ai-model-input'),
    checkModelsBtn: document.getElementById('check-models-btn'),

    // AI
    aiResultPanel: document.getElementById('ai-result-panel'),
    closeAiBtn: document.getElementById('close-ai-btn'),
    aiContent: document.getElementById('ai-content'),
    aiLoading: document.getElementById('ai-loading'),

    displayTeam1: document.getElementById('display-team1'),
    displayTeam2: document.getElementById('display-team2'),
    scoreGames1: document.getElementById('score-games-1'),
    scoreGames2: document.getElementById('score-games-2'),
    scorePoints1: document.getElementById('score-points-1'),
    scorePoints2: document.getElementById('score-points-2'),
    serverInd1: document.getElementById('server-indicator-1'),
    serverInd2: document.getElementById('server-indicator-2'),
    currentGameNumber: document.getElementById('current-game-number'),

    serverSelectBtn: document.getElementById('server-select-btn'),
    serveIn: document.getElementById('serve_in'),
    serveOut: document.getElementById('serve_out'),

    tabBtns: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    detailBtns: document.querySelectorAll('.detail-btn'),
    playerBtns: document.querySelectorAll('.player-btn'),

    selectedDisplay: document.getElementById('selected-detail-display'),
    undoBtn: document.getElementById('undo-btn'),
    historyList: document.getElementById('history-list'),
    downloadBtn: document.getElementById('download-excel-btn'),
    resetBtn: document.getElementById('reset-match-btn'),

    inputs: {
        matchDate: document.getElementById('match-date'),
        matchPlace: document.getElementById('match-place'),
        matchWeather: document.getElementById('match-weather'),
        matchWind: document.getElementById('match-wind'),
        matchRecorder: document.getElementById('match-recorder'),
        matchName: document.getElementById('match-name'),
        teamName: document.getElementById('team-name'),
        player1: document.getElementById('player1-name'),
        player2: document.getElementById('player2-name'),
        opponentTeamName: document.getElementById('opponent-team-name'),
        opponent1: document.getElementById('opponent1-name'),
        opponent2: document.getElementById('opponent2-name'),
    },
    firstServerInputs: document.getElementsByName('first_server')
};

// Init
function init() {
    loadState();
    updateUI();
    bindEvents();
}

// Bind Events
function bindEvents() {
    if (els.toggleInfoBtn) els.toggleInfoBtn.addEventListener('click', () => els.matchInfoPanel.classList.toggle('hidden'));
    if (els.saveInfoBtn) els.saveInfoBtn.addEventListener('click', () => {
        saveMatchInfo();
        els.matchInfoPanel.classList.add('hidden');
        updateUI();
    });

    if (els.showStatsBtn) els.showStatsBtn.addEventListener('click', () => {
        renderStats();
        els.statsPanel.classList.remove('hidden');
    });
    if (els.closeStatsBtn) els.closeStatsBtn.addEventListener('click', () => els.statsPanel.classList.add('hidden'));

    if (els.showHistoryBtn) els.showHistoryBtn.addEventListener('click', () => {
        renderSavedMatches();
        els.historyPanel.classList.remove('hidden');
    });
    if (els.closeHistoryBtn) els.closeHistoryBtn.addEventListener('click', () => els.historyPanel.classList.add('hidden'));
    if (els.exportAllBtn) els.exportAllBtn.addEventListener('click', exportAllExcel);
    if (els.clearHistoryBtn) els.clearHistoryBtn.addEventListener('click', clearHistory);

    // Settings
    if (els.showSettingsBtn) els.showSettingsBtn.addEventListener('click', () => {
        els.apiKeyInput.value = state.apiKey || '';
        els.aiModelInput.value = state.aiModel || 'gemini-1.5-flash';
        els.settingsPanel.classList.remove('hidden');
    });
    if (els.checkModelsBtn) els.checkModelsBtn.addEventListener('click', checkAvailableModels);

    if (els.saveSettingsBtn) els.saveSettingsBtn.addEventListener('click', () => {
        state.apiKey = els.apiKeyInput.value.trim();
        state.aiModel = els.aiModelInput.value.trim() || 'gemini-1.5-flash';
        saveState();
        els.settingsPanel.classList.add('hidden');
        alert('設定を保存しました。');
    });

    // AI Modal
    if (els.closeAiBtn) els.closeAiBtn.addEventListener('click', () => els.aiResultPanel.classList.add('hidden'));

    if (els.serverSelectBtn) els.serverSelectBtn.addEventListener('click', toggleServerPlayer);

    els.tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            els.tabBtns.forEach(b => b.classList.remove('active'));
            els.tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(`tab-${tab}`).classList.add('active');
        });
    });

    els.detailBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            els.detailBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            state.currentSelection = {
                type: btn.dataset.type,
                val: btn.dataset.val
            };
            els.selectedDisplay.textContent = `${state.currentSelection.type} - ${state.currentSelection.val}`;
            if (state.currentSelection.val === 'WF') els.serveOut.checked = true;
        });
    });

    els.playerBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const playerId = parseInt(btn.dataset.player);
            recordPlay(playerId);
        });
    });

    if (els.undoBtn) els.undoBtn.addEventListener('click', undoPoint);

    if (els.downloadBtn) els.downloadBtn.addEventListener('click', () => exportExcel(state.history, state.matchInfo, state.scores));
    if (els.resetBtn) els.resetBtn.addEventListener('click', finishAndNextMatch);
}

// Logic

function saveMatchInfo() {
    for (const key in els.inputs) {
        state.matchInfo[key] = els.inputs[key].value;
    }
    const fs = document.querySelector('input[name="first_server"]:checked');
    if (fs) state.matchInfo.firstServerTeam = parseInt(fs.value);

    // Verify first server if match hasn't started
    if (state.gameCount === 1 && state.scores.team1Point === 0 && state.scores.team2Point === 0) {
        determineServer();
    }

    saveState();
}

function isSingles() {
    // Check if player2 (Team 1 Front) and player4 (Team 2 Front) names are empty
    // If empty, we consider it singles match
    // Note: getPlayerName returns label if empty, so check inputs directly or matchInfo
    const p2 = state.matchInfo.player2 || '';
    const p4 = state.matchInfo.opponent2 || '';
    return (p2.trim() === '' && p4.trim() === '');
}

function toggleServerPlayer() {
    // Manually override server if needed, though determineServer usually handles it
    // In Singles, only 2 players exist really (1 and 3)
    if (isSingles()) {
        state.currentServerId = (state.currentServerId === 1) ? 3 : 1;
    } else {
        state.currentServerId = (state.currentServerId % 4) + 1;
    }
    state.server = PLAYERS[state.currentServerId].team;
    updateUI();
    saveState();
}

function determineServer() {
    const singleMode = isSingles();

    if (state.isFinalGame) {
        // Final Game Logic
        if (!state.finalServerTeam) {
            state.finalServerTeam = state.matchInfo.firstServerTeam;
        }

        const totalPoints = state.scores.team1Point + state.scores.team2Point;
        // Singles Final: Switch server every 2 points (0,1 -> A; 2,3 -> B; 4,5 -> A...)
        // Doubles Final: Switch logical "Slot" every 2 points (0,1 -> S-Back; 2,3 -> R-Back...)

        let targetTeam;
        const initialServer = state.finalServerTeam;
        const initialReceiver = (initialServer === 1) ? 2 : 1;

        // 2 points per turn logic
        // Turn 0 (0-1 pts): Initial Server
        // Turn 1 (2-3 pts): Initial Receiver
        // Turn 2 (4-5 pts): Initial Server
        // ...
        const turn = Math.floor(totalPoints / 2);

        if (turn % 2 === 0) {
            targetTeam = initialServer;
        } else {
            targetTeam = initialReceiver;
        }

        state.server = targetTeam;

        if (singleMode) {
            // Singles Final
            state.currentServerId = (targetTeam === 1) ? 1 : 3;
        } else {
            // Doubles Final (Complex Rotation)
            // Sequence: S-Back -> R-Back -> S-Front -> R-Front -> ...
            const rotationStage = turn % 4;
            const S = initialServer;
            const R = initialReceiver;

            let rotationRole;
            let currentServiceTeam;

            if (rotationStage === 0) { currentServiceTeam = S; rotationRole = 'back'; }
            else if (rotationStage === 1) { currentServiceTeam = R; rotationRole = 'back'; }
            else if (rotationStage === 2) { currentServiceTeam = S; rotationRole = 'front'; }
            else { currentServiceTeam = R; rotationRole = 'front'; }

            for (let id in PLAYERS) {
                if (PLAYERS[id].team === currentServiceTeam && PLAYERS[id].role === rotationRole) {
                    state.currentServerId = parseInt(id);
                    break;
                }
            }
        }

    } else {
        // Normal Game
        // Singles: Server is fixed for the entire game.
        // Doubles: Server starts fixed, but logically we track whose turn it is

        const startTeam = state.matchInfo.firstServerTeam || 1;
        // Game 1 -> startTeam
        // Game 2 -> other
        const currentGameServerTeam = (state.gameCount % 2 === 1) ? startTeam : (startTeam === 1 ? 2 : 1);

        state.server = currentGameServerTeam;

        if (singleMode) {
            // Singles Normal
            state.currentServerId = (currentGameServerTeam === 1) ? 1 : 3;
            // No rotation inside the game for Singles
        } else {
            // Doubles Normal
            // Service changes every 2 points between Front/Back? No, Soft Tennis usually play "Service Game"
            // Wait, standard Soft Tennis doubles rules:
            // One player serves for the entire game (usually).
            // BUT, some rules say change every 2 points? 
            // Standard JSTA rule: Double uses 'Service Game'. One player serves the whole game.
            // Previous implementation was switching every 2 points? 
            // "const roleIndex = Math.floor(totalPoints / 2);" -> This implies switching every 2 points.
            // USER REQUEST says: "通常ゲームの時のサーブは、サービスゲームの人がずっと打つように修正してほしい"
            // (I want the person serving the service game to serve THE WHOLE TIME in normal games)

            // So: FIX logic for normal game -> One server per game.

            // Determining WHO serves for the team in this game:
            // Usually pairs alternate service games.
            // Game 1: Team A (Back)
            // Game 2: Team B (Back)
            // Game 3: Team A (Front)
            // Game 4: Team B (Front)
            // ...

            // Calculate which player of the team should serve
            // Team Service Count for A: (GameCount + 1) / 2 ... 

            // Simpler approach:
            // Team 1 Serves games: 1, 3, 5, 7, 9...
            // Team 2 Serves games: 2, 4, 6, 8, 10...(assuming Team 1 starts)

            // Within Team, who serves? 1st service game -> Back, 2nd service game -> Front?
            // Let's implement Back -> Front rotation for the team.

            // Count how many service games this team has had so far
            // If Team 1 starts:
            // G1 (T1): 1st service for T1 -> Back
            // G2 (T2): 1st service for T2 -> Back
            // G3 (T1): 2nd service for T1 -> Front
            // G4 (T2): 2nd service for T2 -> Front
            // G5 (T1): 3rd service for T1 -> Back

            let serviceTurnForTeam = 0;
            if (startTeam === currentGameServerTeam) {
                // Serving team started match (G1, G3, G5...)
                // G1 is 0th turn? No, 1st turn.
                // (GameCount + 1) / 2 = (1+1)/2 = 1. (3+1)/2 = 2.
                serviceTurnForTeam = Math.ceil(state.gameCount / 2);
            } else {
                // Serving team didn't start (G2, G4, G6...)
                // (2)/2 = 1. (4)/2 = 2.
                serviceTurnForTeam = Math.ceil(state.gameCount / 2);
                // Careful: if T1 starts, T2 serves G2 (1st time), G4 (2nd).
                // G2 -> 2/2 = 1. Correct.
            }

            const targetRole = (serviceTurnForTeam % 2 === 1) ? 'back' : 'front';

            for (let id in PLAYERS) {
                if (PLAYERS[id].team === currentGameServerTeam && PLAYERS[id].role === targetRole) {
                    state.currentServerId = parseInt(id);
                    break;
                }
            }
        }
    }
}

function recordPlay(actorId) {
    if (state.scores.team1Game === 4 || state.scores.team2Game === 4) {
        alert("試合は終了しています。");
        return;
    }
    if (!state.currentSelection.val) {
        alert("ポイント詳細を選択してください。");
        return;
    }

    const detailType = state.currentSelection.type;
    const detailVal = state.currentSelection.val;
    const actorPlayer = PLAYERS[actorId];

    let winnerTeam;
    if (detailType === 'P') winnerTeam = actorPlayer.team;
    else winnerTeam = actorPlayer.team === 1 ? 2 : 1;

    const isServeIn = els.serveIn.checked;
    const serveStatus = isServeIn ? 'O' : 'X';


    const pointData = {
        gameCount: state.gameCount,
        serverTeam: state.server,
        serverId: state.currentServerId,
        actorId: actorId,
        winnerTeam: winnerTeam,
        currentPointsT1: state.scores.team1Point,
        currentPointsT2: state.scores.team2Point,
        detailType: detailType,
        detailVal: detailVal,
        serveStatus: serveStatus,
        timestamp: new Date().toISOString()
    };

    let t1 = state.scores.team1Point;
    let t2 = state.scores.team2Point;
    if (winnerTeam === 1) t1++; else t2++;

    let gameWon = false;

    if (state.isFinalGame) {
        if (t1 >= 7 && t1 >= t2 + 2) {
            state.scores.team1Game++;
            gameWon = true;
        } else if (t2 >= 7 && t2 >= t1 + 2) {
            state.scores.team2Game++;
            gameWon = true;
        }
    } else {
        if (t1 >= 4 && t1 >= t2 + 2) {
            state.scores.team1Game++;
            gameWon = true;
        } else if (t2 >= 4 && t2 >= t1 + 2) {
            state.scores.team2Game++;
            gameWon = true;
        }
    }

    state.history.push(pointData);

    if (gameWon) {
        state.scores.team1Point = 0;
        state.scores.team2Point = 0;
        state.gameCount++;

        if (state.scores.team1Game === 4 || state.scores.team2Game === 4) {
            alert(`試合終了！ 勝者: ${state.scores.team1Game === 4 ? '自チーム' : '相手チーム'}`);
        } else if (state.scores.team1Game === 3 && state.scores.team2Game === 3) {
            state.isFinalGame = true;
            state.finalServerTeam = state.matchInfo.firstServerTeam;
            alert("ファイナルゲーム突入！");
        }
    } else {
        state.scores.team1Point = t1;
        state.scores.team2Point = t2;
    }

    determineServer();

    state.currentSelection.val = null;
    els.detailBtns.forEach(b => b.classList.remove('selected'));
    els.selectedDisplay.textContent = '-';
    els.serveIn.checked = true;

    saveState();
    updateUI();
}

function undoPoint() {
    if (state.history.length === 0) return;
    state.history.pop();
    recalcScoreFromHistory();
    saveState();
    updateUI();
}

function recalcScoreFromHistory() {
    state.scores = { team1Game: 0, team2Game: 0, team1Point: 0, team2Point: 0 };
    state.gameCount = 1;
    state.currentServerId = 1;
    state.server = 1;
    state.isFinalGame = false;
    state.finalServerTeam = null;

    state.history.forEach(h => {
        state.currentServerId = h.serverId;
        state.server = h.serverTeam;

        let t1 = state.scores.team1Point;
        let t2 = state.scores.team2Point;
        if (h.winnerTeam === 1) t1++; else t2++;

        let gameFinished = false;
        if (state.isFinalGame) {
            if (t1 >= 7 && t1 >= t2 + 2) { state.scores.team1Game++; gameFinished = true; }
            else if (t2 >= 7 && t2 >= t1 + 2) { state.scores.team2Game++; gameFinished = true; }
        } else {
            if (t1 >= 4 && t1 >= t2 + 2) { state.scores.team1Game++; gameFinished = true; }
            else if (t2 >= 4 && t2 >= t1 + 2) { state.scores.team2Game++; gameFinished = true; }
        }

        if (gameFinished) {
            state.scores.team1Point = 0;
            state.scores.team2Point = 0;
            state.gameCount++;
            if (state.scores.team1Game === 3 && state.scores.team2Game === 3) {
                state.isFinalGame = true;
                state.finalServerTeam = state.matchInfo.firstServerTeam;
            }
        } else {
            state.scores.team1Point = t1;
            state.scores.team2Point = t2;
        }
    });
    determineServer();
}

function getPlayerName(id) {
    const key = PLAYERS[id].nameKey;
    return state.matchInfo[key] || PLAYERS[id].label;
}

function updateUI() {
    els.displayTeam1.textContent = state.matchInfo.teamName || "自チーム";
    els.displayTeam2.textContent = state.matchInfo.opponentTeamName || "相手チーム";

    document.querySelectorAll('.player-btn[data-player="1"]').forEach(b => b.textContent = getPlayerName(1));
    document.querySelectorAll('.player-btn[data-player="2"]').forEach(b => b.textContent = getPlayerName(2));
    document.querySelectorAll('.player-btn[data-player="3"]').forEach(b => b.textContent = getPlayerName(3));
    document.querySelectorAll('.player-btn[data-player="4"]').forEach(b => b.textContent = getPlayerName(4));

    // Disable buttons for player 2 and 4 if Singles
    if (isSingles()) {
        document.querySelectorAll('.player-btn[data-player="2"]').forEach(b => {
            b.disabled = true;
            b.style.opacity = '0.3';
        });
        document.querySelectorAll('.player-btn[data-player="4"]').forEach(b => {
            b.disabled = true;
            b.style.opacity = '0.3';
        });
    } else {
        document.querySelectorAll('.player-btn[data-player="2"]').forEach(b => {
            b.disabled = false;
            b.style.opacity = '1';
        });
        document.querySelectorAll('.player-btn[data-player="4"]').forEach(b => {
            b.disabled = false;
            b.style.opacity = '1';
        });
    }


    els.scoreGames1.textContent = state.scores.team1Game;
    els.scoreGames2.textContent = state.scores.team2Game;
    els.scorePoints1.textContent = state.scores.team1Point;
    els.scorePoints2.textContent = state.scores.team2Point;

    if (state.scores.team1Game === 4 || state.scores.team2Game === 4) {
        const winner = state.scores.team1Game === 4 ? (state.matchInfo.teamName || "自チーム") : (state.matchInfo.opponentTeamName || "相手チーム");
        els.currentGameNumber.textContent = `WINNER: ${winner}`;
        els.currentGameNumber.style.color = "#eab308";
    } else {
        els.currentGameNumber.textContent = state.isFinalGame ? "Final Game" : `第${state.gameCount}ゲーム`;
        els.currentGameNumber.style.color = "";
    }

    if (els.serverSelectBtn) {
        const srvName = getPlayerName(state.currentServerId);
        els.serverSelectBtn.textContent = `${srvName} (Tap to change)`;
    }

    if (state.server === 1) {
        els.serverInd1.classList.remove('hidden');
        els.serverInd2.classList.add('hidden');
    } else {
        els.serverInd1.classList.add('hidden');
        els.serverInd2.classList.remove('hidden');
    }

    renderHistory();
    els.inputs.matchDate.value = state.matchInfo.date;
}

function renderHistory() {
    els.historyList.innerHTML = '';
    [...state.history].reverse().forEach(h => {
        const row = document.createElement('tr');
        const actor = getPlayerName(h.actorId);
        row.innerHTML = `
            <td>${h.gameCount}</td>
            <td>${h.currentPointsT1}-${h.currentPointsT2}</td>
            <td>${h.detailType}:${h.detailVal}</td>
            <td>${actor}</td>
            <td>${h.serveStatus}</td>
        `;
        els.historyList.appendChild(row);
    });
}

function calculateStatsFor(historyData) {
    const stats = {
        1: { serveTotal: 0, serveIn: 0, points: 0, miss: 0 },
        2: { serveTotal: 0, serveIn: 0, points: 0, miss: 0 },
        3: { serveTotal: 0, serveIn: 0, points: 0, miss: 0 },
        4: { serveTotal: 0, serveIn: 0, points: 0, miss: 0 }
    };

    historyData.forEach(h => {
        if (stats[h.serverId]) {
            stats[h.serverId].serveTotal++;
            if (h.serveStatus === 'O') stats[h.serverId].serveIn++;
        }
        if (stats[h.actorId]) {
            if (h.detailType === 'P') stats[h.actorId].points++;
            else if (h.detailType === 'R') stats[h.actorId].miss++;
        }
    });
    return stats;
}

function calculateStats() {
    return calculateStatsFor(state.history);
}

function renderStats() {
    const stats = calculateStats();
    els.statsList.innerHTML = '';
    Object.keys(stats).forEach(id => {
        if (isSingles() && (id === "2" || id === "4")) return; // Skip display for Singles
        const s = stats[id];
        const name = getPlayerName(id);
        const servePct = s.serveTotal > 0 ? ((s.serveIn / s.serveTotal) * 100).toFixed(1) : '-';
        const row = document.createElement('tr');
        row.innerHTML = `<td>${name}</td><td>${servePct}% (${s.serveIn}/${s.serveTotal})</td><td>${s.points}</td><td>${s.miss}</td>`;
        els.statsList.appendChild(row);
    });
}

function finishAndNextMatch() {
    if (state.history.length === 0) {
        alert("記録がないため、保存せずにリセットしますか？");
        if (!confirm("本当にリセットしますか？")) return;
    } else {
        if (!confirm("現在の試合を保存して、次の試合へ進みますか？\n（チーム名などは保持されます）")) return;

        const matchData = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            matchInfo: JSON.parse(JSON.stringify(state.matchInfo)),
            scores: JSON.parse(JSON.stringify(state.scores)),
            history: JSON.parse(JSON.stringify(state.history))
        };
        state.savedMatches.push(matchData);
    }

    state.scores = { team1Game: 0, team2Game: 0, team1Point: 0, team2Point: 0 };
    state.history = [];
    state.gameCount = 1;
    state.isFinalGame = false;
    state.server = 1;
    state.currentServerId = 1;
    state.currentSelection = { type: null, val: null };
    state.finalServerTeam = null;

    els.detailBtns.forEach(b => b.classList.remove('selected'));
    els.selectedDisplay.textContent = '-';
    if (els.serveIn) els.serveIn.checked = true;

    saveState();
    updateUI();
    alert("試合を保存し、リセットしました。履歴から確認できます。");
}

function renderSavedMatches() {
    if (!els.savedMatchesList) return;
    els.savedMatchesList.innerHTML = '';
    if (state.savedMatches.length === 0) {
        els.savedMatchesList.innerHTML = '<li style="padding:1rem; text-align:center; color:#ccc;">保存された試合はありません</li>';
        return;
    }
    [...state.savedMatches].reverse().forEach((m) => {
        const li = document.createElement('li');
        li.style.background = 'rgba(255,255,255,0.05)';
        li.style.marginBottom = '0.5rem';
        li.style.padding = '0.5rem';
        li.style.borderRadius = '8px';
        const dateStr = new Date(m.timestamp).toLocaleString();
        const scoreStr = `${m.matchInfo.teamName || '自'} vs ${m.matchInfo.opponentTeamName || '他'} (${m.scores.team1Game} - ${m.scores.team2Game})`;

        li.innerHTML = `
            <div style="font-weight:bold; font-size:0.9rem;">${scoreStr}</div>
            <div style="font-size:0.8rem; color:#aaa; margin-bottom:0.5rem;">${dateStr} - ${m.matchInfo.matchName || 'No Name'}</div>
            <button class="ai-analyze-btn small-btn" style="background:var(--accent-color); color:#0f172a; border:none; padding:0.3rem 0.8rem; border-radius:4px; cursor:pointer; font-weight:bold; font-size:0.8rem;">🤖 AIコーチのアドバイス</button>
        `;

        // Bind click event for dynamic button
        const btn = li.querySelector('.ai-analyze-btn');
        btn.addEventListener('click', () => analyzeMatchWithGemini(m));

        els.savedMatchesList.appendChild(li);
    });
}

function clearHistory() {
    if (confirm("全ての履歴を削除しますか？\n（復元できません）")) {
        state.savedMatches = [];
        saveState();
        renderSavedMatches();
    }
}

function exportExcel(historyData, matchInfoData, scoresData) {
    const history = historyData || state.history;
    const info = matchInfoData || state.matchInfo;
    const scores = scoresData || state.scores;

    if (!history || history.length === 0) {
        alert("データがありません。");
        return;
    }

    const getPName = (id, mInfo) => {
        const key = PLAYERS[id].nameKey;
        return mInfo[key] || PLAYERS[id].label;
    };

    const infoData = [
        ["大会名", info.matchName],
        ["日付", info.date],
        ["場所", info.place],
        ["記録者", info.recorder],
        ["自チーム", info.teamName],
        ["自 後衛", getPName(1, info)],
        ["自 前衛", getPName(2, info)],
        ["相手チーム", info.opponentTeamName],
        ["相手 後衛", getPName(3, info)],
        ["相手 前衛", getPName(4, info)],
        ["スコア", `${scores.team1Game} - ${scores.team2Game}`]
    ];

    const logHeader = ["Game", "Score", "Type", "Val", "Player", "Server", "1stServe", "Winner"];
    const logData = history.map(h => [
        h.gameCount,
        `${h.currentPointsT1}-${h.currentPointsT2}`,
        h.detailType === 'R' ? 'M' : h.detailType,
        h.detailVal,
        getPName(h.actorId, info),
        getPName(h.serverId, info),
        h.serveStatus,
        h.winnerTeam === 1 ? (info.teamName || '自') : (info.opponentTeamName || '他')
    ]);

    const stats = calculateStatsFor(history);
    const statsHeader = ["Player", "1st Serve Match", "1st Serve Include", "1st Serve %", "Points", "Misses"];
    const statsData = Object.keys(stats).map(id => {
        const s = stats[id];
        const pct = s.serveTotal > 0 ? ((s.serveIn / s.serveTotal) * 100).toFixed(1) + '%' : '-';
        return [getPName(id, info), s.serveIn, s.serveTotal, pct, s.points, s.miss];
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(infoData), "INFO");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([logHeader, ...logData]), "LOG");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([statsHeader, ...statsData]), "STATS");

    XLSX.writeFile(wb, `soft_tennis_${info.matchName || 'match'}_${info.date}.xlsx`);
}

function exportAllExcel() {
    if (state.savedMatches.length === 0) {
        alert("履歴がありません。");
        return;
    }

    const wb = XLSX.utils.book_new();

    const summaryHeader = [
        "ID", "Date", "Match Name", "Team1", "Team2", "Score", "Winner",
        "T1 Back 1st%", "T1 Back Pt", "T1 Back M",
        "T1 Front 1st%", "T1 Front Pt", "T1 Front M",
        "T2 Back 1st%", "T2 Back Pt", "T2 Back M",
        "T2 Front 1st%", "T2 Front Pt", "T2 Front M",
    ];

    const summaryData = state.savedMatches.map(m => {
        const stats = calculateStatsFor(m.history);
        const getStatsCols = (id) => {
            const s = stats[id];
            const pct = s.serveTotal > 0 ? ((s.serveIn / s.serveTotal) * 100).toFixed(0) + '%' : '-';
            return [pct, s.points, s.miss];
        };

        return [
            m.id,
            m.matchInfo.date,
            m.matchInfo.matchName,
            m.matchInfo.teamName,
            m.matchInfo.opponentTeamName,
            `${m.scores.team1Game} - ${m.scores.team2Game}`,
            m.scores.team1Game > m.scores.team2Game ? m.matchInfo.teamName : m.matchInfo.opponentTeamName,
            ...getStatsCols(1),
            ...getStatsCols(2),
            ...getStatsCols(3),
            ...getStatsCols(4)
        ];
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([summaryHeader, ...summaryData]), "Summary");

    const allLogsHeader = ["MatchName", "Winner", "Game", "Score", "Type", "Val", "Player", "Server"];
    let allLogs = [];

    state.savedMatches.forEach(m => {
        const getPName = (id) => {
            const key = PLAYERS[id].nameKey;
            return m.matchInfo[key] || PLAYERS[id].label;
        };
        const winnerName = m.scores.team1Game > m.scores.team2Game ? m.matchInfo.teamName : m.matchInfo.opponentTeamName;

        m.history.forEach((h, index) => {
            const isFirstRow = index === 0;
            const typeStr = h.detailType === 'R' ? 'M' : h.detailType;
            allLogs.push([
                isFirstRow ? m.matchInfo.matchName : "",
                isFirstRow ? winnerName : "",
                h.gameCount,
                `${h.currentPointsT1}-${h.currentPointsT2}`,
                typeStr,
                h.detailVal,
                getPName(h.actorId),
                getPName(h.serverId)
            ]);
        });
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([allLogsHeader, ...allLogs]), "All_Logs");
    XLSX.writeFile(wb, `soft_tennis_history_export_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// AI Analysis Logic
async function analyzeMatchWithGemini(matchData) {
    if (!state.apiKey) {
        alert("設定画面(⚙️)からGemini APIキーを設定してください。");
        return;
    }

    els.aiContent.textContent = "";
    els.aiLoading.classList.remove('hidden');
    els.aiResultPanel.classList.remove('hidden');

    try {
        const info = matchData.matchInfo;
        const stats = calculateStatsFor(matchData.history);
        const scoreStr = `${matchData.scores.team1Game} - ${matchData.scores.team2Game}`;
        const winner = matchData.scores.team1Game > matchData.scores.team2Game ? (info.teamName || '自チーム') : (info.opponentTeamName || '相手チーム');

        const singleMode = (info.player2 === '' && info.opponent2 === '');

        const formatStats = (id) => {
            if (singleMode && (id === "2" || id === "4")) return null;
            const s = stats[id];
            const name = info[PLAYERS[id].nameKey] || PLAYERS[id].label;
            const pct = s.serveTotal > 0 ? ((s.serveIn / s.serveTotal) * 100).toFixed(1) : 0;
            return `${name}: FirstServe ${pct}% (${s.serveIn}/${s.serveTotal}), Points ${s.points}, Misses ${s.miss}`;
        };

        const prompt = `
あなたはプロのソフトテニスコーチです。以下の試合記録を分析し、自チーム（${info.teamName || '自チーム'}）に対する的確なアドバイスと、試合の総評を行ってください。
特に、勝敗を分けたポイント、プレイヤーごとの課題（サーブ成功率やミスの傾向）、次の練習で意識すべき点を具体的に指摘してください。
${singleMode ? '※この試合はシングルスです。' : ''}

基本情報:
- 大会名: ${info.matchName}
- 日付: ${info.date}
- スコア: ${scoreStr} (勝者: ${winner})
- 天候: ${info.weather}, 風: ${info.wind}

スタッツ:
- ${formatStats(1)} (自 後衛)
${singleMode ? '' : `- ${formatStats(2)} (自 前衛)`}
- ${formatStats(3)} (相手 後衛)
${singleMode ? '' : `- ${formatStats(4)} (相手 前衛)`}

試合展開ログ (抜粋):
${matchData.history.map(h => `G${h.gameCount} ${h.currentPointsT1}-${h.currentPointsT2} : ${h.detailType}(${h.detailVal}) by ${PLAYERS[h.actorId].label}`).slice(-30).join('\n')}
(※ログは最後の30ポイントのみ)

出力フォーマット:
## 総評
(試合の全体的な流れと結果についてのコメント)

## 選手へのアドバイス
### ${info.player1 || '後衛'} (自 後衛)
- (良い点)
- (改善点)

${singleMode ? '' : `### ${info.player2 || '前衛'} (自 前衛)
- (良い点)
- (改善点)`}

## 次の練習に向けた提案
`;

        // Use direct REST API call instead of SDK
        const modelStr = state.aiModel || "gemini-1.5-flash";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelStr}:generateContent?key=${state.apiKey}`;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }]
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        const text = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0].text;

        if (!text) {
            throw new Error("AIからの応答が空でした。");
        }

        els.aiLoading.classList.add('hidden');
        els.aiContent.textContent = text;

    } catch (error) {
        els.aiLoading.classList.add('hidden');
        console.error(error);
        els.aiContent.textContent = `エラーが発生しました: ${error.message}\n\n・APIキーが正しいか確認してください。\n・モデル名(${state.aiModel || "gemini-1.5-flash"})が利用可能か確認してください。\n・インターネット接続を確認してください。`;
    }
}

// Check available models from API
async function checkAvailableModels() {
    const key = els.apiKeyInput.value.trim();
    if (!key) {
        alert("先にAPIキーを入力してください。");
        return;
    }

    els.checkModelsBtn.textContent = "確認中...";
    els.checkModelsBtn.disabled = true;

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
        if (!response.ok) {
            throw new Error(`Error ${response.status}`);
        }
        const data = await response.json();
        const models = data.models || [];

        // Filter models that support generateContent
        const validModels = models
            .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent"))
            .map(m => m.name.replace("models/", "")); // remove prefix for display

        if (validModels.length === 0) {
            alert("利用可能なモデルが見つかりませんでした。");
        } else {
            const chosen = validModels.includes('gemini-1.5-flash') ? 'gemini-1.5-flash' :
                validModels.includes('gemini-pro') ? 'gemini-pro' : validModels[0];

            const msg = `利用可能なモデル:\n${validModels.join('\n')}\n\n「${chosen}」を設定しますか？`;
            if (confirm(msg)) {
                els.aiModelInput.value = chosen;
            }
        }
    } catch (e) {
        alert(`モデルリストの取得に失敗しました。\nAPIキーが正しいか確認してください。\nError: ${e.message}`);
    } finally {
        els.checkModelsBtn.textContent = "モデル確認";
        els.checkModelsBtn.disabled = false;
    }
}

function saveState() {
    localStorage.setItem('softTennisGemini3_v1', JSON.stringify(state)); // ID updated
}

function loadState() {
    const saved = localStorage.getItem('softTennisGemini3_v1'); // ID updated
    if (saved) {
        const parsed = JSON.parse(saved);
        Object.assign(state, { apiKey: '', aiModel: 'gemini-1.5-flash' }, parsed);
        if (!state.savedMatches) state.savedMatches = [];
        if (els.inputs) {
            for (const key in els.inputs) {
                if (state.matchInfo[key] !== undefined) {
                    els.inputs[key].value = state.matchInfo[key];
                }
            }
        }
        if (state.matchInfo.firstServerTeam) {
            const radio = document.querySelector(`input[name="first_server"][value="${state.matchInfo.firstServerTeam}"]`);
            if (radio) radio.checked = true;
        }
    }
}

document.addEventListener('DOMContentLoaded', init);
