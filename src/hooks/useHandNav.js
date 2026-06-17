import { useEffect, useRef, useState } from 'react'
import { waitForGlobal, getCameraStream, initHandsWithRetry, loadMediaPipeAssets } from '../utils/camera'

export function useHandNav() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const handsRef = useRef(null)
  const cameraRef = useRef(null)
  const pinchingRef = useRef(false)
  const cancelledRef = useRef(false)
  const selectedCameraRef = useRef('')

  const [cursor, setCursor] = useState(null)
  const [isPinching, setIsPinching] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [loadMsg, setLoadMsg] = useState('Starting camera…')
  const [cameras, setCameras] = useState([])
  const [selectedCamera, setSelectedCamera] = useState('')

  function onHandResults(results) {
    if (cancelledRef.current) return
    if (!results.multiHandLandmarks?.length) {
      setCursor(null)
      if (pinchingRef.current) { pinchingRef.current = false; setIsPinching(false) }
      return
    }
    const lm = results.multiHandLandmarks[0]
    setCursor({ x: 1 - lm[8].x, y: lm[8].y })

    const dx = lm[4].x - lm[8].x
    const dy = lm[4].y - lm[8].y
    const pinching = Math.sqrt(dx * dx + dy * dy) < 0.06
    if (pinching !== pinchingRef.current) {
      pinchingRef.current = pinching
      setIsPinching(pinching)
    }
  }

  async function startCamera(deviceId) {
    let stream
    try {
      setLoadMsg('Starting camera…')
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      const constraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: 640, height: 480 }
          : { width: 640, height: 480 },
        audio: false
      }
      stream = await getCameraStream(constraints)
    } catch {
      setLoadMsg('Camera denied — allow camera and refresh.')
      return
    }
    if (cancelledRef.current) { stream.getTracks().forEach(t => t.stop()); return }
    streamRef.current = stream

    if (videoRef.current) {
      videoRef.current.srcObject = stream
      await new Promise(r => { videoRef.current.onloadedmetadata = r })
      await videoRef.current.play()
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      setCameras(devices.filter(d => d.kind === 'videoinput'))
      const activeId = stream.getVideoTracks()[0]?.getSettings()?.deviceId || deviceId || ''
      selectedCameraRef.current = activeId
      setSelectedCamera(activeId)
    } catch {}

    setLoadMsg('Loading hand tracking…')
    const assetsLoaded = await loadMediaPipeAssets()
    if (cancelledRef.current) return
    if (!assetsLoaded) { setLoadMsg('Hand model not loaded.'); return }

    if (!handsRef.current) {
      try {
        const hands = await initHandsWithRetry(() => new window.Hands({
          locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
        }))
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.6
        })
        hands.onResults(onHandResults)
        if (cancelledRef.current) return
        handsRef.current = hands
      } catch {
        setLoadMsg('Hand model failed to load — check connection and refresh.')
        return
      }
    }
    setCameraReady(true)

    if (cameraRef.current) try { cameraRef.current.stop() } catch {}
    const cam = new window.Camera(videoRef.current, {
      onFrame: async () => {
        if (handsRef.current) await handsRef.current.send({ image: videoRef.current })
      },
      width: 640,
      height: 480
    })
    cam.start()
    cameraRef.current = cam
  }

  useEffect(() => {
    cancelledRef.current = false
    startCamera()

    return () => {
      cancelledRef.current = true
      if (cameraRef.current) try { cameraRef.current.stop() } catch {}
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      handsRef.current = null
    }
  }, [])

  function switchCamera(deviceId) {
    if (!deviceId || deviceId === selectedCameraRef.current) return
    setCameraReady(false)
    startCamera(deviceId)
  }

  return { videoRef, cursor, isPinching, cameraReady, loadMsg, cameras, selectedCamera, switchCamera }
}
