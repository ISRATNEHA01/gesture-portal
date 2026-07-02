import React, { useEffect, useRef, useState } from 'react';
import { 
  Webcam, 
  Video, 
  VideoOff, 
  Sparkles, 
  Cpu, 
  Keyboard, 
  Zap, 
  AlertCircle, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  Palette, 
  RotateCw,
  Sliders,
  CheckCircle2,
  Info
} from 'lucide-react';
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';
import PortalCanvas from './components/PortalCanvas';

// 21 standard Hand Landmarks connections for drawing the skeletal mesh
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // Index finger
  [0, 9], [9, 10], [10, 11], [11, 12], // Middle finger
  [0, 13], [13, 14], [14, 15], [15, 16], // Ring finger
  [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [5, 9], [9, 13], [13, 17] // Palm bridge
];

type ThemeType = 'cyan' | 'magenta' | 'amber' | 'emerald' | 'gold';

interface GestureGuideItem {
  id: string;
  name: string;
  action: string;
  key: string;
  desc: string;
  color: string;
  icon: string;
}

const GESTURE_GUIDE: GestureGuideItem[] = [
  {
    id: 'Open_Palm',
    name: 'Open Palm',
    action: 'EXPAND PORTAL',
    key: '1',
    desc: 'Launches portal particles outwards in high-velocity radial streaks.',
    color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    icon: '✋'
  },
  {
    id: 'Closed_Fist',
    name: 'Closed Fist',
    action: 'FREEZE PORTAL',
    key: '2',
    desc: 'Halts all particles instantly, cooling them down to form a crystal grid.',
    color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    icon: '✊'
  },
  {
    id: 'Thumb_Up',
    name: 'Thumb Up',
    action: 'BLUE/CYAN THEME',
    key: '3',
    desc: 'Triggers a futuristic cosmic core color transition to Electric Cyan.',
    color: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
    icon: '👍'
  },
  {
    id: 'Victory',
    name: 'Victory (V-Sign)',
    action: 'CONFETTI BURST',
    key: '4',
    desc: 'Charges the portal core and erupts a spectacular rain of multi-colored stars.',
    color: 'text-pink-400 border-pink-500/30 bg-pink-500/10',
    icon: '✌️'
  },
  {
    id: 'Pointing_Up',
    name: 'Pointing Up',
    action: 'MOVE GLOWING ORB',
    key: '5',
    desc: 'Spawns an interactive plasma orb that tracks your index finger tip.',
    color: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
    icon: '☝️'
  }
];

export default function App() {
  // State variables
  const [modelLoadingState, setModelLoadingState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [modelErrorMsg, setModelErrorMsg] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [activeGesture, setActiveGesture] = useState<string>('None');
  const [confidence, setConfidence] = useState<number>(0);
  const [portalTheme, setPortalTheme] = useState<ThemeType>('cyan');
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [handDetected, setHandDetected] = useState<boolean>(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [fps, setFps] = useState<number>(0);
  const [showTutorial, setShowTutorial] = useState<boolean>(true);
  const [recentTriggerText, setRecentTriggerText] = useState<string>('System Ready. Calibrating...');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [keyboardFallbackActive, setKeyboardFallbackActive] = useState<boolean>(false);

  // References
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gestureRecognizerRef = useRef<GestureRecognizer | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const requestAnimationFrameIdRef = useRef<number | null>(null);
  const fpsIntervalRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const fallbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Theme transitions helper
  const handleThemeChange = (newTheme: ThemeType, source: string) => {
    setPortalTheme(newTheme);
    triggerBeep(440 + (['cyan', 'magenta', 'amber', 'emerald', 'gold'].indexOf(newTheme) * 80), 0.1);
    setRecentTriggerText(`Core theme synchronized to ${newTheme.toUpperCase()} via ${source}`);
  };

  // Play satisfying synth audio cues for interaction feedback (optional)
  const triggerBeep = (freq = 300, duration = 0.15) => {
    if (!audioEnabled) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.warn('Audio Context error:', e);
    }
  };

  // Handle Confetti audio visual cues
  const handleConfettiTrigger = () => {
    triggerBeep(587.33, 0.2); // D5 pitch
    setTimeout(() => triggerBeep(659.25, 0.15), 100); // E5 pitch
    setTimeout(() => triggerBeep(880, 0.3), 200); // A5 pitch
    setRecentTriggerText('CONFETTI ERUPTION! Portal core fully energized!');
  };

  // Keyboard Fallback system (User Goal 6)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in forms if there were any, but we don't have any inputs
      let matchedGesture: string | null = null;
      let matchedTheme: ThemeType | null = null;

      switch (e.key) {
        case '1':
          matchedGesture = 'Open_Palm';
          break;
        case '2':
          matchedGesture = 'Closed_Fist';
          break;
        case '3':
          matchedGesture = 'Thumb_Up';
          matchedTheme = 'cyan';
          break;
        case '4':
          matchedGesture = 'Victory';
          break;
        case '5':
          matchedGesture = 'Pointing_Up';
          // Set pointers to center for fallback pointer
          setPointerPos({ x: 0.5, y: 0.5 });
          break;
        default:
          return; // ignore other keys
      }

      if (matchedGesture) {
        e.preventDefault();
        setKeyboardFallbackActive(true);
        setActiveGesture(matchedGesture);
        setConfidence(100);
        setHandDetected(true);

        if (matchedGesture === 'Closed_Fist') {
          triggerBeep(180, 0.25);
          setRecentTriggerText('KEYBOARD TRIG: Portal rotation frozen [Fist]');
        } else if (matchedGesture === 'Open_Palm') {
          triggerBeep(330, 0.15);
          setRecentTriggerText('KEYBOARD TRIG: Portal particles expanded [Palm]');
        } else if (matchedGesture === 'Thumb_Up' && matchedTheme) {
          handleThemeChange(matchedTheme, 'Keyboard fallback key "3"');
        } else if (matchedGesture === 'Pointing_Up') {
          triggerBeep(440, 0.1);
          setRecentTriggerText('KEYBOARD TRIG: Orbit orb initialized [Pointing Up]');
        }

        // Clear any previous timeout
        if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);

        // Keep fallback gesture active for 2.5 seconds, then return to None
        fallbackTimeoutRef.current = setTimeout(() => {
          setActiveGesture('None');
          setConfidence(0);
          setHandDetected(false);
          setPointerPos(null);
          setKeyboardFallbackActive(false);
        }, 2500);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);
    };
  }, [audioEnabled, portalTheme]);

  // Clickable playground buttons
  const triggerManualGesture = (gestureId: string) => {
    setKeyboardFallbackActive(true);
    setActiveGesture(gestureId);
    setConfidence(100);
    setHandDetected(true);

    if (gestureId === 'Pointing_Up') {
      setPointerPos({ x: 0.5 + (Math.random() - 0.5) * 0.4, y: 0.5 + (Math.random() - 0.5) * 0.4 });
    }

    if (gestureId === 'Thumb_Up') {
      const themes: ThemeType[] = ['cyan', 'magenta', 'amber', 'emerald', 'gold'];
      const nextTheme = themes[Math.floor(Math.random() * themes.length)];
      handleThemeChange(nextTheme, 'Manual Quick Button');
    } else if (gestureId === 'Closed_Fist') {
      triggerBeep(180, 0.25);
      setRecentTriggerText('MANUAL TRIG: Portal frozen [Fist]');
    } else if (gestureId === 'Open_Palm') {
      triggerBeep(330, 0.15);
      setRecentTriggerText('MANUAL TRIG: Portal expanded [Palm]');
    } else if (gestureId === 'Pointing_Up') {
      triggerBeep(440, 0.1);
      setRecentTriggerText('MANUAL TRIG: Plasma orb deployed');
    }

    if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);
    fallbackTimeoutRef.current = setTimeout(() => {
      setActiveGesture('None');
      setConfidence(0);
      setHandDetected(false);
      setPointerPos(null);
      setKeyboardFallbackActive(false);
    }, 2500);
  };

  // Initialize MediaPipe Gesture Recognizer
  const initializeGestureRecognizer = async () => {
    if (gestureRecognizerRef.current) return; // already initialized
    
    try {
      setModelLoadingState('loading');
      setRecentTriggerText('Downloading MediaPipe intelligence assets...');
      console.log('Starting MediaPipe initialization...');
      
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
      );
      
      console.log('FilesetResolver loaded, creating gesture recognizer...');
      
      const recognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
        minPresenceConfidence: 0.5
      });

      gestureRecognizerRef.current = recognizer;
      setModelLoadingState('loaded');
      setRecentTriggerText('✓ Gesture model calibrated. System ready to open webcam.');
      console.log('MediaPipe gesture recognizer initialized successfully');
      triggerBeep(600, 0.35);
    } catch (err: any) {
      console.error('Failed to load gesture model:', err);
      setModelLoadingState('error');
      const errorMsg = err?.message || 'Failed to download MediaPipe fileset. Please check your network connection.';
      setModelErrorMsg(errorMsg);
      setRecentTriggerText('⚠ Calibration failed. Falling back to high-fidelity virtual control.');
      console.error('MediaPipe error details:', {
        message: err?.message,
        stack: err?.stack,
        name: err?.name
      });
    }
  };

  // Load the model automatically on mount
  useEffect(() => {
    initializeGestureRecognizer();
    
    return () => {
      stopCamera();
    };
  }, []);

  // Request & Start Camera
  const startCamera = async () => {
    if (cameraActive) return;
    
    try {
      setRecentTriggerText('Initializing video stream, requesting camera permissions...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Ensure video plays and has proper event handling
        const handleVideoReady = () => {
          if (videoRef.current && !requestAnimationFrameIdRef.current) {
            // Start the prediction loop when video is ready
            setRecentTriggerText('Quantum stream initialized. Align your hand to project gestures.');
            triggerBeep(520, 0.2);
            requestAnimationFrameIdRef.current = requestAnimationFrame(predictLoop);
          }
          videoRef.current?.removeEventListener('loadedmetadata', handleVideoReady);
        };

        videoRef.current.addEventListener('loadedmetadata', handleVideoReady);
        
        // Explicitly play the video
        try {
          const playPromise = videoRef.current.play();
          if (playPromise !== undefined) {
            await playPromise.catch((err: any) => {
              console.warn('Video autoplay failed, attempting manual play:', err);
              // Retry play on next user interaction
              setTimeout(() => {
                videoRef.current?.play().catch((e: any) => console.error('Play failed:', e));
              }, 100);
            });
          }
        } catch (playErr) {
          console.warn('Error calling play():', playErr);
        }
      }
      setCameraActive(true);
    } catch (err: any) {
      console.error('Camera access error:', err);
      
      let errorMessage = 'Camera access could not be acquired. You can still play with the portal fully using fallback buttons & keyboard keys 1-5!';
      let userFeedback = 'Access denied or device busy. Using fallback console.';
      
      // Provide specific error messages based on the error type
      if (err.name === 'NotAllowedError') {
        userFeedback = 'Camera permission denied. Please enable camera access in your browser settings.';
        errorMessage = `Camera Permission Denied: You must grant camera permissions to use gesture recognition. 
        
To enable:
- Chrome/Edge: Settings → Privacy & Security → Site Settings → Camera → Allow for this site
- Firefox: Preferences → Privacy & Security → Permissions → Camera → Allow for this site
- Safari: Settings → Websites → Camera → Allow

You can still use the keyboard fallback (1-5 keys) and manual buttons!`;
      } else if (err.name === 'NotFoundError') {
        userFeedback = 'No camera device found on this system.';
        errorMessage = 'No camera device detected. Please ensure your device has a working webcam.';
      } else if (err.name === 'NotReadableError') {
        userFeedback = 'Camera is in use by another application.';
        errorMessage = 'Camera is already in use by another application or browser tab. Please close other camera apps and try again.';
      } else if (err.name === 'SecurityError') {
        userFeedback = 'Camera access blocked by browser security policy.';
        errorMessage = 'Camera access is blocked by your browser\'s security policy. This application requires HTTPS for camera access (except on localhost).';
      }
      
      setRecentTriggerText(userFeedback);
      alert(errorMessage);
    }
  };

  // Stop Camera
  const stopCamera = () => {
    if (requestAnimationFrameIdRef.current) {
      cancelAnimationFrame(requestAnimationFrameIdRef.current);
      requestAnimationFrameIdRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }
    
    // Clear video overlay
    const canvas = videoOverlayCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    setCameraActive(false);
    setHandDetected(false);
    setActiveGesture('None');
    setConfidence(0);
    setPointerPos(null);
    setRecentTriggerText('Quantum stream terminated. Portal stable.');
  };

  // Main real-time prediction and mesh rendering loop
  const predictLoop = async () => {
    const video = videoRef.current;
    const recognizer = gestureRecognizerRef.current;
    const overlayCanvas = videoOverlayCanvasRef.current;

    if (!video || !recognizer || video.paused || video.ended) {
      return;
    }

    // Set matching aspect ratio canvas size for hand landmarks overlay
    if (overlayCanvas && video.videoWidth && video.videoHeight) {
      if (overlayCanvas.width !== video.videoWidth || overlayCanvas.height !== video.videoHeight) {
        overlayCanvas.width = video.videoWidth;
        overlayCanvas.height = video.videoHeight;
      }
    }

    const now = performance.now();
    
    // Track FPS
    frameCountRef.current++;
    if (now - fpsIntervalRef.current >= 1000) {
      setFps(frameCountRef.current);
      frameCountRef.current = 0;
      fpsIntervalRef.current = now;
    }

    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      
      try {
        const timestamp = now;
        const results = recognizer.recognizeForVideo(video, timestamp);

        const ctx = overlayCanvas?.getContext('2d');
        if (ctx && overlayCanvas) {
          ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
          
          if (results.gestures && results.gestures.length > 0 && results.landmarks && results.landmarks.length > 0) {
            setHandDetected(true);
            
            try {
              // Safe access to gesture data
              const handGestures = results.gestures[0];
              let categoryName = 'None';
              let score = 0;
              
              if (handGestures && handGestures.length > 0) {
                const topGesture = handGestures[0];
                categoryName = topGesture?.categoryName || 'None';
                score = topGesture?.score || 0;
                
                console.log('Detected gesture:', { categoryName, score });
              }
              
              // Exclude empty gestures
              if (categoryName && categoryName !== 'None') {
                // Update gesture
                setActiveGesture(categoryName);
                setConfidence(Math.round(score * 100));

                // Gesture-specific actions
                if (categoryName === 'Thumb_Up') {
                  // Change theme to cyan on thumb up
                  if (portalTheme !== 'cyan') {
                    handleThemeChange('cyan', 'Live Thumb Up gesture');
                  }
                }
              } else {
                setActiveGesture('None');
                setConfidence(0);
              }

              // Draw hand skeleton mesh directly on overlay canvas
              const landmarks = results.landmarks[0];
              if (landmarks) {
                // Map Index Finger Tip (Landmark 8) for Pointing_Up gesture pointer
                if (categoryName === 'Pointing_Up') {
                  const indexTip = landmarks[8];
                  if (indexTip) {
                    // Map properly (handle mirroring)
                    const mappedX = isMirrored ? (1 - indexTip.x) : indexTip.x;
                    setPointerPos({ x: mappedX, y: indexTip.y });
                  }
                } else {
                  setPointerPos(null);
                }

                // Render skeleton mesh lines
                ctx.strokeStyle = portalTheme === 'cyan' ? '#06b6d4' : 
                                  portalTheme === 'magenta' ? '#ec4899' :
                                  portalTheme === 'amber' ? '#f59e0b' : 
                                  portalTheme === 'emerald' ? '#10b981' : '#eab308';
                ctx.lineWidth = 3;
                ctx.shadowBlur = 10;
                ctx.shadowColor = ctx.strokeStyle;

                // Draw Connections
                HAND_CONNECTIONS.forEach(([start, end]) => {
                  const ptStart = landmarks[start];
                  const ptEnd = landmarks[end];
                  if (ptStart && ptEnd) {
                    ctx.beginPath();
                    ctx.moveTo(ptStart.x * overlayCanvas.width, ptStart.y * overlayCanvas.height);
                    ctx.lineTo(ptEnd.x * overlayCanvas.width, ptEnd.y * overlayCanvas.height);
                    ctx.stroke();
                  }
                });

                // Draw Individual joint nodes with futuristic dots
                ctx.shadowBlur = 5;
                landmarks.forEach((landmark, index) => {
                  if (landmark) {
                    ctx.beginPath();
                    ctx.arc(landmark.x * overlayCanvas.width, landmark.y * overlayCanvas.height, 5, 0, Math.PI * 2);
                    // Color fingertips differently for high quality UI
                    const isFingerTip = [4, 8, 12, 16, 20].includes(index);
                    ctx.fillStyle = isFingerTip ? '#ffffff' : 'rgba(255, 255, 255, 0.7)';
                    ctx.fill();
                  }
                });

                // Draw a cool target box around the hand bounding box
                const xs = landmarks.map(l => (l && l.x) || 0).filter(x => x > 0);
                const ys = landmarks.map(l => (l && l.y) || 0).filter(y => y > 0);
                
                if (xs.length > 0 && ys.length > 0) {
                  const minX = Math.min(...xs) * overlayCanvas.width - 20;
                  const maxX = Math.max(...xs) * overlayCanvas.width + 20;
                  const minY = Math.min(...ys) * overlayCanvas.height - 20;
                  const maxY = Math.max(...ys) * overlayCanvas.height + 20;

                  ctx.save();
                  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                  ctx.setLineDash([4, 4]);
                  ctx.lineWidth = 1;
                  ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
                  
                  // Tech indicator labels
                  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                  ctx.font = '9px monospace';
                  ctx.fillText('HAND DETECTED', minX + 5, minY - 5);
                  ctx.restore();
                }
              }
            } catch (err) {
              console.error('Error processing hand landmarks:', err);
            }
          } else {
            // No hand detected
            setHandDetected(false);
            setActiveGesture('None');
            setConfidence(0);
            setPointerPos(null);
          }
        }
      } catch (err) {
        console.error('MediaPipe processing error:', err);
      }
    }

    requestAnimationFrameIdRef.current = requestAnimationFrame(predictLoop);
  };

  // Helper colors
  const activeColorTheme = {
    cyan: 'border-cyan-500/50 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]',
    magenta: 'border-pink-500/50 text-pink-400 shadow-[0_0_15px_rgba(236,72,153,0.3)]',
    amber: 'border-amber-500/50 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]',
    emerald: 'border-emerald-500/50 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]',
    gold: 'border-yellow-500/50 text-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]'
  }[portalTheme];

  return (
    <div className="min-h-screen bg-[#070b19] text-slate-100 flex flex-col font-sans relative overflow-hidden selection:bg-cyan-500/30 selection:text-white">
      
      {/* Background visual element */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(16,24,48,0.7),transparent_50%)] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-full bg-[radial-gradient(circle_at_bottom_left,rgba(11,21,39,0.9),transparent_60%)] pointer-events-none" />

      {/* Futuristic Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* HEADER NAVBAR */}
      <header className="relative z-20 border-b border-slate-800 bg-slate-950/70 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-md shadow-cyan-500/20">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h1 id="app_title" className="text-xl font-bold tracking-wider bg-gradient-to-r from-white via-slate-100 to-cyan-400 bg-clip-text text-transparent font-sans">
              GESTURE PORTAL
            </h1>
            <p className="text-[10px] text-slate-400 font-mono tracking-wider flex items-center gap-1.5 uppercase">
              <Cpu className="w-3 h-3 text-cyan-400" /> Real-time computer vision core v1.2
            </p>
          </div>
        </div>

        {/* HUD Toolbar status */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-1.5 flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-slate-400 pl-1.5 pr-1 font-bold">THEME CORE:</span>
            {(['cyan', 'magenta', 'amber', 'emerald', 'gold'] as ThemeType[]).map((t) => (
              <button
                key={t}
                onClick={() => handleThemeChange(t, 'Toolbar Palette Click')}
                className={`w-5 h-5 rounded-full border transition-all duration-200 capitalize ${
                  portalTheme === t 
                    ? 'border-white scale-125 shadow-[0_0_8px_currentColor]' 
                    : 'border-transparent opacity-60 hover:opacity-100 hover:scale-110'
                }`}
                style={{ 
                  backgroundColor: 
                    t === 'cyan' ? '#06b6d4' : 
                    t === 'magenta' ? '#ec4899' : 
                    t === 'amber' ? '#f59e0b' : 
                    t === 'emerald' ? '#10b981' : '#eab308',
                  color:
                    t === 'cyan' ? '#06b6d4' : 
                    t === 'magenta' ? '#ec4899' : 
                    t === 'amber' ? '#f59e0b' : 
                    t === 'emerald' ? '#10b981' : '#eab308'
                }}
                title={`Switch to ${t} portal engine`}
              />
            ))}
          </div>

          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className={`p-2 rounded-lg border transition-all flex items-center justify-center ${
              audioEnabled 
                ? 'bg-slate-800/80 border-cyan-500/40 text-cyan-400' 
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title={audioEnabled ? 'Mute audio feedback' : 'Unmute audio feedback'}
          >
            {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowTutorial(!showTutorial)}
            className={`p-2 rounded-lg border transition-all flex items-center justify-center gap-1.5 text-xs ${
              showTutorial 
                ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' 
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span className="hidden md:inline">Legend</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        
        {/* LEFT COLUMN: CAMERA / SKELETON FEED (4 or 5cols depending on screen size) */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 backdrop-blur-md flex flex-col relative overflow-hidden group">
            
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${cameraActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`} />
                <span className="font-mono text-xs tracking-wider text-slate-300">NEURAL WEBCAM FEED</span>
              </div>
              <div className="flex items-center gap-2">
                {cameraActive && (
                  <button
                    onClick={() => setIsMirrored(!isMirrored)}
                    className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 text-[10px] font-mono flex items-center gap-1"
                    title="Toggle horizontal mirror"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>{isMirrored ? 'MIRRORED' : 'STANDARD'}</span>
                  </button>
                )}
                {cameraActive && (
                  <span className="font-mono text-[10px] text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                    FPS: {fps}
                  </span>
                )}
              </div>
            </div>

            {/* Video + Landmark Overlay Stage */}
            <div className="relative w-full aspect-video rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center overflow-hidden group shadow-[inset_0_4px_20px_rgba(0,0,0,0.6)]">
              
              {/* Webcam stream rendering */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transition-transform duration-300 ${isMirrored ? 'scale-x-[-1]' : ''} ${cameraActive ? 'block' : 'hidden'}`}
              />

              {/* Hand Landmark overlay drawing canvas */}
              <canvas
                ref={videoOverlayCanvasRef}
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-10 ${isMirrored ? 'scale-x-[-1]' : ''}`}
              />

              {/* Offline/Placeholder HUD display */}
              {!cameraActive && (
                <div className="flex flex-col items-center justify-center p-6 text-center h-full max-w-sm">
                  <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-slate-700/50 flex items-center justify-center text-slate-400 mb-4 shadow-lg">
                    <VideoOff className="w-8 h-8" />
                  </div>
                  <h3 className="text-slate-200 font-semibold mb-2">Camera Portal Offline</h3>
                  <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                    Allow camera access to map hand gestures in real-time. Or click fallbacks to bypass camera completely.
                  </p>
                  
                  {modelLoadingState === 'loading' ? (
                    <button disabled className="w-full bg-slate-800 border border-slate-700 text-slate-400 font-mono text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-slate-500 border-t-white rounded-full animate-spin" />
                      CALIBRATING INTELLIGENCE...
                    </button>
                  ) : modelLoadingState === 'error' ? (
                    <div className="w-full">
                      <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2 text-[11px] rounded mb-3 font-mono text-left">
                        <strong>Error:</strong> {modelErrorMsg}
                      </div>
                      <button 
                        onClick={startCamera} 
                        className="w-full bg-slate-800 hover:bg-slate-700 text-white font-mono text-xs py-2.5 px-4 rounded-lg border border-slate-700"
                      >
                        PROCEED WITHOUT MODEL (MANUAL FALLBACKS)
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={startCamera}
                      className="w-full relative overflow-hidden bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-medium text-sm py-3 px-5 rounded-xl shadow-lg shadow-cyan-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 group-hover:scale-[1.02]"
                    >
                      <Video className="w-4 h-4" />
                      START CAMERA PORTAL
                    </button>
                  )}
                </div>
              )}

              {/* Mini feedback layer showing hand presence */}
              {cameraActive && (
                <div className="absolute bottom-3 left-3 z-20 bg-slate-950/80 backdrop-blur border border-slate-800 px-2 py-1 rounded text-[10px] font-mono tracking-wider flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${handDetected ? 'bg-cyan-400 animate-ping' : 'bg-red-500'}`} />
                  {handDetected ? (
                    <span className="text-cyan-400">HAND DETECTED ({confidence}%)</span>
                  ) : (
                    <span className="text-slate-400">NO HAND IN FIELD</span>
                  )}
                </div>
              )}
            </div>

            {/* Stop Stream action */}
            {cameraActive && (
              <div className="mt-3 flex gap-2">
                <button
                  onClick={stopCamera}
                  className="flex-1 bg-red-950/40 hover:bg-red-900/40 border border-red-800/40 text-red-400 text-xs py-2 rounded-lg font-mono flex items-center justify-center gap-1.5 transition-colors"
                >
                  <VideoOff className="w-3.5 h-3.5" />
                  SHUT DOWN STREAM
                </button>
              </div>
            )}
          </div>

          {/* QUICK INTERACTIVE PLAYGROUND (User Goals 4-6 manual click overrides) */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 backdrop-blur-md flex flex-col">
            <h3 className="font-mono text-xs tracking-wider text-slate-300 mb-3 flex items-center gap-1.5">
              <Keyboard className="w-4 h-4 text-cyan-400" /> QUICK ACTION CONTROLS & MANUAL OVERRIDES
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              No webcam? Or want to test immediately? Tap key <strong>1–5</strong> on your keyboard or press the controls below to inject simulated gestures:
            </p>

            <div className="grid grid-cols-1 gap-2">
              {GESTURE_GUIDE.map((g) => (
                <button
                  key={g.id}
                  onClick={() => triggerManualGesture(g.id)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all text-xs ${
                    activeGesture === g.id && keyboardFallbackActive
                      ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-md'
                      : 'bg-slate-900/40 hover:bg-slate-900/80 border-slate-800/60 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{g.icon}</span>
                    <div>
                      <div className="font-semibold flex items-center gap-1.5">
                        {g.name} 
                        {activeGesture === g.id && keyboardFallbackActive && (
                          <span className="text-[9px] bg-cyan-400 text-slate-950 px-1 py-0.1 rounded font-bold uppercase tracking-wider">Active</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{g.action}</div>
                    </div>
                  </div>
                  <kbd className="bg-slate-950 text-[10px] border border-slate-700 px-2 py-1 rounded-md font-mono text-slate-400 font-bold">
                    Key {g.key}
                  </kbd>
                </button>
              ))}
            </div>
          </div>

          {/* TELEMETRY FEEDBACK PANEL */}
          <div className="bg-slate-950/50 border border-slate-800/50 rounded-xl p-3 backdrop-blur-sm font-mono text-[10px]">
            <div className="flex justify-between text-slate-500 pb-1.5 mb-1.5 border-b border-slate-800/50 uppercase">
              <span>SYSTEM LOGS</span>
              <span>UTC LOGGING ACTIVE</span>
            </div>
            <div className="text-slate-300 line-clamp-2 leading-relaxed">
              <span className="text-cyan-400">⚡ INFO:</span> {recentTriggerText}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: FUTURISTIC PORTAL CANVAS AND INTERACTIVE HUD PANEL (7cols) */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          
          {/* Main Visual Arena */}
          <div className="flex-1 min-h-[400px] lg:h-full relative flex flex-col">
            <PortalCanvas 
              gesture={activeGesture} 
              pointerPos={pointerPos}
              theme={portalTheme}
              onConfettiTriggered={handleConfettiTrigger}
            />

            {/* HUD GESTURE READOUT OVERLAY (User Goal 5: Big HUD label) */}
            <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-slate-950/80 border border-slate-800 backdrop-blur-md flex items-center justify-between shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)]">
              <div className="space-y-1">
                <span className="text-[10px] font-mono tracking-widest text-slate-400 block uppercase">
                  ACTIVE GESTURE READOUT
                </span>
                
                <div className="flex items-center gap-2">
                  <div className={`text-3xl transition-transform duration-300 ${activeGesture !== 'None' ? 'scale-125' : ''}`}>
                    {GESTURE_GUIDE.find(g => g.id === activeGesture)?.icon || '🌌'}
                  </div>
                  <h2 className="text-2xl font-black font-sans tracking-wide text-white flex items-center gap-2">
                    {activeGesture === 'None' ? 'CALM HARMONY' : activeGesture.replace('_', ' ')}
                  </h2>
                </div>
              </div>

              <div className={`border rounded-lg px-4 py-2 text-right transition-all duration-300 ${activeColorTheme}`}>
                <div className="text-[10px] font-mono text-slate-400 block uppercase">SYSTEM IMPACT</div>
                <div className="text-sm font-bold tracking-wider font-mono">
                  {activeGesture === 'Open_Palm' && 'EXPANDING'}
                  {activeGesture === 'Closed_Fist' && 'FROZEN'}
                  {activeGesture === 'Thumb_Up' && 'THEMING'}
                  {activeGesture === 'Victory' && 'ENERGIZED'}
                  {activeGesture === 'Pointing_Up' && 'TARGETING'}
                  {activeGesture === 'None' && 'STABLE DRIFT'}
                </div>
              </div>
            </div>
          </div>

          {/* TUTORIAL / LEGEND DRAWER (Showable) */}
          {showTutorial && (
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 backdrop-blur-md animate-fade-in">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800/80">
                <h4 className="font-mono text-xs font-bold text-cyan-400 flex items-center gap-1.5 uppercase">
                  <Info className="w-4 h-4 text-cyan-400" /> Hand Gesture Command Protocol
                </h4>
                <button 
                  onClick={() => setShowTutorial(false)}
                  className="text-[10px] font-mono text-slate-500 hover:text-slate-300 transition-colors"
                >
                  DISMISS
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {GESTURE_GUIDE.map((g) => (
                  <div 
                    key={g.id}
                    className={`p-2.5 rounded-xl border text-center flex flex-col justify-between transition-all duration-300 ${
                      activeGesture === g.id 
                        ? 'border-cyan-500/50 bg-cyan-500/10 scale-105 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                        : 'bg-slate-900/40 border-slate-800/60'
                    }`}
                  >
                    <div className="text-2xl mb-1.5">{g.icon}</div>
                    <div>
                      <h5 className="font-bold text-slate-200 text-xs leading-none truncate">{g.name}</h5>
                      <div className="text-[9px] text-cyan-400 font-mono mt-1 font-semibold uppercase truncate">
                        {g.action}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-normal text-left md:text-center font-normal">
                        {g.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="relative z-20 border-t border-slate-800 bg-slate-950/80 backdrop-blur-md py-4 px-6 mt-auto text-center flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <div>
          <span>Powered by </span>
          <a 
            href="https://developers.google.com/mediapipe/solutions/vision/gesture_recognizer" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-cyan-400 hover:underline font-mono font-bold"
          >
            Google MediaPipe Vision Task SDK
          </a>
        </div>
        <div className="font-mono text-[10px] text-slate-500">
          GESTURE PORTAL CORRELATION CORE • LOCAL SECURE DEPLOYMENT
        </div>
      </footer>
    </div>
  );
}
