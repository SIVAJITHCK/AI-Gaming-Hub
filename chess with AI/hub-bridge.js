(function(){
  function applyTheme(theme){
    try{ if(window.changeTheme) changeTheme(theme); else { document.body.classList.remove('dark','classic','wood','blue'); if(theme) document.body.classList.add(theme); } }catch(e){}
  }
  function setMute(enabled){
    try{ if(window.toggleBackgroundMusic && enabled) { /* leave to user toggle */ } if(window.toggleSound) toggleSound(!enabled); }catch(e){}
    try{ localStorage.setItem('chess_sound', enabled ? '0' : '1'); }catch(e){}
  }
  window.addEventListener('message', function(ev){
    const m = ev.data;
    if(!m || typeof m !== 'object') return;
    if(m.type === 'hub-theme') applyTheme(m.theme);
    if(m.type === 'hub-mute') setMute(m.enabled);
  });
  try{ const t = localStorage.getItem('hub_theme'); if(t) applyTheme(t); }catch(e){}
})();
