import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterAppearance } from '../character/types';
import { VelocityRunner } from '../character/VelocityRunner';
import { CameraController } from '../game/CameraController';
import { CollectiblesRenderer } from '../game/CollectiblesRenderer';
import { EnvironmentManager } from '../game/EnvironmentManager';
import type { GameManager } from '../game/GameManager';
import { ObstaclesRenderer } from '../game/ObstaclesRenderer';
import { ParticleManager } from '../game/ParticleManager';
import { PostProcessingRig } from '../game/PostProcessingRig';
import type { GraphicsQuality } from '../game/types';

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function GameLoopDriver({ gameManager }: { gameManager: GameManager }) {
  useFrame((_, delta) => {
    gameManager.stepFrame(delta);
  });
  return null;
}

interface GameViewportProps {
  gameManager: GameManager;
  appearance: CharacterAppearance;
  graphicsQuality: GraphicsQuality;
  isPlaying: boolean;
}

function ShadowSync({ enabled }: { enabled: boolean }) {
  const { gl } = useThree();
  useEffect(() => {
    gl.shadowMap.enabled = enabled;
    gl.shadowMap.needsUpdate = true;
  }, [gl, enabled]);
  return null;
}

export function GameViewport({
  gameManager,
  appearance,
  graphicsQuality,
  isPlaying,
}: GameViewportProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [contextLost, setContextLost] = useState(false);

  const enableShadows = !isSoftwareGl && graphicsQuality !== 'medium';
  const enableBloom = !isSoftwareGl && graphicsQuality === 'high';

  const swipeStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.outputColorSpace = THREE.SRGBColorSpace;
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.08;
      gl.shadowMap.enabled = enableShadows;
      gl.shadowMap.type = THREE.PCFSoftShadowMap;

      const dom = gl.domElement;
      const onLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onRestored = () => {
        setContextLost(false);
      };
      dom.addEventListener('webglcontextlost', onLost, false);
      dom.addEventListener('webglcontextrestored', onRestored, false);
    },
    [enableShadows],
  );

  // Global keyboard controls during gameplay & pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      if (code === 'Escape') {
        if (gameManager.phase === 'playing') {
          e.preventDefault();
          gameManager.pauseGame();
        } else if (gameManager.phase === 'paused') {
          e.preventDefault();
          gameManager.resumeGame();
        }
        return;
      }

      if (gameManager.phase !== 'playing') return;

      if (code === 'ArrowLeft' || code === 'KeyA') {
        e.preventDefault();
        gameManager.handleInputAction('left');
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        e.preventDefault();
        gameManager.handleInputAction('right');
      } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        e.preventDefault();
        gameManager.handleInputAction('jump');
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault();
        gameManager.handleInputAction('slide');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameManager]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPlaying) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPlaying || !swipeStartRef.current.active) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    const threshold = 28;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    swipeStartRef.current.active = false;
    if (Math.abs(dx) > Math.abs(dy)) {
      gameManager.handleInputAction(dx < 0 ? 'left' : 'right');
    } else {
      gameManager.handleInputAction(dy < 0 ? 'jump' : 'slide');
    }
  };

  const onPointerUp = () => {
    swipeStartRef.current.active = false;
  };

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-950 text-slate-200">
        <p className="text-sm font-medium">WebGL graphics context interrupted. Restoring scene…</p>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full touch-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <Canvas
        className="block h-full w-full"
        shadows={enableShadows}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        }}
        camera={{
          position: [1.35, 1.55, 3.85],
          fov: 48,
          near: 0.2,
          far: 820,
        }}
        onCreated={handleCreated}
      >
        <ShadowSync enabled={enableShadows} />
        <GameLoopDriver gameManager={gameManager} />
        <CameraController cameraStateRef={gameManager.cameraStateRef} />
        <EnvironmentManager
          enableShadows={enableShadows}
          playerZRef={gameManager.playerZRef}
        />
        <VelocityRunner
          appearance={appearance}
          runnerStateRef={gameManager.runnerVisualRef}
          showBackpack
        />
        <ObstaclesRenderer obstaclesRef={gameManager.obstaclesRef} />
        <CollectiblesRenderer collectiblesRef={gameManager.collectiblesRef} />
        <ParticleManager controller={gameManager.particles} />
        {enableBloom && <PostProcessingRig />}
      </Canvas>
    </div>
  );
}
