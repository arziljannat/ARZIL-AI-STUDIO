import { useEffect, useMemo, useState } from 'react'
import MovieEditor from './MovieEditor'
import WanVideoGenerator from './WanVideoGenerator'
import { Clapperboard, Film, FolderOpen, Plus, Trash2, Download, WandSparkles, Clock3, Image, AudioLines, Menu, Camera, Sun, UserRound, ShieldCheck } from 'lucide-react'

const starterPrompt = 'A young brave warrior boy prepares his giant black dragon for an epic training session in a breathtaking medieval fantasy world. The boy wears dark leather armor and slowly approaches his dragon, gently touches its head, and puts a powerful custom-designed saddle on its back. The dragon spreads its enormous wings, breathes fire into the sky, and roars majestically. The boy climbs onto the dragon and begins training it to fly through giant mountains, waterfalls, and mysterious forests. Show the dragon learning to follow the boy’s commands, performing powerful aerial turns and breathing fire at distant targets. Cinematic Hollywood fantasy visuals, ultra-realistic 3D animation, incredible dragon details, realistic fire and smoke, dramatic lighting, epic camera movements, beautiful environment, emotional friendship between the boy and dragon, 4K cinematic quality, consistent characters throughout the video.'
const starterScenes = [
  { id: 1, title: 'The First Meeting', duration: 8, prompt: 'A young warrior approaches a giant black dragon resting in an ancient stone courtyard. The dragon slowly opens its glowing eyes.', camera: 'Wide establishing shot, slow dolly-in', lighting: 'Cool dawn light with soft blue mist', action: 'The boy cautiously approaches; the dragon raises its head.', continuity: 'Keep the same young warrior in dark leather armor and the same giant black dragon with subtle blue glowing eyes.' },
  { id: 2, title: 'Preparing the Dragon', duration: 8, prompt: 'The warrior gently touches the dragon’s head, then carefully fits a handcrafted saddle and secure harness.', camera: 'Medium shot followed by close-up details', lighting: 'Warm torchlight with cinematic shadows', action: 'The boy calms the dragon and tightens the saddle straps.', continuity: 'Same boy, armor, dragon face, scale pattern, and courtyard as the previous scene.' },
  { id: 3, title: 'Wings of Freedom', duration: 8, prompt: 'The enormous black dragon spreads its wings and gives a mighty roar on the edge of a high mountain cliff.', camera: 'Low-angle wide shot, subtle camera rise', lighting: 'Golden sunrise rim light through clouds', action: 'Wings unfold fully; dust and loose leaves move in the wind.', continuity: 'Same dragon and saddle; the boy remains beside the dragon wearing the same armor.' },
  { id: 4, title: 'The First Flight', duration: 8, prompt: 'The warrior climbs onto the dragon and they launch from the cliff, soaring above a vast mountain kingdom.', camera: 'Dynamic tracking shot, wide aerial view', lighting: 'Bright cinematic daylight with atmospheric haze', action: 'Dragon takes off smoothly and the boy holds the reins.', continuity: 'Same boy seated on the same saddled black dragon; preserve scale, armor, and proportions.' },
  { id: 5, title: 'Mountain Training', duration: 8, prompt: 'The dragon flies between towering mountains and waterfalls while the warrior learns to guide its turns.', camera: 'Sweeping aerial tracking shot', lighting: 'Soft daylight, misty highlights and deep mountain shadows', action: 'The dragon banks around a mountain and passes a waterfall.', continuity: 'Same rider and dragon; maintain flight direction and matching environment from the previous scene.' },
  { id: 6, title: 'Mastering the Fire', duration: 8, prompt: 'In a remote rocky valley, the warrior guides the dragon through controlled fire-breathing practice at distant stone targets.', camera: 'Side tracking shot, then close-up on fire', lighting: 'Dramatic orange firelight against cool blue dusk', action: 'Dragon breathes a controlled stream of fire toward distant targets.', continuity: 'Same boy and dragon; saddle and armor remain unchanged. No harm to the rider.' },
  { id: 7, title: 'A Bond Unbreakable', duration: 8, prompt: 'At sunset, the warrior stands beside the dragon overlooking the kingdom. The dragon gently lowers its head toward him.', camera: 'Emotional medium-wide shot, slow pull-back', lighting: 'Warm sunset backlight and soft golden atmosphere', action: 'The boy rests a hand on the dragon’s face as they look over the kingdom.', continuity: 'Same character designs and costumes; peaceful emotional ending to their training journey.' }
]

const durationOptions = [4, 6, 8, 10, 12, 15, 20, 30]
const cameraOptions = ['Wide establishing shot, slow dolly-in', 'Medium shot, gentle push-in', 'Close-up, shallow depth of field', 'Low-angle hero shot, slow tilt-up', 'Dynamic tracking shot', 'Sweeping aerial tracking shot', 'Over-the-shoulder shot', 'Static cinematic shot, slow pull-back']
const lightingOptions = ['Soft cinematic daylight', 'Cool dawn light with blue mist', 'Warm golden-hour sunlight', 'Dramatic low-key lighting', 'Moonlight with cool blue highlights', 'Warm firelight and deep shadows', 'Stormy overcast light']

function makeTitle(text, index) {
  const s = text.toLowerCase()
  const rules = [
    [/approach|meet|discover|find|awakens?/, 'The First Encounter'],
    [/saddle|prepare|touch|equip|armor|harness/, 'Preparing for the Journey'],
    [/wing|spread|roar|take off|launch/, 'Wings of Freedom'],
    [/fly|flight|soar|airborne|sky/, 'The First Flight'],
    [/mountain|waterfall|forest|valley|training|turn/, 'The Training Journey'],
    [/fire|flame|breath|battle|attack|target/, 'Mastering the Fire'],
    [/sunset|friendship|bond|together|peace|kingdom/, 'A Bond Unbreakable']
  ]
  return rules.find(([pattern]) => pattern.test(s))?.[1] || `Scene ${index + 1}`
}

function makeCinematicScene(beat, index, total, storyPrompt, id) {
  const lower = beat.toLowerCase()
  let camera = cameraOptions[index % cameraOptions.length]
  let lighting = lightingOptions[index % lightingOptions.length]
  if (/fly|flight|soar|airborne|sky|mountain/.test(lower)) camera = 'Sweeping aerial tracking shot, cinematic wide view'
  if (/face|eye|touch|emotion|friendship|bond/.test(lower)) camera = 'Emotional close-up, slow gentle push-in'
  if (/fire|flame|breath|roar/.test(lower)) lighting = 'Dramatic firelight, glowing embers and deep shadows'
  if (/dawn|sunrise/.test(lower)) lighting = 'Cool dawn atmosphere with golden sunrise rim light'
  if (/sunset|evening/.test(lower)) lighting = 'Warm sunset backlight with a cinematic golden atmosphere'
  return {
    id, title: makeTitle(beat, index), duration: Math.max(4, Math.min(20, Math.round(56 / Math.max(total, 1) / 2) * 2)),
    prompt: beat.trim(), camera, lighting,
    action: beat.trim(),
    continuity: 'Maintain identical character faces, body proportions, clothing, colors, accessories and environment details from every previous scene. Preserve screen direction and story continuity.'
  }
}

function App() {
  const [prompt, setPrompt] = useState(() => localStorage.getItem('arzil-prompt') || starterPrompt)
  const [scenes, setScenes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('arzil-scenes')) || starterScenes } catch { return starterScenes }
  })
  const [active, setActive] = useState(1)
  const [projectName, setProjectName] = useState('My First Dragon Movie')
  const [notice, setNotice] = useState('Your workspace is ready. Build a cinematic storyboard from your story.')
  const [characterLock, setCharacterLock] = useState(() => localStorage.getItem('arzil-character-lock') || 'Young brave warrior boy in dark leather armor; giant black dragon with subtle glowing blue eyes, large realistic wings and consistent scale details.')
  const [storyWorld, setStoryWorld] = useState(() => localStorage.getItem('arzil-story-world') || 'Medieval fantasy mountain kingdom, ancient stone courtyards, waterfalls, misty forests and a distant volcanic horizon.')
  const [showContinuity, setShowContinuity] = useState(true)
  const [engineUrl, setEngineUrl] = useState(() => localStorage.getItem('arzil-comfy-url') || '')
  const [engineStatus, setEngineStatus] = useState('not-connected')
  const [engineMessage, setEngineMessage] = useState('Wan 2.2 ke liye ComfyUI-compatible remote GPU endpoint darkaar hai. Abhi koi engine connected nahi.')
  const [checkingEngine, setCheckingEngine] = useState(false)

  async function testEngine() {
    const value = engineUrl.trim().replace(/\/$/, '')
    if (!value) {
      setEngineStatus('not-connected')
      setEngineMessage('Pehle remote ComfyUI server ka URL enter karo. Phone ya browser khud Wan 2.2 run nahi karega.')
      return
    }
    let parsed
    try { parsed = new URL(value) } catch {
      setEngineStatus('error')
      setEngineMessage('URL sahi nahi lag raha. Example: https://your-gpu-server.example')
      return
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      setEngineStatus('error')
      setEngineMessage('Sirf http ya https endpoint use karo.')
      return
    }
    setCheckingEngine(true)
    setEngineStatus('checking')
    setEngineMessage('ComfyUI server ka /system_stats endpoint check ho raha hai...')
    try {
      const response = await fetch(value + '/system_stats', { method: 'GET', signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const data = await response.json()
      if (!data || typeof data !== 'object') throw new Error('Invalid response')
      localStorage.setItem('arzil-comfy-url', value)
      setEngineUrl(value)
      setEngineStatus('connected')
      setEngineMessage('ComfyUI endpoint reachable hai. Yeh sirf connection test hai; Wan 2.2 workflow/model abhi configure karna baqi hai.')
    } catch (error) {
      setEngineStatus('error')
      setEngineMessage('Connection nahi hui. Server online, /system_stats access aur CORS allow hona zaroori hai. ' + (error?.message || 'Network error'))
    } finally {
      setCheckingEngine(false)
    }
  }

  useEffect(() => { localStorage.setItem('arzil-prompt', prompt) }, [prompt])
  useEffect(() => { localStorage.setItem('arzil-scenes', JSON.stringify(scenes)) }, [scenes])
  useEffect(() => { localStorage.setItem('arzil-character-lock', characterLock) }, [characterLock])
  useEffect(() => { localStorage.setItem('arzil-story-world', storyWorld) }, [storyWorld])

  const total = useMemo(() => scenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0), [scenes])
  const selected = scenes.find(scene => scene.id === active) || scenes[0]

  function updateScene(id, key, value) {
    setScenes(current => current.map(scene => scene.id === id ? { ...scene, [key]: value } : scene))
  }
  function addScene() {
    const id = Date.now()
    setScenes(current => [...current, { id, title: `Scene ${current.length + 1}`, duration: 8, prompt: 'Describe the action and setting for this scene.', camera: cameraOptions[0], lighting: lightingOptions[0], action: 'Describe the main on-screen action.', continuity: characterLock }])
    setActive(id)
    setNotice('New scene added. Add its action, camera direction and lighting.')
  }
  function deleteScene(id) {
    const remaining = scenes.filter(scene => scene.id !== id)
    setScenes(remaining)
    if (active === id) setActive(remaining[0]?.id)
    setNotice('Scene removed.')
  }
  function buildStoryboard() {
    if (!prompt.trim()) return setNotice('Write a story prompt first.')
    const beats = prompt.match(/[^.!?]+[.!?]?/g)?.map(s => s.trim()).filter(s => s.length > 12) || [prompt.trim()]
    const generated = beats.map((beat, index) => makeCinematicScene(beat, index, beats.length, prompt, Date.now() + index))
    setScenes(generated)
    setActive(generated[0].id)
    setNotice(`Smart storyboard created: ${generated.length} story beats with camera, lighting and continuity direction. Review each scene.`)
  }
  function buildScenePromptPack() {
    return {
      app: 'ARZIL AI STUDIO',
      format_version: 1,
      project: projectName,
      story_prompt: prompt,
      character_lock: characterLock,
      world_lock: storyWorld,
      generation_note: 'Prompts only. This file does not generate images until a compatible ComfyUI workflow and model are connected.',
      scenes: scenes.map((scene, index) => ({
        scene_number: index + 1,
        title: scene.title,
        duration_seconds: Number(scene.duration) || 8,
        positive_prompt: [
          scene.prompt,
          scene.action,
          characterLock,
          storyWorld,
          scene.camera,
          scene.lighting,
          scene.continuity || characterLock,
          'cinematic composition, highly detailed, coherent anatomy, consistent character design, professional film still'
        ].filter(Boolean).join(', '),
        negative_prompt: 'different character, changed face, changed clothes, inconsistent costume, duplicate person, extra limbs, malformed hands, deformed anatomy, blurry, low resolution, text, watermark, logo',
        camera: scene.camera || '',
        lighting: scene.lighting || '',
        continuity: scene.continuity || characterLock
      }))
    }
  }

  function exportPromptPack() {
    if (!scenes.length) return setNotice('Pehle storyboard mein scenes banao.')
    const pack = buildScenePromptPack()
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'arzil-ai-scene-prompt-pack.json'
    a.click()
    URL.revokeObjectURL(url)
    setNotice(`AI prompt pack exported: ${pack.scenes.length} scene prompts with character and world consistency directions. This is a prompt package, not generated images.`)
  }

  function exportPlan() {
    const data = [
      `ARZIL AI STUDIO — ${projectName}`, `Planned duration: ${total} seconds`, '',
      'STORY PROMPT', prompt, '', 'CHARACTER LOCK', characterLock, '', 'WORLD LOCK', storyWorld, '',
      ...scenes.flatMap((s, i) => [
        `SCENE ${i + 1}: ${s.title} (${s.duration}s)`,
        `VISUAL: ${s.prompt}`, `ACTION: ${s.action || ''}`, `CAMERA: ${s.camera || ''}`,
        `LIGHTING: ${s.lighting || ''}`, `CONTINUITY: ${s.continuity || characterLock}`, ''
      ])
    ].join('\n')
    const blob = new Blob([data], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'arzil-ai-cinematic-storyboard.txt'; a.click()
    URL.revokeObjectURL(url)
    setNotice('Cinematic storyboard exported as a text file. Actual video rendering is a separate upcoming feature.')
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Clapperboard size={22}/></div><div><strong>ARZIL <span>AI STUDIO</span></strong><small>PERSONAL MOVIE WORKSPACE</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <button className="nav-item active"><Film size={17}/> Story Studio</button>
      <button className="nav-item" onClick={() => setNotice('Projects are saved locally in this browser on this device. Cloud project sync is not connected yet.')}><FolderOpen size={17}/> My Projects</button>
      <div className="sidebar-bottom"><div className="status-dot"/> Local workspace <span>v0.2.0</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="mobile-brand"><Menu size={19}/> ARZIL AI STUDIO</div><div className="breadcrumb">Workspace <span>/</span> Story Studio</div><div className="top-actions"><span className="free-pill">● ZERO-COST FOUNDATION</span><button className="export-btn" onClick={exportPlan}><Download size={16}/> Export Storyboard</button></div></header>
      <section className="welcome"><div><div className="eyebrow"><WandSparkles size={14}/> SMART CINEMATIC STORYBOARD</div><h1>Build your movie <em>world.</em></h1><p>Turn story beats into directed scenes with camera, lighting and character continuity.</p></div><div className="welcome-icon"><Clapperboard size={34}/></div></section>
      <section className="project-row"><div><label>PROJECT NAME</label><input value={projectName} onChange={e => setProjectName(e.target.value)} /></div><div className="project-stat"><Clock3 size={16}/><div><small>PLANNED LENGTH</small><strong>{total} seconds</strong></div></div><div className="project-stat"><Film size={16}/><div><small>SCENES</small><strong>{scenes.length}</strong></div></div></section>
      <section className="content-grid">
        <div className="left-column">
          <div className="panel prompt-panel"><div className="panel-heading"><div><span className="step">01</span><div><h2>Story prompt</h2><p>Describe the complete movie, characters and ending.</p></div></div><span className="tag">STORY INPUT</span></div><textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe your movie, characters, setting and action..." rows={6}/><div className="panel-footer"><span>{prompt.length} characters</span><button className="primary-btn" onClick={buildStoryboard}><WandSparkles size={16}/> Build smart storyboard</button></div></div>
          <div className="panel lock-panel"><div className="panel-heading"><div><span className="step">02</span><div><h2>Story & character lock</h2><p>Keep the same characters and world across all scenes.</p></div></div><ShieldCheck size={18} color="#e6b45c"/></div><label><UserRound size={12}/> CHARACTER APPEARANCE LOCK</label><textarea rows={3} value={characterLock} onChange={e => setCharacterLock(e.target.value)} placeholder="Describe the fixed look of your main characters..."/><label><Image size={12}/> WORLD & ENVIRONMENT LOCK</label><textarea rows={2} value={storyWorld} onChange={e => setStoryWorld(e.target.value)} placeholder="Describe the world that should remain consistent..."/><div className="lock-note">These descriptions are included in the exported scene directions. They guide consistency but do not enforce it inside an AI video model yet.</div></div>
          <div className="panel scenes-panel"><div className="panel-heading"><div><span className="step">03</span><div><h2>Scene sequence</h2><p>Each scene has its own cinematic direction.</p></div></div><button className="add-btn" onClick={addScene}><Plus size={16}/> Add scene</button></div>
            <div className="scene-list">{scenes.map((scene, index) => <button key={scene.id} className={`scene-card ${active === scene.id ? 'selected' : ''}`} onClick={() => setActive(scene.id)}><div className="scene-number">{String(index + 1).padStart(2, '0')}</div><div className="scene-info"><strong>{scene.title}</strong><span>{scene.prompt}</span><small className="scene-meta">{scene.camera || 'Camera direction pending'} · {scene.lighting || 'Lighting pending'}</small></div><small>{scene.duration}s</small></button>)}</div>
          </div>
        </div>
        <div className="right-column">
          <div className="panel editor-panel"><div className="panel-heading"><div><span className="step">04</span><div><h2>Scene direction</h2><p>Fine-tune the selected shot.</p></div></div></div>
            {selected ? <><label>SCENE TITLE</label><input value={selected.title} onChange={e => updateScene(selected.id, 'title', e.target.value)}/><label>VISUAL PROMPT</label><textarea rows={5} value={selected.prompt} onChange={e => updateScene(selected.id, 'prompt', e.target.value)}/><label><Clapperboard size={12}/> MAIN ACTION</label><textarea rows={2} value={selected.action || ''} onChange={e => updateScene(selected.id, 'action', e.target.value)}/><label><Camera size={12}/> CAMERA ANGLE & MOVEMENT</label><select value={selected.camera || cameraOptions[0]} onChange={e => updateScene(selected.id, 'camera', e.target.value)}>{cameraOptions.map(x => <option key={x}>{x}</option>)}</select><label><Sun size={12}/> LIGHTING & ATMOSPHERE</label><select value={selected.lighting || lightingOptions[0]} onChange={e => updateScene(selected.id, 'lighting', e.target.value)}>{lightingOptions.map(x => <option key={x}>{x}</option>)}</select><label>SCENE LENGTH</label><select value={selected.duration} onChange={e => updateScene(selected.id, 'duration', Number(e.target.value))}>{durationOptions.map(n => <option key={n} value={n}>{n} seconds</option>)}</select><button className="continuity-toggle" onClick={() => setShowContinuity(v => !v)}><ShieldCheck size={14}/> {showContinuity ? 'Hide' : 'Show'} continuity direction</button>{showContinuity && <textarea className="continuity-field" rows={4} value={selected.continuity || characterLock} onChange={e => updateScene(selected.id, 'continuity', e.target.value)}/>}<button className="delete-btn" onClick={() => deleteScene(selected.id)}><Trash2 size={15}/> Delete scene</button></> : <div className="empty">Add a scene to begin editing.</div>}
          </div>
          <div className="panel pipeline-panel"><div className="panel-heading"><div><span className="step">05</span><div><h2>Movie pipeline</h2><p>Production stages and connection status.</p></div></div></div><div className="pipeline-item"><Image size={17}/><div><strong>Visual generation</strong><span>AI model not connected</span></div><i className="pending">Pending</i></div><div className="pipeline-item"><AudioLines size={17}/><div><strong>Voice & music</strong><span>Audio engine planned</span></div><i className="pending">Pending</i></div><div className="pipeline-item"><Film size={17}/><div><strong>Video assembly</strong><span>MP4 export engine planned</span></div><i className="pending">Pending</i></div></div>
        </div>
      </section>
      <section className="panel engine-panel">
        <div className="panel-heading"><div><span className="step">06</span><div><h2>AI Engine Manager</h2><p>Remote GPU ko connect karke image aur video generation ke liye tayyar karein.</p></div></div><span className="tag">ENGINE SETUP</span></div>
        <div className="engine-grid">
          <div className="engine-card"><Image size={19}/><strong>Image engine</strong><span>ComfyUI workflow se scene images banengi.</span><small>Not configured</small></div>
          <div className="engine-card"><Film size={19}/><strong>Video engine</strong><span>Wan 2.2 workflow remote GPU par chalega.</span><small>Not configured</small></div>
        </div>
        <label>REMOTE COMFYUI SERVER URL</label>
        <div className="engine-connect-row"><input value={engineUrl} onChange={e => { setEngineUrl(e.target.value); if(engineStatus !== 'not-connected') setEngineStatus('not-connected') }} placeholder="https://your-gpu-server.example"/><button className="primary-btn" onClick={testEngine} disabled={checkingEngine}>{checkingEngine ? 'Checking...' : 'Test connection'}</button></div>
        <div className={`engine-status ${engineStatus}`}><span className="engine-status-dot"/>{engineMessage}</div>
        <div className="engine-actions"><button className="primary-btn" onClick={exportPromptPack}><Download size={16}/> Export all scene AI prompts</button><span>{scenes.length} scene prompts · JSON format</span></div>
        <p className="engine-footnote">Note: Abhi software sirf endpoint test karta hai. Actual image/video generation ke liye compatible GPU server, ComfyUI workflows aur Wan 2.2 model files chahiye. Koi paid service ya GPU automatically start nahi hota. Apna private API token is public browser field mein mat dalna.</p>
      </section>
      <WanVideoGenerator scenes={scenes} engineUrl={engineUrl} />
      <MovieEditor scenes={scenes} />
      <div className="notice"><span>✦</span>{notice}</div>
      <footer>ARZIL AI STUDIO <span>•</span> Built for stories without subscriptions.</footer>
    </main>
  </div>
}

export default App
