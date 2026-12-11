import { useEffect, useMemo, useRef, useState } from 'react'
import { Film, Upload, Trash2, Play, Download, Image as ImageIcon, Video, LoaderCircle } from 'lucide-react'

function drawCover(ctx, source, width, height) {
  const sw = source.videoWidth || source.naturalWidth || source.width
  const sh = source.videoHeight || source.naturalHeight || source.height
  if (!sw || !sh) return
  const scale = Math.max(width / sw, height / sh)
  const dw = sw * scale
  const dh = sh * scale
  ctx.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh)
}

export default function MovieEditor({ scenes }) {
  const [assets, setAssets] = useState({})
  const [progress, setProgress] = useState(0)
  const [rendering, setRendering] = useState(false)
  const [message, setMessage] = useState('Upload an image or video clip for each scene, then export your movie.')
  const [previewId, setPreviewId] = useState(null)
  const canvasRef = useRef(null)
  const urlsRef = useRef([])

  useEffect(() => () => urlsRef.current.forEach(url => URL.revokeObjectURL(url)), [])

  const readyCount = useMemo(() => Object.keys(assets).length, [assets])

  function addAsset(sceneId, file) {
    if (!file) return
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      setMessage('Please choose an image or video file.')
      return
    }
    const url = URL.createObjectURL(file)
    urlsRef.current.push(url)
    setAssets(current => {
      const old = current[sceneId]
      if (old?.url) URL.revokeObjectURL(old.url)
      return { ...current, [sceneId]: { file, url, type: file.type, name: file.name } }
    })
    setMessage(`Added ${file.name} to the scene. This media stays in this browser session.`)
  }

  function removeAsset(sceneId) {
    setAssets(current => {
      const next = { ...current }
      if (next[sceneId]?.url) URL.revokeObjectURL(next[sceneId].url)
      delete next[sceneId]
      return next
    })
  }

  function loadMedia(asset) {
    return new Promise((resolve, reject) => {
      const el = asset.type.startsWith('video/') ? document.createElement('video') : new window.Image()
      if (el instanceof HTMLVideoElement) {
        el.src = asset.url
        el.muted = true
        el.playsInline = true
        el.preload = 'auto'
        el.onloadeddata = () => resolve(el)
        el.onerror = reject
        el.load()
      } else {
        el.onload = () => resolve(el)
        el.onerror = reject
        el.src = asset.url
      }
    })
  }

  async function exportMovie() {
    if (!scenes.length) {
      setMessage('Add scenes to your storyboard first.')
      return
    }
    if (!readyCount) {
      setMessage('Upload at least one image or video clip before exporting.')
      return
    }
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      setMessage('This browser does not support in-browser video export. Try the latest Chrome or Edge.')
      return
    }

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const stream = canvas.captureStream(24)
    const mp4Type = 'video/mp4;codecs=avc1.42E01E'
    const webmType = 'video/webm;codecs=vp9'
    const mimeType = MediaRecorder.isTypeSupported(mp4Type) ? mp4Type : (MediaRecorder.isTypeSupported(webmType) ? webmType : 'video/webm')
    const recorder = new MediaRecorder(stream, { mimeType })
    const chunks = []
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
    const stopped = new Promise(resolve => { recorder.onstop = resolve })
    setRendering(true)
    setProgress(0)
    setMessage('Rendering your movie in this browser. Keep this tab open until export finishes.')
    recorder.start(500)

    try {
      const clips = {}
      for (const scene of scenes) {
        const asset = assets[scene.id]
        if (asset) clips[scene.id] = await loadMedia(asset)
      }
      const totalMs = scenes.reduce((sum, scene) => sum + Math.max(1, Number(scene.duration) || 8) * 1000, 0)
      let elapsed = 0
      for (const scene of scenes) {
        const durationMs = Math.max(1, Number(scene.duration) || 8) * 1000
        const media = clips[scene.id]
        if (media instanceof HTMLVideoElement) {
          try { media.currentTime = 0; await media.play() } catch {}
        }
        const start = performance.now()
        await new Promise(resolve => {
          function frame(now) {
            const local = Math.min(1, (now - start) / durationMs)
            ctx.fillStyle = '#080d15'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            if (media) {
              try { drawCover(ctx, media, canvas.width, canvas.height) } catch {}
            } else {
              const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
              gradient.addColorStop(0, '#1b2b40')
              gradient.addColorStop(1, '#090d14')
              ctx.fillStyle = gradient
              ctx.fillRect(0, 0, canvas.width, canvas.height)
            }
            ctx.fillStyle = 'rgba(0,0,0,.45)'
            ctx.fillRect(0, canvas.height - 130, canvas.width, 130)
            ctx.fillStyle = '#e8bd69'
            ctx.font = 'bold 22px Arial'
            ctx.fillText(`SCENE ${scenes.indexOf(scene) + 1}`, 58, canvas.height - 82)
            ctx.fillStyle = '#ffffff'
            ctx.font = 'bold 36px Arial'
            ctx.fillText(String(scene.title || 'Untitled scene').slice(0, 48), 58, canvas.height - 34)
            setProgress(Math.min(99, Math.round((elapsed + local * durationMs) / totalMs * 100)))
            if (local >= 1) resolve()
            else requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        })
        if (media instanceof HTMLVideoElement) media.pause()
        elapsed += durationMs
      }
      recorder.stop()
      await stopped
      const blob = new Blob(chunks, { type: mimeType })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = mimeType.startsWith('video/mp4') ? 'arzil-ai-movie.mp4' : 'arzil-ai-movie.webm'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      setProgress(100)
      setMessage(`Movie exported successfully as ${mimeType.startsWith('video/mp4') ? 'MP4' : 'WebM'}. Audio tracks are not included in this first version.`)
    } catch (error) {
      if (recorder.state !== 'inactive') recorder.stop()
      await stopped
      setMessage('Export could not finish. Try smaller media files or shorter scenes, then export again.')
    } finally {
      stream.getTracks().forEach(track => track.stop())
      setRendering(false)
    }
  }

  const preview = scenes.find(scene => scene.id === previewId)
  const previewAsset = preview ? assets[preview.id] : null

  return <section className="panel movie-editor">
    <div className="panel-heading"><div><span className="step">06</span><div><h2>Movie Maker</h2><p>Add scene media and assemble a playable movie.</p></div></div><span className="tag">LOCAL RENDER</span></div>
    <div className="movie-info"><Film size={17}/><span>{readyCount} of {scenes.length} scenes have media attached</span><span className="movie-format">24 FPS · 1280 × 720</span></div>
    <div className="media-scene-list">
      {scenes.map((scene, index) => {
        const asset = assets[scene.id]
        return <div className="media-scene" key={scene.id}>
          <div className="media-scene-number">{String(index + 1).padStart(2, '0')}</div>
          <div className="media-scene-details"><strong>{scene.title}</strong><span>{scene.duration} seconds · {asset ? asset.name : 'No media uploaded'}</span></div>
          {asset && <button className="preview-media-btn" onClick={() => setPreviewId(scene.id)} title="Preview clip"><Play size={14}/></button>}
          <label className="upload-media-btn"><Upload size={14}/>{asset ? 'Replace' : 'Add media'}<input type="file" accept="image/*,video/*" onChange={e => { addAsset(scene.id, e.target.files?.[0]); e.target.value = '' }}/></label>
          {asset && <button className="remove-media-btn" onClick={() => removeAsset(scene.id)} title="Remove media"><Trash2 size={14}/></button>}
        </div>
      })}
    </div>
    {preview && previewAsset && <div className="media-preview"><div className="preview-title"><strong>{preview.title}</strong><button onClick={() => setPreviewId(null)}>Close</button></div>{previewAsset.type.startsWith('video/') ? <video src={previewAsset.url} controls playsInline/> : <img src={previewAsset.url} alt={preview.title}/>}</div>}
    <canvas ref={canvasRef} width="1280" height="720" className="render-canvas"/>
    {rendering && <div className="render-progress"><div><span>Rendering movie</span><strong>{progress}%</strong></div><div className="progress-track"><i style={{ width: progress + '%' }}/></div></div>}
    <div className="movie-actions"><button className="primary-btn" onClick={exportMovie} disabled={rendering}><Download size={16}/>{rendering ? 'Rendering...' : 'Export movie'}</button><span>Images and clips are processed on your device.</span></div>
    <div className="movie-notice">{message}</div>
  </section>
}
