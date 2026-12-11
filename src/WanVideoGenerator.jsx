import { useMemo, useState } from 'react'
import { Film, Upload, FileJson, Play, Download, LoaderCircle, AlertCircle } from 'lucide-react'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function findMediaOutputs(historyEntry) {
  const found = []
  const outputs = historyEntry?.outputs || {}
  for (const [nodeId, output] of Object.entries(outputs)) {
    for (const kind of ['videos', 'gifs', 'images']) {
      for (const file of output?.[kind] || []) {
        if (file?.filename) found.push({ ...file, kind, nodeId })
      }
    }
  }
  return found
}

export default function WanVideoGenerator({ scenes, engineUrl }) {
  const [workflow, setWorkflow] = useState(null)
  const [workflowName, setWorkflowName] = useState('')
  const [positiveNode, setPositiveNode] = useState('')
  const [positiveField, setPositiveField] = useState('text')
  const [negativeNode, setNegativeNode] = useState('')
  const [negativeField, setNegativeField] = useState('text')
  const [imageNode, setImageNode] = useState('')
  const [imageField, setImageField] = useState('image')
  const [selectedScene, setSelectedScene] = useState(scenes[0]?.id ?? '')
  const [referenceImage, setReferenceImage] = useState(null)
  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('ComfyUI API workflow import karo. Wan 2.2 ke liye workflow aapke GPU server par configured hona chahiye.')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoName, setVideoName] = useState('')
  const [outputKind, setOutputKind] = useState('videos')
  const [busy, setBusy] = useState(false)

  const scene = useMemo(() => scenes.find(item => String(item.id) === String(selectedScene)) || scenes[0], [scenes, selectedScene])
  const baseUrl = (engineUrl || '').trim().replace(/\/$/, '')

  function importWorkflow(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Workflow JSON object nahi hai.')
        setWorkflow(parsed)
        setWorkflowName(file.name)
        setMessage('Workflow load ho gaya. Ab prompt node ID aur input field configure karo.')
        setStatus('ready')
      } catch (error) {
        setWorkflow(null)
        setStatus('error')
        setMessage(error.message || 'Workflow JSON read nahi ho saka.')
      }
    }
    reader.onerror = () => { setStatus('error'); setMessage('Workflow file read nahi ho saki.') }
    reader.readAsText(file)
  }

  function updateWorkflowNode(copy, nodeId, field, value, label) {
    if (!nodeId) return
    const node = copy[String(nodeId)]
    if (!node?.inputs) throw new Error(label + ' node ID workflow mein nahi mila.')
    if (!(field in node.inputs)) throw new Error(label + ' input field "' + field + '" is node mein nahi mila.')
    node.inputs[field] = value
  }

  async function generateVideo() {
    if (!baseUrl) { setStatus('error'); setMessage('Pehle AI Engine Manager mein ComfyUI server URL connect karo.'); return }
    if (!workflow) { setStatus('error'); setMessage('Pehle ComfyUI API workflow JSON import karo.'); return }
    if (!scene) { setStatus('error'); setMessage('Storyboard mein koi scene available nahi.'); return }
    if (!positiveNode) { setStatus('error'); setMessage('Positive prompt node ID enter karo.'); return }
    if (referenceImage && !imageNode) { setStatus('error'); setMessage('Image-to-video ke liye workflow ka image input node ID bhi enter karo.'); return }

    setBusy(true)
    setStatus('queued')
    setVideoUrl('')
    setMessage('Workflow prepare ho raha hai...')
    try {
      const promptGraph = JSON.parse(JSON.stringify(workflow))
      updateWorkflowNode(promptGraph, positiveNode, positiveField, [scene.prompt, scene.action, scene.camera, scene.lighting].filter(Boolean).join(', '), 'Positive prompt')
      if (negativeNode) updateWorkflowNode(promptGraph, negativeNode, negativeField, 'blurry, low quality, flicker, deformed anatomy, inconsistent character, watermark, text', 'Negative prompt')

      if (referenceImage && imageNode) {
        setMessage('Reference image ComfyUI server par upload ho rahi hai...')
        const form = new FormData()
        form.append('image', referenceImage)
        form.append('type', 'input')
        form.append('overwrite', 'true')
        const uploadResponse = await fetch(baseUrl + '/upload/image', { method: 'POST', body: form })
        if (!uploadResponse.ok) throw new Error('Image upload failed: HTTP ' + uploadResponse.status)
        const uploaded = await uploadResponse.json()
        updateWorkflowNode(promptGraph, imageNode, imageField, uploaded.name, 'Image input')
      }

      setStatus('queued')
      setMessage('Wan workflow ComfyUI queue mein bheja ja raha hai...')
      const queueResponse = await fetch(baseUrl + '/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptGraph, client_id: 'arzil-ai-studio' })
      })
      const queueData = await queueResponse.json().catch(() => ({}))
      if (!queueResponse.ok || queueData.error) throw new Error(queueData.error?.message || 'Queue request failed: HTTP ' + queueResponse.status)
      const promptId = queueData.prompt_id
      if (!promptId) throw new Error('ComfyUI ne prompt_id return nahi kiya. API workflow format check karo.')

      setStatus('running')
      setMessage('Generation chal rahi hai. Is tab ko open rakho...')
      let history = null
      for (let attempt = 0; attempt < 240; attempt++) {
        await wait(3000)
        const historyResponse = await fetch(baseUrl + '/history/' + encodeURIComponent(promptId))
        if (!historyResponse.ok) throw new Error('History check failed: HTTP ' + historyResponse.status)
        const historyData = await historyResponse.json()
        history = historyData[promptId]
        if (history?.status?.completed || history?.outputs && Object.keys(history.outputs).length) break
        if (history?.status?.status_str === 'error') throw new Error('ComfyUI workflow execution error. Server console mein details check karo.')
        if (attempt % 10 === 0) setMessage('Wan 2.2 generation abhi chal rahi hai... Queue ID: ' + promptId.slice(0, 8))
      }
      if (!history) throw new Error('Generation ka result time par nahi mila. ComfyUI history check karo.')
      const outputs = findMediaOutputs(history)
      const video = outputs.find(item => item.kind === 'videos' || item.kind === 'gifs')
      const image = outputs.find(item => item.kind === 'images')
      const result = video || image
      if (!result) throw new Error('Workflow complete hua lekin output media nahi mila. Video Combine/Save node enable karo.')
      const params = new URLSearchParams({ filename: result.filename, subfolder: result.subfolder || '', type: result.type || 'output' })
      setVideoUrl(baseUrl + '/view?' + params.toString())
      setVideoName(result.filename)
      setOutputKind(result.kind)
      setStatus('complete')
      setMessage(video ? 'Video generation complete. Preview aur download available hai.' : 'Workflow ne image output diya, video nahi. Wan video workflow mein video output node required hai.')
    } catch (error) {
      setStatus('error')
      setMessage((error?.message || 'Generation failed.') + ' CORS aur ComfyUI API access bhi check karo.')
    } finally {
      setBusy(false)
    }
  }

  async function downloadResult() {
    if (!videoUrl) return
    try {
      const response = await fetch(videoUrl)
      if (!response.ok) throw new Error('Download failed: HTTP ' + response.status)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = videoName || 'arzil-wan-video.mp4'
      a.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setMessage('Download nahi hui: ' + (error.message || 'Network error') + '. Server ka /view endpoint aur CORS check karo.')
    }
  }

  return <section className="panel wan-panel">
    <div className="panel-heading"><div><span className="step">07</span><div><h2>Wan 2.2 Video Generator</h2><p>ComfyUI API workflow se scene ko video mein generate karo.</p></div></div><span className="tag">REMOTE GPU</span></div>
    <div className="wan-warning"><AlertCircle size={16}/> Is feature ke liye Wan 2.2 API workflow aur running GPU server zaroori hai. UI workflow nahi, ComfyUI ka API-format JSON import karo.</div>
    <label>COMFYUI API WORKFLOW JSON</label>
    <label className="wan-upload"><FileJson size={16}/>{workflowName || 'Choose API workflow JSON'}<input type="file" accept=".json,application/json" onChange={e => importWorkflow(e.target.files?.[0])}/></label>
    {workflow && <div className="wan-loaded">Loaded: {workflowName} · {Object.keys(workflow).length} workflow nodes</div>}
    <div className="wan-config-grid">
      <div><label>POSITIVE PROMPT NODE ID</label><input value={positiveNode} onChange={e => setPositiveNode(e.target.value)} placeholder="e.g. 6"/><label>PROMPT INPUT FIELD</label><input value={positiveField} onChange={e => setPositiveField(e.target.value)} placeholder="text"/></div>
      <div><label>NEGATIVE PROMPT NODE ID (OPTIONAL)</label><input value={negativeNode} onChange={e => setNegativeNode(e.target.value)} placeholder="e.g. 7"/><label>NEGATIVE INPUT FIELD</label><input value={negativeField} onChange={e => setNegativeField(e.target.value)} placeholder="text"/></div>
    </div>
    <label>SCENE TO GENERATE</label>
    <select value={selectedScene} onChange={e => setSelectedScene(e.target.value)}>{scenes.map((item, index) => <option key={item.id} value={item.id}>Scene {index + 1}: {item.title}</option>)}</select>
    <label>IMAGE INPUT NODE ID (OPTIONAL — IMAGE TO VIDEO)</label>
    <div className="wan-config-grid">
      <input value={imageNode} onChange={e => setImageNode(e.target.value)} placeholder="Image loader node ID"/>
      <input value={imageField} onChange={e => setImageField(e.target.value)} placeholder="image"/>
    </div>
    <label className="wan-upload"><Upload size={15}/> {referenceImage ? referenceImage.name : 'Optional: choose starting image for image-to-video'}<input type="file" accept="image/*" onChange={e => setReferenceImage(e.target.files?.[0] || null)}/></label>
    <div className="wan-actions"><button className="primary-btn" onClick={generateVideo} disabled={busy || !workflow}><Play size={15}/>{busy ? 'Generating video...' : 'Generate selected scene video'}</button><span>{scene ? scene.duration + ' seconds planned' : 'No scene selected'}</span></div>
    {busy && <div className="render-progress"><div><span><LoaderCircle size={13}/> Wan 2.2 processing</span><strong>Running</strong></div><div className="progress-track"><i className="wan-indeterminate"/></div></div>}
    {videoUrl && <div className="wan-result"><div className="preview-title"><strong>{videoName}</strong><button onClick={downloadResult}><Download size={14}/> Download</button></div>{outputKind === 'images' ? <img src={videoUrl} alt="ComfyUI workflow output"/> : <video src={videoUrl} controls playsInline/>}</div>}
    <div className={'movie-notice wan-status ' + status}>{message}</div>
  </section>
}
