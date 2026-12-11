import { useEffect, useMemo, useState } from 'react'
import { Clapperboard, Film, FolderOpen, Plus, Trash2, Download, WandSparkles, Clock3, Image, AudioLines, Menu } from 'lucide-react'

const starterPrompt = 'A young warrior prepares his giant black dragon for its first flight. They train together in a vast mountain kingdom, building trust before facing a distant volcanic threat.'
const starterScenes = [
  { id: 1, title: 'The First Meeting', duration: 8, prompt: 'At dawn, a young warrior approaches a giant black dragon resting in an ancient stone courtyard. The dragon opens its glowing blue eyes.' },
  { id: 2, title: 'Preparing the Dragon', duration: 8, prompt: 'The warrior gently fits a handcrafted saddle and checks the dragon’s wing harness. Close-up details, warm torchlight.' },
  { id: 3, title: 'First Flight', duration: 8, prompt: 'The dragon spreads its enormous wings and launches from a cliff. The warrior rides as they soar above misty mountains.' },
  { id: 4, title: 'Training the Fire', duration: 8, prompt: 'In a remote rocky valley, the warrior guides the dragon through controlled fire-breathing practice at distant stone targets.' },
  { id: 5, title: 'A Powerful Bond', duration: 8, prompt: 'At sunset, the warrior stands beside the dragon overlooking the kingdom. The dragon lowers its head affectionately.' }
]

function App() {
  const [prompt, setPrompt] = useState(() => localStorage.getItem('arzil-prompt') || starterPrompt)
  const [scenes, setScenes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('arzil-scenes')) || starterScenes } catch { return starterScenes }
  })
  const [active, setActive] = useState(1)
  const [projectName, setProjectName] = useState('My First Dragon Movie')
  const [notice, setNotice] = useState('Your workspace is ready. Start by editing your story prompt.')
  const [duration, setDuration] = useState('40 seconds')

  useEffect(() => { localStorage.setItem('arzil-prompt', prompt) }, [prompt])
  useEffect(() => { localStorage.setItem('arzil-scenes', JSON.stringify(scenes)) }, [scenes])

  const total = useMemo(() => scenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0), [scenes])
  const selected = scenes.find(scene => scene.id === active) || scenes[0]

  function updateScene(id, key, value) {
    setScenes(current => current.map(scene => scene.id === id ? { ...scene, [key]: value } : scene))
  }
  function addScene() {
    const id = Date.now()
    setScenes(current => [...current, { id, title: `Scene ${current.length + 1}`, duration: 8, prompt: 'Describe the action, setting, character details and camera movement for this scene.' }])
    setActive(id)
    setNotice('New scene added.')
  }
  function deleteScene(id) {
    setScenes(current => current.filter(scene => scene.id !== id))
    if (active === id) setActive(scenes.find(scene => scene.id !== id)?.id)
    setNotice('Scene removed.')
  }
  function buildStoryboard() {
    const beats = prompt.split(/(?<=[.!?])\s+/).filter(Boolean)
    if (!prompt.trim()) return setNotice('Write a story prompt first.')
    const generated = (beats.length ? beats : [prompt]).map((beat, index) => ({
      id: Date.now() + index,
      title: `Scene ${index + 1}`,
      duration: 8,
      prompt: beat.trim()
    }))
    setScenes(generated)
    setActive(generated[0].id)
    setNotice(`Storyboard drafted into ${generated.length} scenes. Review and refine each scene.`)
  }
  function exportPlan() {
    const data = [`ARZIL AI STUDIO — ${projectName}`, `Total planned duration: ${total} seconds`, '', 'STORY PROMPT', prompt, '', ...scenes.flatMap((s, i) => [`SCENE ${i + 1}: ${s.title} (${s.duration}s)`, s.prompt, ''])].join('\n')
    const blob = new Blob([data], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'arzil-ai-storyboard.txt'
    a.click()
    URL.revokeObjectURL(url)
    setNotice('Storyboard downloaded as a text file. Video rendering is not connected yet.')
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Clapperboard size={22}/></div><div><strong>ARZIL <span>AI STUDIO</span></strong><small>PERSONAL MOVIE WORKSPACE</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <button className="nav-item active"><Film size={17}/> Story Studio</button>
      <button className="nav-item" onClick={() => setNotice('Projects are currently saved in this browser on this device.')}><FolderOpen size={17}/> My Projects</button>
      <div className="sidebar-bottom"><div className="status-dot"/> Local workspace <span>v0.1.0</span></div>
    </aside>

    <main className="main">
      <header className="topbar"><div className="mobile-brand"><Menu size={19}/> ARZIL AI STUDIO</div><div className="breadcrumb">Workspace <span>/</span> Story Studio</div><div className="top-actions"><span className="free-pill">● ZERO-COST FOUNDATION</span><button className="export-btn" onClick={exportPlan}><Download size={16}/> Export Storyboard</button></div></header>
      <section className="welcome"><div><div className="eyebrow"><WandSparkles size={14}/> YOUR IDEAS, YOUR MOVIES</div><h1>Create a new <em>world.</em></h1><p>Turn a story idea into a structured, scene-by-scene movie plan.</p></div><div className="welcome-icon"><Clapperboard size={34}/></div></section>
      <section className="project-row"><div><label>PROJECT NAME</label><input value={projectName} onChange={e => setProjectName(e.target.value)} /></div><div className="project-stat"><Clock3 size={16}/><div><small>PLANNED LENGTH</small><strong>{total} seconds</strong></div></div><div className="project-stat"><Film size={16}/><div><small>SCENES</small><strong>{scenes.length}</strong></div></div></section>
      <section className="content-grid">
        <div className="left-column">
          <div className="panel prompt-panel"><div className="panel-heading"><div><span className="step">01</span><div><h2>Story prompt</h2><p>Describe the movie you want to create.</p></div></div><span className="tag">TEXT INPUT</span></div><textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe your movie, characters, setting and action..." rows={5}/><div className="panel-footer"><span>{prompt.length} characters</span><button className="primary-btn" onClick={buildStoryboard}><WandSparkles size={16}/> Build storyboard</button></div></div>
          <div className="panel scenes-panel"><div className="panel-heading"><div><span className="step">02</span><div><h2>Scenes</h2><p>Edit each scene and its visual direction.</p></div></div><button className="add-btn" onClick={addScene}><Plus size={16}/> Add scene</button></div>
            <div className="scene-list">{scenes.map((scene, index) => <button key={scene.id} className={`scene-card ${active === scene.id ? 'selected' : ''}`} onClick={() => setActive(scene.id)}><div className="scene-number">{String(index + 1).padStart(2, '0')}</div><div className="scene-info"><strong>{scene.title}</strong><span>{scene.prompt}</span></div><small>{scene.duration}s</small></button>)}</div>
          </div>
        </div>
        <div className="right-column">
          <div className="panel editor-panel"><div className="panel-heading"><div><span className="step">03</span><div><h2>Scene direction</h2><p>Fine-tune the selected scene.</p></div></div></div>
            {selected ? <><label>SCENE TITLE</label><input value={selected.title} onChange={e => updateScene(selected.id, 'title', e.target.value)}/><label>VISUAL PROMPT</label><textarea rows={7} value={selected.prompt} onChange={e => updateScene(selected.id, 'prompt', e.target.value)}/><label>SCENE LENGTH</label><select value={selected.duration} onChange={e => updateScene(selected.id, 'duration', Number(e.target.value))}>{[4,6,8,10,12,15,20].map(n => <option key={n} value={n}>{n} seconds</option>)}</select><button className="delete-btn" onClick={() => deleteScene(selected.id)}><Trash2 size={15}/> Delete scene</button></> : <div className="empty">Add a scene to begin editing.</div>}
          </div>
          <div className="panel pipeline-panel"><div className="panel-heading"><div><span className="step">04</span><div><h2>Movie pipeline</h2><p>Planned production stages.</p></div></div></div><div className="pipeline-item"><Image size={17}/><div><strong>Visual generation</strong><span>Not connected yet</span></div><i className="pending">Pending</i></div><div className="pipeline-item"><AudioLines size={17}/><div><strong>Voice & music</strong><span>Integration planned</span></div><i className="pending">Pending</i></div><div className="pipeline-item"><Film size={17}/><div><strong>Video assembly</strong><span>Export engine planned</span></div><i className="pending">Pending</i></div></div>
        </div>
      </section>
      <div className="notice"><span>✦</span>{notice}</div>
      <footer>ARZIL AI STUDIO <span>•</span> Built for stories without subscriptions.</footer>
    </main>
  </div>
}

export default App