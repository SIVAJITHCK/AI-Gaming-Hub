// Tic-Tac-Toe with AI - cleaned and refactored

const cells = Array.from(document.querySelectorAll('.cell'));
const moveSound = new Audio('sounds/move.mp3');
const winSound = new Audio('sounds/win.mp3');
const clickSound = new Audio('sounds/click.mp3');
const themeSound = new Audio('sounds/theme.mp3');

const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDrawEl = document.getElementById('scoreDraw');
const statsEl = document.getElementById('stats');
const turnEl = document.getElementById('turn');
const gameModeEl = document.getElementById('gameMode');
const difficultyEl = document.getElementById('difficulty');

const STORAGE = {
    X: 'xWins',
    O: 'oWins',
    D: 'draws',
    G: 'gamesPlayed',
    THEME: 'ttt_theme',
    DARK: 'ttt_dark',
    SOUND: 'ttt_sound'
};

const winPatterns = [
    [0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]
];

let state = {
    currentPlayer: 'X',
    gameOver: false,
    xWins: Number(localStorage.getItem(STORAGE.X)) || 0,
    oWins: Number(localStorage.getItem(STORAGE.O)) || 0,
    draws: Number(localStorage.getItem(STORAGE.D)) || 0,
    gamesPlayed: Number(localStorage.getItem(STORAGE.G)) || 0,
    hasPlayedOutcomeSound: false,
    soundEnabled: localStorage.getItem(STORAGE.SOUND) !== '0'
};

function init() {
    updateScoreboard();
    cells.forEach(cell => {
        cell.addEventListener('click', () => handleCellClick(cell));
    });

    // Restore theme/dark-mode
    const savedTheme = localStorage.getItem(STORAGE.THEME) || 'classic';
    const savedDark = localStorage.getItem(STORAGE.DARK) === '1';
    document.body.classList.add(savedTheme);
    if (savedDark) document.body.classList.add('dark-mode');

    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) themeSelect.value = savedTheme;

    if (gameModeEl && !gameModeEl.value) gameModeEl.value = 'human';
    if (difficultyEl && !difficultyEl.value) difficultyEl.value = 'easy';

    updateSoundButton();
    updateDarkModeButton();
    addUiListeners();
    turnEl.textContent = `Turn: ${state.currentPlayer}`;
}

function addUiListeners() {
    const restartBtn = document.getElementById('restartBtn');
    const resetBtn = document.getElementById('resetBtn');
    const darkModeBtn = document.getElementById('darkModeBtn');
    const soundBtn = document.getElementById('soundBtn');
    const themeSelect = document.getElementById('themeSelect');

    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            playSound(clickSound);
            restartGame();
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            playSound(clickSound);
            resetStats();
        });
    }

    if (darkModeBtn) {
        darkModeBtn.addEventListener('click', () => {
            playSound(clickSound);
            toggleDarkMode();
        });
    }

    if (soundBtn) {
        soundBtn.addEventListener('click', () => toggleSound());
    }

    if (themeSelect) {
        themeSelect.addEventListener('change', event => {
            playSound(clickSound);
            changeTheme(event.target.value);
        });
    }

    if (gameModeEl) {
        gameModeEl.addEventListener('change', () => playSound(clickSound));
    }

    if (difficultyEl) {
        difficultyEl.addEventListener('change', () => playSound(clickSound));
    }
}

function handleCellClick(cell) {
    if (state.gameOver) return;
    if (cell.textContent.trim() !== '') return;

    placeMark(cell, state.currentPlayer);
    playSound(moveSound);

    if (checkWinner()) return;

    // Toggle player
    state.currentPlayer = state.currentPlayer === 'X' ? 'O' : 'X';
    turnEl.textContent = `Turn: ${state.currentPlayer}`;

    // If AI mode and it's O's turn, let AI act
    if (gameModeEl.value === 'ai' && state.currentPlayer === 'O' && !state.gameOver) {
        setTimeout(aiMove, 400);
    }
}

function placeMark(cell, mark) {
    cell.textContent = mark;
}

function checkWinner() {
    for (let pattern of winPatterns) {
        const [i,j,k] = pattern;
        const a = cells[i].textContent;
        const b = cells[j].textContent;
        const c = cells[k].textContent;

        if (a && a === b && b === c) {
            // highlight
            cells[i].classList.add('win');
            cells[j].classList.add('win');
            cells[k].classList.add('win');

            // outcome
            handleWin(a);
            return true;
        }
    }

    // Draw check
    if (cells.every(cell => cell.textContent.trim() !== '')) {
        handleDraw();
        return true;
    }

    return false;
}

function handleWin(winner) {
    if (state.gameOver) return;
    state.gameOver = true;
    state.gamesPlayed += 1;
    state.hasPlayedOutcomeSound = false;

    if (winner === 'X') {
        state.xWins += 1;
        localStorage.setItem(STORAGE.X, state.xWins);
    } else {
        state.oWins += 1;
        localStorage.setItem(STORAGE.O, state.oWins);
    }

    localStorage.setItem(STORAGE.G, state.gamesPlayed);
    updateScoreboard();
    playOutcomeSound(winSound);
    setTimeout(() => showGameOver(`${winner} wins!`), 50);
}

function handleDraw() {
    if (state.gameOver) return;
    state.gameOver = true;
    state.draws += 1;
    state.gamesPlayed += 1;
    localStorage.setItem(STORAGE.D, state.draws);
    localStorage.setItem(STORAGE.G, state.gamesPlayed);
    updateScoreboard();
    playOutcomeSound(clickSound);
    setTimeout(() => showGameOver("It's a draw!"), 50);
}

function playSound(sound) {
    if (!sound) return;
    try {
        sound.pause();
        sound.currentTime = 0;
        if (state.soundEnabled) {
            sound.play();
        }
    } catch (e) {
        // ignore play errors
    }
}

function playOutcomeSound(sound) {
    if (state.hasPlayedOutcomeSound) return;
    playSound(sound);
    state.hasPlayedOutcomeSound = true;
}

function aiMove() {
    if (state.gameOver) return;

    const emptyCells = cells.filter(c => c.textContent.trim() === '');
    if (emptyCells.length === 0) return;

    let chosen;
    if (difficultyEl.value === 'easy') {
        chosen = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    } else {
        chosen = getBestMove();
    }

    if (!chosen) return;
    placeMark(chosen, 'O');
    playSound(moveSound);

    if (checkWinner()) return;

    state.currentPlayer = 'X';
    turnEl.textContent = `Turn: ${state.currentPlayer}`;
}

function getBestMove() {
    // Win if possible
    for (let pattern of winPatterns) {
        const [i,j,k] = pattern;
        const vals = [cells[i].textContent, cells[j].textContent, cells[k].textContent];
        if (vals.filter(v => v === 'O').length === 2 && vals.includes('')) {
            if (!cells[i].textContent) return cells[i];
            if (!cells[j].textContent) return cells[j];
            return cells[k];
        }
    }

    // Block X
    for (let pattern of winPatterns) {
        const [i,j,k] = pattern;
        const vals = [cells[i].textContent, cells[j].textContent, cells[k].textContent];
        if (vals.filter(v => v === 'X').length === 2 && vals.includes('')) {
            if (!cells[i].textContent) return cells[i];
            if (!cells[j].textContent) return cells[j];
            return cells[k];
        }
    }

    // Otherwise pick center, corners, then sides
    const order = [4,0,2,6,8,1,3,5,7];
    for (let idx of order) {
        if (!cells[idx].textContent) return cells[idx];
    }

    return cells.find(c => c.textContent.trim() === '');
}

function restartGame() {
    const overlay = document.getElementById('gameOverOverlay');
    if (overlay) overlay.remove();

    const popup = document.getElementById('gameOverPopup');
    if (popup) popup.remove();

    cells.forEach(cell => {
        cell.textContent = '';
        cell.classList.remove('win');
    });
    state.gameOver = false;
    state.currentPlayer = 'X';
    state.hasPlayedOutcomeSound = false;
    turnEl.textContent = `Turn: ${state.currentPlayer}`;
}

function resetStats() {
    state.xWins = 0;
    state.oWins = 0;
    state.draws = 0;
    state.gamesPlayed = 0;
    localStorage.setItem(STORAGE.X, 0);
    localStorage.setItem(STORAGE.O, 0);
    localStorage.setItem(STORAGE.D, 0);
    localStorage.setItem(STORAGE.G, 0);
    updateScoreboard();
    restartGame();
}

function toggleDarkMode() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem(STORAGE.DARK, isDark ? '1' : '0');
    updateDarkModeButton();
}

function changeTheme(theme) {
    document.body.classList.remove('classic','blue','green');
    if (theme) document.body.classList.add(theme);
    localStorage.setItem(STORAGE.THEME, theme);
    playSound(themeSound);
}

function updateScoreboard() {
    scoreXEl.textContent = `X Wins: ${state.xWins}`;
    scoreOEl.textContent = `O Wins: ${state.oWins}`;
    scoreDrawEl.textContent = `Draws: ${state.draws}`;
    statsEl.textContent = `Games Played: ${state.gamesPlayed}`;
}

function updateSoundButton() {
    const soundBtn = document.getElementById('soundBtn');
    if (!soundBtn) return;
    soundBtn.textContent = state.soundEnabled ? '🔊 Sound On' : '🔇 Sound Off';
}

function updateDarkModeButton() {
    const darkModeBtn = document.getElementById('darkModeBtn');
    if (!darkModeBtn) return;
    darkModeBtn.textContent = document.body.classList.contains('dark-mode') ? 'Light Mode' : 'Dark Mode';
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);

function showGameOver(message) {
    const overlay = document.getElementById('gameOverOverlay');
    if (overlay) overlay.remove();

    const popup = document.getElementById('gameOverPopup');
    if (popup) popup.remove();

    const overlayDiv = document.createElement('div');
    overlayDiv.id = 'gameOverOverlay';
    overlayDiv.style.position = 'fixed';
    overlayDiv.style.top = '0';
    overlayDiv.style.left = '0';
    overlayDiv.style.width = '100%';
    overlayDiv.style.height = '100%';
    overlayDiv.style.background = 'rgba(0, 0, 0, 0.5)';
    overlayDiv.style.zIndex = '999';

    const resultDiv = document.createElement('div');
    resultDiv.id = 'gameOverPopup';
    resultDiv.style.position = 'fixed';
    resultDiv.style.top = '50%';
    resultDiv.style.left = '50%';
    resultDiv.style.transform = 'translate(-50%, -50%)';
    resultDiv.style.background = '#fff';
    resultDiv.style.color = '#000';
    resultDiv.style.padding = '24px';
    resultDiv.style.border = '3px solid #000';
    resultDiv.style.borderRadius = '12px';
    resultDiv.style.textAlign = 'center';
    resultDiv.style.zIndex = '1000';
    resultDiv.style.minWidth = '260px';

    const title = document.createElement('h2');
    title.textContent = message;

    const playAgainButton = document.createElement('button');
    playAgainButton.textContent = 'Play Again';
    playAgainButton.style.margin = '8px';
    playAgainButton.addEventListener('click', () => {
        playSound(clickSound);
        restartGame();
    });

    const closeButton = document.createElement('button');
    closeButton.textContent = 'Close';
    closeButton.style.margin = '8px';
    closeButton.addEventListener('click', () => {
        playSound(clickSound);
        closeGameOver();
    });

    resultDiv.addEventListener('click', event => event.stopPropagation());
    overlayDiv.addEventListener('click', closeGameOver);

    resultDiv.appendChild(title);
    resultDiv.appendChild(playAgainButton);
    resultDiv.appendChild(closeButton);

    document.body.appendChild(overlayDiv);
    document.body.appendChild(resultDiv);
}

function closeGameOver() {
    const overlay = document.getElementById('gameOverOverlay');
    const popup = document.getElementById('gameOverPopup');
    if (overlay) overlay.remove();
    if (popup) popup.remove();
}

function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    localStorage.setItem(STORAGE.SOUND, state.soundEnabled ? '1' : '0');
    updateSoundButton();
    if (state.soundEnabled) playSound(clickSound);
}

