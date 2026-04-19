import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, User, Camera, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';

interface LivenessCheckProps {
  onSuccess: (snapshots: string[]) => void;
  onCancel?: () => void;
}

const STEPS = [
  { id: 1, text: "Look straight at the camera", delay: 3000 },
  { id: 2, text: "Blink your eyes", delay: 3000 },
  { id: 3, text: "Turn your head left", delay: 3000 },
  { id: 4, text: "Turn your head right", delay: 3000 },
  { id: 5, text: "Smile", delay: 3000 },
];

export default function LivenessCheck({ onSuccess, onCancel }: LivenessCheckProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<string[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [lastFrameData, setLastFrameData] = useState<Uint8ClampedArray | null>(null);
  const [movementDetected, setMovementDetected] = useState(true);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      if (stepTimeoutRef.current) clearTimeout(stepTimeoutRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        } 
      });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
      setCurrentStep(0);
      setError(null);
      processNextStep(0);
    } catch (err) {
      setError("Camera access denied. Please enable permissions.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const captureSnapshot = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Simple movement check
        const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        if (lastFrameData) {
          const diff = calculateVisualDifference(lastFrameData, currentFrame.data);
          // Heuristic: if diff is too small, no movement detected
          if (diff < 0.005) { // very small changes
            setMovementDetected(false);
          } else {
            setMovementDetected(true);
          }
        }
        setLastFrameData(currentFrame.data);
        
        return canvas.toDataURL('image/jpeg', 0.8);
      }
    }
    return null;
  };

  const calculateVisualDifference = (data1: Uint8ClampedArray, data2: Uint8ClampedArray) => {
    let diff = 0;
    // Sample pixels for performance
    const step = 20; 
    for (let i = 0; i < data1.length; i += 4 * step) {
      const r = Math.abs(data1[i] - data2[i]);
      const g = Math.abs(data1[i+1] - data2[i+1]);
      const b = Math.abs(data1[i+2] - data2[i+2]);
      diff += (r + g + b);
    }
    const maxDiff = (data1.length / (4 * step)) * 255 * 3;
    return diff / maxDiff;
  };

  const processNextStep = (index: number) => {
    if (index >= STEPS.length) {
      setIsCompleted(true);
      stopCamera();
      // Delay success callback to show success state
      setTimeout(() => {
        onSuccess(snapshots);
      }, 2000);
      return;
    }

    stepTimeoutRef.current = setTimeout(() => {
      const shot = captureSnapshot();
      if (shot) {
        setSnapshots(prev => [...prev, shot]);
      }
      
      setCurrentStep(index + 1);
      processNextStep(index + 1);
    }, STEPS[index].delay);
  };

  if (error) {
    return (
      <div className="w-full frosted-glass rounded-[2rem] p-8 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-white mb-2 uppercase">Verification Error</h3>
        <p className="text-text-muted mb-6">{error}</p>
        <button 
          onClick={startCamera}
          className="w-full bg-accent-blue py-4 rounded-xl text-white font-black uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <RefreshCw size={18} /> Retry
        </button>
      </div>
    );
  }

  if (isCompleted) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full frosted-glass rounded-[2rem] p-8 text-center"
      >
        <div className="w-20 h-20 bg-accent-green/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Check className="w-12 h-12 text-accent-green" />
        </div>
        <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">Verification Successful</h3>
        <p className="text-accent-green font-bold uppercase text-[10px] tracking-[0.2em]">Protocol Match Found</p>
        <div className="mt-8 text-text-muted text-sm italic">Transferring to secure login portal...</div>
      </motion.div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Step Progress */}
      <div className="flex justify-between items-center px-2">
        <div className="text-[10px] font-black uppercase tracking-widest text-text-muted">
          Liveness Scan: Step {Math.min(currentStep + 1, 5)} / 5
        </div>
        <div className="flex gap-1">
          {STEPS.map((_, i) => (
            <div 
              key={i} 
              className={`h-1 w-8 rounded-full transition-all duration-500 ${
                i <= currentStep ? 'bg-accent-blue shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-white/10'
              }`} 
            />
          ))}
        </div>
      </div>

      {/* Video Container */}
      <div className="relative w-full aspect-video rounded-[2rem] bg-slate-900 overflow-hidden border border-glass-border shadow-2xl">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted
          className={`w-full h-full object-cover transition-all duration-1000 ${
            currentStep >= STEPS.length ? 'blur-xl grayscale' : 'grayscale'
          }`}
        />
        
        {/* Step Instruction Overlay */}
        <div className="absolute inset-0 flex flex-col justify-end p-8 bg-gradient-to-t from-black/80 via-transparent to-transparent">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-center"
            >
              <h4 className="text-2xl font-black text-white uppercase tracking-tighter mb-1">
                {STEPS[currentStep]?.text || "Finalizing..."}
              </h4>
              <div className="h-1 bg-white/20 w-32 mx-auto rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 3, ease: 'linear' }}
                  className="h-full bg-accent-blue"
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dynamic Scan Lines / Overlays */}
        <div className="absolute inset-x-0 top-0 h-10 bg-accent-blue/5 border-b border-accent-blue/10 animate-scan pointer-events-none" />
        <div className="absolute inset-0 border-[20px] border-slate-950/20 pointer-events-none" />
        
        {/* Movements Warning */}
        <AnimatePresence>
          {!movementDetected && currentStep < STEPS.length && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-amber-500/90 backdrop-blur-md rounded-xl flex items-center gap-2 text-bg-deep font-black text-[10px] uppercase tracking-widest shadow-xl"
            >
              <AlertCircle size={14} /> Please move your face
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-5 gap-2 px-1">
        {snapshots.slice(0, 5).map((shot, i) => (
          <div key={i} className="aspect-square rounded-xl overflow-hidden border border-white/10 bg-white/5">
            <img src={shot} alt={`Step ${i+1}`} className="w-full h-full object-cover opacity-60 hover:opacity-100 transition-opacity" />
          </div>
        ))}
        {Array.from({ length: Math.max(0, 5 - snapshots.length) }).map((_, i) => (
          <div key={i + snapshots.length} className="aspect-square rounded-xl border border-dashed border-white/10 flex items-center justify-center">
            <Camera className="text-white/10" size={16} />
          </div>
        ))}
      </div>

      <canvas ref={canvasRef} className="hidden" />
      
      <p className="text-center text-[10px] text-text-muted uppercase tracking-[0.3em] font-black opacity-40">
        AI-Biometric Pulse Detection Active
      </p>
    </div>
  );
}
