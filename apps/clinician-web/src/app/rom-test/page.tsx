'use client';

import { useEffect, useRef, useState } from 'react';

export default function ROMTestPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [debug, setDebug] = useState<any>({});

  useEffect(() => {
    let camera: any = null;

    const init = async () => {
      try {
        // Load MediaPipe from CDN
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/pose/pose.js');

        const video = videoRef.current!;
        const canvas = canvasRef.current!;

        // Get camera
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
        });

        video.srcObject = stream;

        // Wait for video metadata to load BEFORE playing
        await new Promise<void>(resolve => {
          video.onloadedmetadata = () => {
            console.log('Video metadata loaded');
            resolve();
          };
        });

        await video.play();

        // Extra delay to ensure dimensions are stable
        await new Promise(resolve => setTimeout(resolve, 200));

        // Get video natural dimensions
        const width = video.videoWidth;
        const height = video.videoHeight;

        console.log('Video dimensions:', { width, height });

        // Set canvas to EXACT match
        canvas.width = width;
        canvas.height = height;

        setDebug({
          video: `${width}x${height}`,
          canvas: `${canvas.width}x${canvas.height}`,
          match: canvas.width === width && canvas.height === height,
        });

        // Setup MediaPipe Pose
        const pose = new (window as any).Pose({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results: any) => {
          if (!results.poseLandmarks) return;

          const ctx = canvas.getContext('2d')!;
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Draw landmarks
          results.poseLandmarks.forEach((lm: any, i: number) => {
            const x = lm.x * canvas.width;
            const y = lm.y * canvas.height;

            ctx.beginPath();
            ctx.arc(x, y, 5, 0, 2 * Math.PI);
            ctx.fillStyle = '#FFD700';
            ctx.fill();

            // Show landmark index for key points
            if (i === 0 || i === 11 || i === 12) {
              ctx.fillStyle = '#FFFFFF';
              ctx.font = '14px Arial';
              ctx.fillText(i.toString(), x + 8, y - 8);
            }
          });

          // Draw shoulder line
          const left = results.poseLandmarks[11];
          const right = results.poseLandmarks[12];
          if (left && right) {
            ctx.beginPath();
            ctx.moveTo(left.x * canvas.width, left.y * canvas.height);
            ctx.lineTo(right.x * canvas.width, right.y * canvas.height);
            ctx.strokeStyle = '#FF6B00';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        });

        // Start camera
        camera = new (window as any).Camera(video, {
          onFrame: async () => {
            await pose.send({ image: video });
          },
          width,
          height,
        });
        camera.start();

      } catch (error) {
        console.error('Error:', error);
        setDebug({
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    };

    init();

    return () => {
      if (camera) camera.stop();
    };
  }, []);

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#000',
      padding: '20px'
    }}>
      <h1 style={{ color: '#FFF', marginBottom: '20px' }}>
        ROM Test - Barebones Implementation
      </h1>

      <div style={{ position: 'relative', width: '80%', maxWidth: '1200px' }}>
        <video
          ref={videoRef}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
          }}
          playsInline
          muted
        />
        <canvas
          ref={canvasRef}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div style={{
        color: '#FFF',
        marginTop: '20px',
        fontFamily: 'monospace',
        background: '#222',
        padding: '15px',
        borderRadius: '8px'
      }}>
        {debug.error ? (
          <div style={{ color: '#FF6B6B' }}>Error: {debug.error}</div>
        ) : (
          <>
            <div>Video Natural: {debug.video || 'Loading...'}</div>
            <div>Canvas Size: {debug.canvas || 'Loading...'}</div>
            <div>Match: {debug.match ? '✅ YES' : '❌ NO'}</div>
          </>
        )}
      </div>
    </div>
  );
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

