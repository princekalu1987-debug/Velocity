import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { GamePhase } from './types';

export interface CameraTargetState {
  phase: GamePhase;
  playerX: number;
  playerY: number;
  playerZ: number;
  speed: number;
  hasSpeedBoost: boolean;
  cameraShakeEnabled: boolean;
  shakeTimer: number;
  shakeIntensity: number;
}

interface CameraControllerProps {
  cameraStateRef: React.MutableRefObject<CameraTargetState>;
}

const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.35, -18);

export function CameraController({ cameraStateRef }: CameraControllerProps) {
  const { camera } = useThree();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      camera.position.set(1.35, 1.55, 3.85);
      _currentLook.set(-0.2, 1.1, -12);
      camera.lookAt(_currentLook);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 48;
        camera.updateProjectionMatrix();
      }
      initializedRef.current = true;
    }
  }, [camera]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const cs = cameraStateRef.current;

    let targetFov = 54;
    let posLambda = 9.0;
    let lookLambda = 11.0;

    if (cs.phase === 'menu') {
      // Hero front-3/4 angle showcasing runner and metropolitan city corridor behind her
      const t = state.clock.elapsedTime;
      _desiredPos.set(1.25 + Math.sin(t * 0.4) * 0.16, 1.52 + Math.cos(t * 0.35) * 0.05, cs.playerZ + 3.85);
      _desiredLook.set(-0.15, 1.08, cs.playerZ - 14);
      targetFov = 48;
      posLambda = 4.5;
      lookLambda = 5.0;
    } else if (cs.phase === 'gameover') {
      // Dramatic angled reaction shot
      _desiredPos.set(
        THREE.MathUtils.clamp(cs.playerX * 0.55 + 2.35, -4.9, 4.9),
        2.35 + cs.playerY * 0.3,
        cs.playerZ + 5.2,
      );
      _desiredLook.set(cs.playerX, cs.playerY + 1.0, cs.playerZ - 1.5);
      targetFov = 50;
      posLambda = 5.5;
      lookLambda = 6.5;
    } else {
      // Smooth third-person chase camera clamped within street avenue bounds
      const camX = THREE.MathUtils.clamp(cs.playerX * 0.48, -4.4, 4.4);
      const camY = 3.25 + cs.playerY * 0.42;
      const boostPullback = cs.hasSpeedBoost ? 0.65 : 0;
      const camZ = cs.playerZ + 6.45 + boostPullback;

      _desiredPos.set(camX, camY, camZ);
      _desiredLook.set(cs.playerX * 0.72, 1.35 + cs.playerY * 0.35, cs.playerZ - 16.5);

      const speedRatio = THREE.MathUtils.clamp((cs.speed - 17.5) / 26, 0, 1);
      targetFov = 54 + speedRatio * 9 + (cs.hasSpeedBoost ? 4 : 0);
      posLambda = 11.0;
      lookLambda = 14.0;
    }

    // Apply micro impact shake without clipping
    if (cs.cameraShakeEnabled && cs.shakeTimer > 0) {
      cs.shakeTimer = Math.max(0, cs.shakeTimer - delta);
      const mag = cs.shakeIntensity * (cs.shakeTimer / 0.32);
      _desiredPos.x += Math.sin(state.clock.elapsedTime * 55) * mag;
      _desiredPos.y += Math.cos(state.clock.elapsedTime * 68) * mag * 0.7;
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredPos.x, posLambda, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredPos.y, posLambda, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredPos.z, posLambda, delta);

    _currentLook.x = THREE.MathUtils.damp(_currentLook.x, _desiredLook.x, lookLambda, delta);
    _currentLook.y = THREE.MathUtils.damp(_currentLook.y, _desiredLook.y, lookLambda, delta);
    _currentLook.z = THREE.MathUtils.damp(_currentLook.z, _desiredLook.z, lookLambda, delta);

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, 6.0, delta);
      if (Math.abs(nextFov - camera.fov) > 0.02) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }

    camera.lookAt(_currentLook);
  });

  return null;
}
