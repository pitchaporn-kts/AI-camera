'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';

interface HLSPlayerProps {
  src: string;
  camera_id: string;
  className?: string;
}

export default function HLSPlayer({ src, camera_id, className = "w-full h-full object-cover" }: HLSPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hls, setHls] = useState<Hls | null>(null);

  useEffect(() => {
    let hlsInstance: Hls | null = null;

    const loadVideo = async () => {
      if (!videoRef.current) return;

      try {
        setLoading(true);
        setError(null);

        // ลองใช้ native HLS support ก่อน (Safari)
        if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
          console.log('✅ Using native HLS support for:', src);
          videoRef.current.src = src;
          setLoading(false);
          return;
        }

        // ใช้ hls.js สำหรับ browser อื่น
        if (typeof window !== 'undefined') {
          try {
            if (Hls.isSupported()) {
              hlsInstance = new Hls({
                enableWorker: true,
                lowLatencyMode: true,
                backBufferLength: 90,
                maxBufferLength: 30,
                maxMaxBufferLength: 60,
                maxBufferSize: 60 * 1000 * 1000,
                maxBufferHole: 0.5,
                // CORS settings
                xhrSetup: (xhr: XMLHttpRequest) => {
                  xhr.withCredentials = false;
                }
              });
              
              hlsInstance.loadSource(src);
              hlsInstance.attachMedia(videoRef.current);
              setHls(hlsInstance);
              
              hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
                console.log('✅ HLS manifest loaded for camera:', camera_id);
                setLoading(false);
                videoRef.current?.play().catch((e) => {
                  console.warn('Autoplay prevented:', e);
                  setLoading(false);
                });
              });
              
              hlsInstance.on(Hls.Events.ERROR, (event: string, data: { fatal?: boolean; type?: string; details?: string }) => {
                console.error('❌ HLS Error:', data);
                if (data?.fatal) {
                  switch (data.type) {
                    case Hls.ErrorTypes.NETWORK_ERROR:
                      setError('เครือข่ายมีปัญหา - ตรวจสอบการเชื่อมต่อ');
                      break;
                    case Hls.ErrorTypes.MEDIA_ERROR:
                      setError('ไฟล์สื่อมีปัญหา - รูปแบบไม่รองรับ');
                      break;
                    default:
                      setError(`HLS Error: ${data.details}`);
                      break;
                  }
                  setLoading(false);
                }
              });

              hlsInstance.on(Hls.Events.FRAG_LOADED, () => {
                console.log('📦 HLS fragment loaded for camera:', camera_id);
              });
              
            } else {
              setError('เบราว์เซอร์ไม่รองรับ HLS streaming');
              setLoading(false);
            }
          } catch (importError) {
            console.error('❌ Failed to import hls.js:', importError);
            setError('ไม่สามารถโหลด HLS library ได้');
            setLoading(false);
          }
        }
      } catch (err) {
        console.error('❌ Failed to load HLS:', err);
        setError('ไม่สามารถโหลดสตรีมได้');
        setLoading(false);
      }
    };

    loadVideo();

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
        console.log('🗑️ HLS instance destroyed for camera:', camera_id);
      }
    };
  }, [src, camera_id]);

  // Retry function
  const retry = () => {
    setError(null);
    setLoading(true);
    if (hls) {
      hls.destroy();
    }
    // Re-trigger useEffect
    window.location.reload();
  };

  if (error) {
    return (
      <div className="aspect-video bg-gray-800 flex items-center justify-center text-white text-center">
        <div>
          <div className="text-2xl mb-2 text-red-500">🚫</div>
          <p className="text-sm font-medium">HLS Stream ไม่พร้อมใช้งาน</p>
          <p className="text-xs text-gray-400 mt-1">Camera {camera_id}</p>
          <p className="text-xs text-yellow-400 mt-2">{error}</p>
          <div className="mt-3 space-x-2">
            <button 
              className="px-3 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 transition-colors"
              onClick={() => window.open(src, '_blank')}
            >
              🔗 เปิดใน Player ภายนอก
            </button>
            <button 
              className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition-colors"
              onClick={retry}
            >
              🔄 ลองใหม่
            </button>
          </div>
          <div className="mt-2">
            <p className="text-xs text-gray-500 break-all max-w-[250px]">
              URL: {src}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="aspect-video relative">
      {loading && (
        <div className="absolute inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center text-white z-10">
          <div className="text-center">
            <div className="animate-spin text-2xl mb-2">⏳</div>
            <p className="text-sm">กำลังโหลด HLS Stream...</p>
            <p className="text-xs text-gray-300 mt-1">Camera {camera_id}</p>
            <div className="mt-2">
              <div className="w-32 bg-gray-700 rounded-full h-1">
                <div className="bg-blue-500 h-1 rounded-full animate-pulse" style={{ width: '60%' }}></div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <video
        ref={videoRef}
        className={className}
        autoPlay
        muted
        playsInline
        controls
        crossOrigin="anonymous"
        onLoadStart={() => {
          console.log('🎬 Video loading started:', camera_id);
          setLoading(true);
        }}
        onCanPlay={() => {
          console.log('✅ Video can play:', camera_id);
          setLoading(false);
        }}
        onLoadedData={() => {
          console.log('📊 Video data loaded:', camera_id);
          setLoading(false);
        }}
        onError={(e) => {
          console.error('❌ Video error:', e);
          setError('Video playback error');
          setLoading(false);
        }}
        onPlaying={() => {
          console.log('▶️ Video playing:', camera_id);
          setLoading(false);
        }}
      />
      
      {!loading && !error && (
        <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-bold animate-pulse">
          🔴 LIVE
        </div>
      )}
    </div>
  );
}
