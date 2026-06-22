# AI Gaming Hub

This workspace contains a small `index.html` that serves as the "AI Gaming Hub" and loads local projects into persistent iframes.

Quick start (Live Server recommended):

1. Open the `d:\projects` folder in VS Code.
2. Open `index.html` and use Live Server: Right-click -> "Open with Live Server".
3. Alternatively, run a quick HTTP server from the root folder:

```powershell
cd d:\projects
python -m http.server 5500
# then open http://localhost:5500/index.html
```

What the hub provides:
- A responsive homepage with cards for each project.
- Persistent iframes so switching preserves in-memory state for each game.
- Theme selector and mute control that broadcast to embedded projects.

Notes:
- The hub attempts to broadcast theme/mute via `postMessage` and will also try to call common functions such as `changeTheme()` or `toggleSound()` on the embedded pages if they expose them.
- If you want deeper integration (e.g. fine-grained audio controls), I can add explicit small handlers into individual projects.

Deployment:
- The hub and projects are pure static files and are ready for GitHub Pages or Vercel. Ensure all folders are included when deploying.
