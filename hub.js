const projects = [
  {name:'Chess with AI', folder:'chess with AI'},
  {name:'Tic-Tac-Toe', folder:'TicTacToe with AI'},
  {name:'Memory Puzzle', folder:'Memory Puzzle with AI'},
  {name:'AI Assistant', folder:'AI Assistant'}
];

const iframeMap = new Map();
let current = null;

function createIframe(folder){
  if(iframeMap.has(folder)) return iframeMap.get(folder);
  const iframe = document.createElement('iframe');
  iframe.src = encodeURI(folder + '/index.html');
  iframe.setAttribute('allow','clipboard-read; clipboard-write');
  iframe.style.opacity = 0;
  iframe.addEventListener('load',()=>{
    // small fade-in handled by CSS class
  });
  document.getElementById('iframeContainer').appendChild(iframe);
  iframeMap.set(folder, iframe);
  return iframe;
}

function showProject(folder,label){
  current = folder;
  document.getElementById('currentLabel').textContent = label || folder;
  // create if needed
  const iframe = createIframe(folder);
  // hide others
  iframeMap.forEach((f,fold)=>{
    if(fold===folder){ f.classList.add('visible'); f.style.zIndex=2; }
    else { f.classList.remove('visible'); f.style.zIndex=1; }
  });
}

function openInNewTab(){
  if(!current) return;
  const url = encodeURI(current + '/index.html');
  window.open(url,'_blank');
}

function setTheme(theme){
  document.body.classList.remove('dark','classic','wood','blue');
  if(theme) document.body.classList.add(theme);
  try{ localStorage.setItem('hub_theme', theme || ''); }catch(e){}
  // broadcast to iframes
  iframeMap.forEach(f=>{
    try{ f.contentWindow.postMessage({type:'hub-theme',theme},'*'); }catch(e){}
  });
  // try calling common theme function if exposed by the project
  iframeMap.forEach(f=>{
    try{ if(f.contentWindow && typeof f.contentWindow.changeTheme === 'function') f.contentWindow.changeTheme(theme); }catch(e){}
  });
}

function setMute(enabled){
  const btn = document.getElementById('muteBtn');
  btn.textContent = enabled ? '🔇 Muted' : '🔈 Mute';
  // set common known keys so projects can react
  try{
    localStorage.setItem('ttt_sound', enabled ? '0' : '1');
    localStorage.setItem('mp_sound', enabled ? '0' : '1');
    localStorage.setItem('echo_sound', enabled ? '0' : '1');
    localStorage.setItem('chess_sound', enabled ? '0' : '1');
  }catch(e){}
  // postMessage for immediate pause
  iframeMap.forEach(f=>{
    try{ f.contentWindow.postMessage({type:'hub-mute',enabled},'*'); }catch(e){}
  });
  // try calling common toggle functions if available
  iframeMap.forEach(f=>{
    try{
      if(f.contentWindow && typeof f.contentWindow.toggleSound === 'function') f.contentWindow.toggleSound(!enabled);
      if(f.contentWindow && typeof f.contentWindow.setSoundEnabled === 'function') f.contentWindow.setSoundEnabled(!enabled);
    }catch(e){}
  });
}

document.addEventListener('DOMContentLoaded',()=>{
  // wire cards
  document.querySelectorAll('.card').forEach(card=>{
    card.addEventListener('click',()=>{
      showProject(card.dataset.folder, card.querySelector('h3').textContent);
    });
  });

  document.getElementById('openNewTab').addEventListener('click', openInNewTab);

  // theme init
  const saved = localStorage.getItem('hub_theme');
  if(saved) setTheme(saved);
  const select = document.getElementById('themeSelect');
  if(select){ select.value = saved || ''; select.addEventListener('change',(e)=>setTheme(e.target.value)); }

  // mute init
  const muteBtn = document.getElementById('muteBtn');
  let muted = false;
  muteBtn.addEventListener('click', ()=>{ muted = !muted; setMute(muted); });

  // open first project by default
  const first = projects[0];
  showProject(first.folder, first.name);
});

// Listen for requests from iframes and forward theme/state if needed
window.addEventListener('message',(ev)=>{
  // future: handle messages from projects
});
