import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CityEnvironment } from '../environment/CityEnvironment';
import { CAMERA_PRESETS, type CameraPresetId } from '../environment/constants';
import { VelocityRunner } from '../character/VelocityRunner';
import type { CharacterAnimId } from '../character/types';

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

interface CameraRigProps {
  presetId: CameraPresetId;
  orbitEnabled: boolean;
}

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.45, -58);

function CameraRig({ presetId, orbitEnabled }: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const transitioningRef = useRef(true);
  const initializedRef = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[presetId];
    if (!initializedRef.current) {
      camera.position.set(...preset.position);
      _currentLook.set(...preset.target);
      camera.lookAt(_currentLook);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = preset.fov;
        camera.updateProjectionMatrix();
      }
      initializedRef.current = true;
      transitioningRef.current = false;
      return;
    }
    transitioningRef.current = true;
  }, [presetId, camera]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const preset = CAMERA_PRESETS[presetId];

    if (!orbitEnabled || transitioningRef.current) {
      _desiredPos.set(...preset.position);
      _desiredTarget.set(...preset.target);

      const lambda = 5.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredPos.x, lambda, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredPos.y, lambda, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredPos.z, lambda, delta);

      _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _desiredTarget.x, lambda, delta);
      _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _desiredTarget.y, lambda, delta);
      _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _desiredTarget.z, lambda, delta);

      if (camera instanceof THREE.PerspectiveCamera) {
        const nextFov = THREE.MathUtils.damp(camera.fov, preset.fov, lambda, delta);
        if (Math.abs(nextFov - camera.fov) > 0.01) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
      }

      if (controlsRef.current) {
        controlsRef.current.target.copy(_currentLook);
        controlsRef.current.update();
      } else {
        camera.lookAt(_currentLook);
      }

      if (
        camera.position.distanceTo(_desiredPos) < 0.04 &&
        _currentLook.distanceTo(_desiredTarget) < 0.04
      ) {
        transitioningRef.current = false;
      }
    }
  });

  if (!orbitEnabled) {
    return null;
  }

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI * 0.495}
      minDistance={1.5}
      maxDistance={160}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
}

interface EnvironmentViewportProps {
  presetId: CameraPresetId;
  orbitEnabled: boolean;
  activeAnimation: CharacterAnimId;
  showSkeleton: boolean;
  showBackpack: boolean;
  onRegisterExporter: (fn: () => void) => void;
}

export function EnvironmentViewport({
  presetId,
  orbitEnabled,
  activeAnimation,
  showSkeleton,
  showBackpack,
  onRegisterExporter,
}: EnvironmentViewportProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [contextLost, setContextLost] = useState(false);

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.outputColorSpace = THREE.SRGBColorSpace;
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.08;
      gl.shadowMap.enabled = !isSoftwareGl;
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
    [isSoftwareGl],
  );

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-900 text-slate-200">
        <p className="text-sm font-medium">WebGL rendering context interrupted. Restoring viewport…</p>
      </div>
    );
  }

  const initialPreset = CAMERA_PRESETS.runner;

  return (
    <Canvas
      className="h-full w-full block"
      shadows={!isSoftwareGl}
      dpr={isSoftwareGl ? 1 : [1, 2]}
      gl={{
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      }}
      camera={{
        position: initialPreset.position,
        fov: initialPreset.fov,
        near: 0.2,
        far: 800,
      }}
      onCreated={handleCreated}
    >
      <CameraRig presetId={presetId} orbitEnabled={orbitEnabled} />
      <CityEnvironment enableShadows={!isSoftwareGl} />
      <VelocityRunner
        activeAnimation={activeAnimation}
        showSkeleton={showSkeleton}
        showBackpack={showBackpack}
        onRegisterExporter={onRegisterExporter}
      />
    </Canvas>
  );
}
