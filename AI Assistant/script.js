// Echo AI Assistant - cleaned
const sendSound = new Audio('sounds/send.mp3');
const receiveSound = new Audio('sounds/receive.mp3');
const clickSound = new Audio('sounds/click.mp3');
const themeSound = new Audio('sounds/theme.mp3');

let soundEnabled = localStorage.getItem('echo_sound') !== '0';

function playSound(sound){
    if (!soundEnabled || !sound) return;
    try{ sound.pause(); sound.currentTime = 0; sound.play().catch(()=>{}); }catch(e){}
}

function appendMessage(who, text, isTyping=false){
    const chat = document.getElementById('chat');
    const wrapper = document.createElement('div');
    wrapper.className = 'chat-line';
    const whoEl = document.createElement('b'); whoEl.textContent = who + ': ';
    const textEl = document.createElement('span'); textEl.innerHTML = text;
    wrapper.appendChild(whoEl); wrapper.appendChild(textEl);
    if (isTyping) wrapper.id = 'typing';
    chat.appendChild(wrapper);
    chat.scrollTop = chat.scrollHeight;
}

function answerQuestion(){
    const input = document.getElementById('question');
    const q = (input.value || '').trim();
    if (!q) return;
    playSound(sendSound);
    appendMessage('You', escapeHtml(q));
    appendMessage('Echo', 'Typing...', true);

    // simple local fallback responses (gaming coach)
    let answer = 'I am still learning. Try asking about game strategies.';
    const ql = q.toLowerCase();
    if (ql.includes('chess')) answer = 'Chess tip: control the center and develop knights before bishops.';
    else if (ql.includes('memory')) answer = 'Memory tip: try to remember positions in pairs and scan systematically.';
    else if (ql.includes('tic') || ql.includes('tick')) answer = 'Tic-Tac-Toe tip: take the center when possible.';
    else if (ql.includes('hard ai') || ql.includes('hard')) answer = 'Hard AI usually evaluates board states and prioritizes winning moves.';
    else if (ql.includes('which game')) answer = 'Try Memory Puzzle for a quick challenge, Chess for deep strategy.';

    setTimeout(()=>{
        const typing = document.getElementById('typing');
        if (typing) typing.remove();
        appendMessage('Echo', escapeHtml(answer));
        playSound(receiveSound);
        saveChat();
    }, 900 + Math.min(1500, q.length * 20));
    input.value = '';
}

function saveChat(){
    localStorage.setItem('chatHistory', document.getElementById('chat').innerHTML);
}

function loadChat(){
    const html = localStorage.getItem('chatHistory') || '';
    document.getElementById('chat').innerHTML = html;
}

function clearChat(){ playSound(clickSound); document.getElementById('chat').innerHTML = ''; localStorage.removeItem('chatHistory'); }

function toggleDarkMode(){ document.body.classList.toggle('dark'); }

function changeTheme(val){ playSound(themeSound); document.body.className = val || ''; localStorage.setItem('echo_theme', val || ''); }

function toggleSound(){ soundEnabled = !soundEnabled; localStorage.setItem('echo_sound', soundEnabled ? '1' : '0'); const btn = document.getElementById('soundBtn'); if (btn) btn.textContent = soundEnabled ? '🔊 Sound On' : '🔇 Sound Off'; }

function askSuggestion(q){ document.getElementById('question').value = q; answerQuestion(); }

function escapeHtml(unsafe) {
    return unsafe.replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
}

// Enter key support
document.addEventListener('DOMContentLoaded', ()=>{
    loadChat();
    const input = document.getElementById('question');
    input.addEventListener('keydown', (e)=>{ if (e.key === 'Enter') { e.preventDefault(); answerQuestion(); } });
    // wire up inline buttons that used onclick in HTML
    document.querySelectorAll('button[onclick^="askSuggestion"]').forEach(b=>{
        const on = b.getAttribute('onclick');
        // extract argument
        const m = on.match(/askSuggestion\('(.*)'\)/);
        if (m) b.addEventListener('click', () => askSuggestion(m[1]));
    });
    document.querySelector('button[onclick="answerQuestion()"]')?.addEventListener('click', answerQuestion);
    document.querySelector('button[onclick="clearChat"]')?.addEventListener('click', clearChat);
    document.querySelector('button[onclick="toggleDarkMode()"]')?.addEventListener('click', toggleDarkMode);
    document.getElementById('themeSelect')?.addEventListener('change', (e)=>changeTheme(e.target.value));
    // set sound button text
    const btn = document.getElementById('soundBtn'); if (btn) btn.textContent = soundEnabled ? '🔊 Sound On' : '🔇 Sound Off';
});