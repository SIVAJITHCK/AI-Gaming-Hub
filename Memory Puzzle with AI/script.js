// Memory Puzzle with AI - Refactored
// Handles shuffle, flips, matching, AI (easy/hard), sounds, timer, themes, and storage

document.addEventListener('DOMContentLoaded', () => {
    initGame();
});

// DOM
const cards = Array.from(document.querySelectorAll('.card'));
const movesEl = document.getElementById('moves');
const timerEl = document.getElementById('timer');
const playerScoreEl = document.getElementById('playerScore');
const aiScoreEl = document.getElementById('aiScore');
const bestScoreEl = document.getElementById('bestScore');
const gamesPlayedEl = document.getElementById('gamesPlayed');
const gameModeEl = document.getElementById('gameMode');
const difficultyEl = document.getElementById('difficulty');
const themeSelectEl = document.getElementById('themeSelect');

// Sounds
const flipSound = new Audio('sounds/flip.mp3');
const winSound = new Audio('sounds/win.mp3');
const clickSound = new Audio('sounds/click.mp3');
const themeSound = new Audio('sounds/theme.mp3');

// State
let emojiPairs = [
    '🚀','🚀','🤖','🤖','👾','👾','🛸','🛸','🌌','🌌','⭐','⭐','☄️','☄️','🛰️','🛰️'
];
let cardEmojis = []; // assigned to cards by index
let firstIndex = null;
let secondIndex = null;
let moves = 0;
let matchedPairs = 0;
let playerScore = 0;
let aiScore = 0;
let currentTurn = 'player'; // 'player' or 'ai' or 'player2' for human vs human second
let timer = 0;
let timerInterval = null;
let timerRunning = false;
let gameOver = false;
let aiThinking = false;
let aiMemory = {}; // emoji -> Set of indices seen (not matched)

// Persistence
let _bestRaw = localStorage.getItem('bestScore');
let bestScore = _bestRaw !== null ? Number(_bestRaw) : null;
let gamesPlayed = Number(localStorage.getItem('gamesPlayed')) || 0;
let soundEnabled = localStorage.getItem('mp_sound') !== '0';
let savedTheme = localStorage.getItem('mp_theme') || '';

function initGame() {
    // initialize UI from storage
    if (bestScore !== null) bestScoreEl.textContent = 'Best Score: ' + bestScore;
    gamesPlayedEl.textContent = 'Games Played: ' + gamesPlayed;
    updateScoresUI();
    updateMovesUI();
    updateTimerUI();
    updateSoundButton();
    if (savedTheme) document.body.classList.add(savedTheme);
    if (themeSelectEl) themeSelectEl.value = savedTheme;

    // shuffle and assign
    shuffleEmojis();
    resetCards();

    // add listeners
    cards.forEach((card, idx) => {
        card.dataset.index = idx;
        card.addEventListener('click', () => handleCardClick(idx));
    });

    // buttons/events
    document.getElementById('soundBtn')?.addEventListener('click', () => { playClick(); toggleSound(); });
    document.getElementById('themeSelect')?.addEventListener('change', (e) => changeTheme(e.target.value));
    document.querySelector('button[onclick="restartGame()"]')?.addEventListener('click', () => { playClick(); restartGame(); });
    document.querySelector('button[onclick="toggleDarkMode()"]')?.addEventListener('click', () => { playClick(); toggleDarkMode(); });
}

function shuffleEmojis(){
    cardEmojis = emojiPairs.slice();
    // Fisher-Yates
    for (let i = cardEmojis.length -1; i>0; i--) {
        const j = Math.floor(Math.random() * (i+1));
        [cardEmojis[i], cardEmojis[j]] = [cardEmojis[j], cardEmojis[i]];
    }
    // reset aiMemory
    aiMemory = {};
}

function resetCards(){
    firstIndex = null; secondIndex = null;
    moves = 0; matchedPairs = 0; playerScore = 0; aiScore = 0;
    timer = 0; stopTimer(); timerRunning = false; gameOver = false; aiThinking = false;
    cards.forEach((card, idx) => {
        card.textContent = '?';
        card.classList.remove('matched','flipped');
        card.style.visibility = '';
        card.removeAttribute('data-matched');
    });
    updateMovesUI(); updateScoresUI(); updateTimerUI();
}

function handleCardClick(idx){
    if (gameOver || aiThinking) return;
    const card = cards[idx];
    if (!card) return;
    if (card.getAttribute('data-matched') === '1') return;
    if (card.classList.contains('flipped')) return;

    // reveal
    revealCard(idx);

    // start timer on first move
    if (!timerRunning) startTimer();

    if (firstIndex === null) {
        firstIndex = idx;
        return;
    }

    if (secondIndex === null && idx !== firstIndex) {
        secondIndex = idx;
        moves++;
        updateMovesUI();
        checkForMatch();
    }
}

function revealCard(idx){
    const card = cards[idx];
    card.textContent = cardEmojis[idx];
    card.classList.add('flipped');
    playFlip();
    // record in aiMemory
    const emoji = cardEmojis[idx];
    if (!aiMemory[emoji]) aiMemory[emoji] = new Set();
    aiMemory[emoji].add(idx);
}

function hideCard(idx){
    const card = cards[idx];
    if (!card) return;
    card.textContent = '?';
    card.classList.remove('flipped');
    // remove from aiMemory
    const emoji = cardEmojis[idx];
    if (aiMemory[emoji]) aiMemory[emoji].delete(idx);
}

function markMatched(i,j){
    cards[i].classList.add('matched');
    cards[j].classList.add('matched');
    cards[i].setAttribute('data-matched','1');
    cards[j].setAttribute('data-matched','1');
    // clear from aiMemory
    const em = cardEmojis[i];
    if (aiMemory[em]) aiMemory[em].delete(i); aiMemory[em]?.delete(j);
}

function checkForMatch(){
    const a = cardEmojis[firstIndex];
    const b = cardEmojis[secondIndex];
    if (a === b){
        // match
        matchedPairs++;
        markMatched(firstIndex, secondIndex);
        // assign scores
        if (gameModeEl.value === 'ai'){
            if (currentTurn === 'player') { playerScore++; }
            else { aiScore++; }
        } else {
            // human vs human: alternate names, treat aiScoreEl as player2
            if (currentTurn === 'player') playerScore++; else aiScore++;
            // in human mode, do not auto-switch to AI
        }
        updateScoresUI();
        firstIndex = null; secondIndex = null;

        if (matchedPairs === emojiPairs.length/2){
            // win
            onWin();
        } else {
            // if playing vs AI and it was player's turn, switch to AI
            if (gameModeEl.value === 'ai'){
                if (currentTurn === 'player') {
                    currentTurn = 'ai';
                    setTimeout(() => aiTurn(), 600);
                } else {
                    currentTurn = 'player';
                }
            } else {
                // human vs human: switch turn
                currentTurn = (currentTurn === 'player') ? 'ai' : 'player';
            }
        }

    } else {
        // mismatch: flip back after delay and switch turns appropriately
        const i = firstIndex, j = secondIndex;
        firstIndex = null; secondIndex = null;
        // during the flip-back, disable clicks
        aiThinking = true;
        setTimeout(() => {
            hideCard(i); hideCard(j);
            aiThinking = false;
            // switch turn
            if (gameModeEl.value === 'ai'){
                currentTurn = (currentTurn === 'player') ? 'ai' : 'player';
                if (currentTurn === 'ai') setTimeout(() => aiTurn(), 800);
            } else {
                currentTurn = (currentTurn === 'player') ? 'ai' : 'player';
            }
        }, 900);
    }
}

function aiTurn(){
    if (gameOver) return;
    aiThinking = true;
    if (difficultyEl.value === 'hard'){
        // look for known pair in aiMemory
        for (const emoji in aiMemory){
            const idxs = Array.from(aiMemory[emoji]).filter(i => cards[i].getAttribute('data-matched') !== '1');
            if (idxs.length >= 2){
                const [i,j] = idxs;
                // reveal with delays
                setTimeout(() => revealCard(i), 300);
                setTimeout(() => revealCard(j), 900);
                setTimeout(() => { checkAfterAi(i,j); }, 1500);
                return;
            }
        }
    }
    // otherwise pick random two distinct hidden indices
    const hidden = cards.map((c,idx) => ({c,idx})).filter(o => o.c.getAttribute('data-matched') !== '1' && o.c.textContent === '?').map(o=>o.idx);
    if (hidden.length < 2){ aiThinking = false; return; }
    const i = hidden[Math.floor(Math.random()*hidden.length)];
    let j = i;
    while (j === i && hidden.length>1) j = hidden[Math.floor(Math.random()*hidden.length)];
    setTimeout(() => revealCard(i), 300);
    setTimeout(() => revealCard(j), 900);
    setTimeout(() => { checkAfterAi(i,j); }, 1500);
}

function checkAfterAi(i,j){
    // If game ended while AI was thinking
    if (gameOver) { aiThinking = false; return; }
    // If they matched, checkForMatch expects firstIndex/secondIndex
    firstIndex = i; secondIndex = j;
    checkForMatch();
    aiThinking = false;
}

function onWin(){
    gameOver = true;
    stopTimer();
    playWin();
    gamesPlayed++;
    localStorage.setItem('gamesPlayed', gamesPlayed);
    gamesPlayedEl.textContent = 'Games Played: ' + gamesPlayed;
    // best score
    if (bestScore === null || moves < bestScore){
        bestScore = moves;
        localStorage.setItem('bestScore', bestScore);
        bestScoreEl.textContent = 'Best Score: ' + bestScore;
    }
    // show overlay
    showWinOverlay();
}

function showWinOverlay(){
    // simple overlay that can be closed
    const existing = document.getElementById('mp-overlay'); if (existing) existing.remove();
    const overlay = document.createElement('div'); overlay.id = 'mp-overlay';
    overlay.style.position = 'fixed'; overlay.style.top='0'; overlay.style.left='0'; overlay.style.width='100%'; overlay.style.height='100%'; overlay.style.background='rgba(0,0,0,0.5)'; overlay.style.zIndex='999';
    const box = document.createElement('div'); box.style.position='fixed'; box.style.top='50%'; box.style.left='50%'; box.style.transform='translate(-50%,-50%)'; box.style.background='#fff'; box.style.color='#000'; box.style.padding='20px'; box.style.borderRadius='8px';
    box.innerHTML = `<h2>🎉 You won!</h2><p>Moves: ${moves}</p>`;
    const playAgain = document.createElement('button'); playAgain.textContent='Play Again'; playAgain.style.margin='8px'; playAgain.addEventListener('click', ()=>{ playClick(); overlay.remove(); restartGame(); });
    const closeBtn = document.createElement('button'); closeBtn.textContent='Close'; closeBtn.style.margin='8px'; closeBtn.addEventListener('click', ()=>{ playClick(); overlay.remove(); });
    box.appendChild(playAgain); box.appendChild(closeBtn);
    overlay.appendChild(box); document.body.appendChild(overlay);
}

function startTimer(){ if (timerInterval) return; timerRunning = true; timerInterval = setInterval(()=>{ timer++; updateTimerUI(); },1000); }
function stopTimer(){ if (timerInterval){ clearInterval(timerInterval); timerInterval = null; timerRunning = false; } }
function resetTimer(){ stopTimer(); timer = 0; updateTimerUI(); }

function updateMovesUI(){ movesEl.textContent = 'Moves: ' + moves; }
function updateTimerUI(){ timerEl.textContent = 'Time: ' + timer + 's'; }
function updateScoresUI(){ playerScoreEl.textContent = 'Player: ' + playerScore; aiScoreEl.textContent = (gameModeEl.value === 'ai' ? 'AI: ' : 'Player 2: ') + aiScore; }

function restartGame(){ playClick(); shuffleEmojis(); resetCards(); }

function showHint(){ if (gameOver || aiThinking) return; aiThinking = true; // reveal all non-matched temporarily
    const toHide = [];
    cards.forEach((card,idx)=>{ if (card.getAttribute('data-matched')!=='1' && card.textContent === '?'){ card.textContent = cardEmojis[idx]; toHide.push(idx); } });
    setTimeout(()=>{ toHide.forEach(i=>{ if (cards[i].getAttribute('data-matched')!=='1') cards[i].textContent='?'; }); aiThinking = false; },2000);
}

function playFlip(){ if (!soundEnabled) return; try{ flipSound.pause(); flipSound.currentTime=0; flipSound.play(); }catch(e){} }
function playWin(){ if (!soundEnabled) return; try{ winSound.pause(); winSound.currentTime=0; winSound.play(); }catch(e){} }
function playClick(){ if (!soundEnabled) return; try{ clickSound.pause(); clickSound.currentTime=0; clickSound.play(); }catch(e){} }

function toggleSound(){ soundEnabled = !soundEnabled; localStorage.setItem('mp_sound', soundEnabled ? '1' : '0'); updateSoundButton(); }
function updateSoundButton(){ const b = document.getElementById('soundBtn'); if (b) b.textContent = soundEnabled ? '🔊 Sound On' : '🔇 Sound Off'; }

function changeTheme(theme){ playClick(); // remove previous theme classes
    document.body.classList.remove('blue','green','purple');
    if (theme) document.body.classList.add(theme);
    localStorage.setItem('mp_theme', theme || '');
}

function toggleDarkMode(){ document.body.classList.toggle('dark'); }

// expose some functions to inline HTML (minimal)
window.restartGame = restartGame;
window.toggleDarkMode = toggleDarkMode;
window.changeTheme = (val) => changeTheme(val || '');
window.showHint = showHint;
window.toggleSound = toggleSound;
