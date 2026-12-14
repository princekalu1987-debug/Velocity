import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createCharacterAnimationClips } from './animations';
import { buildVelocityRunnerRig } from './rigBuilder';
import { createCharacterTextures } from './textures';
import {
  CHARACTER_ANIMATIONS,
  DEFAULT_APPEARANCE,
  type CharacterAnimId,
  type CharacterAppearance,
} from './types';

export interface RunnerVisualState {
  x: number;
  y: number;
  z: number;
  bankRoll: number;
  rotationY: number;
  anim: CharacterAnimId;
  playbackSpeed: number;
  hasShield: boolean;
  hasHoverboard: boolean;
  invulnerable: boolean;
  paused: boolean;
}

interface VelocityRunnerProps {
  activeAnimation?: CharacterAnimId;
  playbackSpeed?: number;
  appearance?: CharacterAppearance;
  hasShield?: boolean;
  hasHoverboard?: boolean;
  showSkeleton?: boolean;
  showBackpack?: boolean;
  position?: [number, number, number];
  rotationY?: number;
  runnerStateRef?: React.MutableRefObject<RunnerVisualState>;
  onRegisterExporter?: (exporter: () => void) => void;
}

const LOOP_ONCE_ANIMS = new Set<CharacterAnimId>([
  'Jumping',
  'Landing',
  'LeftLane',
  'RightLane',
  'HitReaction',
]);

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(5, 8, 16, 0.62)');
    grad.addColorStop(0.55, 'rgba(5, 8, 16, 0.28)');
    grad.addColorStop(1, 'rgba(5, 8, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function VelocityRunner({
  activeAnimation = 'Idle',
  playbackSpeed = 1,
  appearance = DEFAULT_APPEARANCE,
  hasShield = false,
  hasHoverboard = false,
  showSkeleton = false,
  showBackpack = true,
  position = [0, 0, 0],
  rotationY = Math.PI,
  runnerStateRef,
  onRegisterExporter,
}: VelocityRunnerProps) {
  const { gl } = useThree();
  const maxAnisotropy = useMemo(() => Math.min(gl.capabilities.getMaxAnisotropy(), 16), [gl]);

  const appearanceKey = `${appearance.skinBase}|${appearance.hairHighlight}|${appearance.hasVisor}|${appearance.jacketPrimary}|${appearance.jacketSecondary}|${appearance.pantsBase}|${appearance.accentGlow}|${appearance.shoeAccent}`;

  const textures = useMemo(
    () => createCharacterTextures(maxAnisotropy, appearance),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [maxAnisotropy, appearanceKey],
  );
  const rig = useMemo(
    () => buildVelocityRunnerRig(textures, appearance),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [textures, appearanceKey],
  );
  const clips = useMemo(() => createCharacterAnimationClips(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  const mixer = useMemo(() => new THREE.AnimationMixer(rig.rootGroup), [rig]);
  const actionsRef = useRef<Partial<Record<CharacterAnimId, THREE.AnimationAction>>>({});
  const currentAnimRef = useRef<CharacterAnimId | null>(null);
  const blinkTimerRef = useRef(0);
  const effectClockRef = useRef(0);

  const outerGroupRef = useRef<THREE.Group>(null);
  const shadowMeshRef = useRef<THREE.Mesh>(null);
  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const skeletonHelper = useMemo(() => {
    const helper = new THREE.SkeletonHelper(rig.rootGroup);
    helper.visible = showSkeleton;
    return helper;
  }, [rig, showSkeleton]);

  useEffect(() => {
    skeletonHelper.visible = showSkeleton;
  }, [skeletonHelper, showSkeleton]);

  useEffect(() => {
    rig.backpackGroup.visible = showBackpack;
  }, [rig, showBackpack]);

  // Register all 11 independent AnimationActions
  useEffect(() => {
    const map: Partial<Record<CharacterAnimId, THREE.AnimationAction>> = {};
    CHARACTER_ANIMATIONS.forEach(({ id }) => {
      const action = mixer.clipAction(clips[id]);
      if (LOOP_ONCE_ANIMS.has(id)) {
        action.loop = THREE.LoopOnce;
        action.clampWhenFinished = true;
      } else {
        action.loop = THREE.LoopRepeat;
      }
      map[id] = action;
    });
    actionsRef.current = map;

    const initialId = runnerStateRef ? runnerStateRef.current.anim : activeAnimation;
    const initial = map[initialId];
    if (initial) {
      initial.reset().play();
      currentAnimRef.current = initialId;
    }

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(rig.rootGroup);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mixer, clips, rig]);

  const switchAnimation = (nextId: CharacterAnimId) => {
    const nextAction = actionsRef.current[nextId];
    const prevId = currentAnimRef.current;
    const prevAction = prevId ? actionsRef.current[prevId] : undefined;

    if (!nextAction || prevId === nextId) return;

    const fadeTime =
      nextId === 'HitReaction' || nextId === 'LeftLane' || nextId === 'RightLane' || nextId === 'Sliding'
        ? 0.1
        : 0.16;

    nextAction.enabled = true;
    nextAction.reset();
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fadeTime, true);
    }
    currentAnimRef.current = nextId;
  };

  // Sync prop-driven animation when not using imperative ref
  useEffect(() => {
    if (!runnerStateRef) {
      switchAnimation(activeAnimation);
    }
  }, [activeAnimation, runnerStateRef]);

  // Expose GLB export workflow via Three.js GLTFExporter
  useEffect(() => {
    if (!onRegisterExporter) return;
    const exportGlb = () => {
      const exporter = new GLTFExporter();
      const allClips = Object.values(clips);
      exporter.parse(
        rig.rootGroup,
        (result) => {
          if (result instanceof ArrayBuffer) {
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'velocity-runner.glb';
            a.click();
            URL.revokeObjectURL(url);
          }
        },
        (err) => {
          console.error('GLB export failed:', err);
        },
        { binary: true, animations: allClips },
      );
    };
    onRegisterExporter(exportGlb);
  }, [onRegisterExporter, rig, clips]);

  // Dispose each resource cleanly when its specific dependency is replaced or unmounted
  useEffect(() => () => rig.dispose(), [rig]);
  useEffect(() => () => textures.dispose(), [textures]);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);
  useEffect(() => () => skeletonHelper.dispose(), [skeletonHelper]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const state = runnerStateRef?.current;

    const targetAnim = state ? state.anim : activeAnimation;
    if (targetAnim !== currentAnimRef.current) {
      switchAnimation(targetAnim);
    }

    const isPaused = state?.paused ?? false;
    const speedScale = state ? state.playbackSpeed : playbackSpeed;
    if (!isPaused) {
      mixer.update(delta * speedScale);
      effectClockRef.current += delta;
    }

    // Update world position, rotation, and hoverboard/shield visuals
    const hoverActive = state ? state.hasHoverboard : hasHoverboard;
    const shieldActive = state ? state.hasShield : hasShield;

    const hoverLift = hoverActive ? 0.18 + Math.sin(effectClockRef.current * 5.2) * 0.035 : 0;

    if (outerGroupRef.current) {
      if (state) {
        outerGroupRef.current.position.set(state.x, state.y + hoverLift, state.z);
        outerGroupRef.current.rotation.set(0, state.rotationY, state.bankRoll);
        outerGroupRef.current.visible = state.invulnerable
          ? Math.floor(effectClockRef.current * 18) % 2 === 0
          : true;
      } else {
        outerGroupRef.current.position.set(position[0], position[1] + hoverLift, position[2]);
        outerGroupRef.current.rotation.set(0, rotationY, 0);
        outerGroupRef.current.visible = true;
      }
    }

    // Hoverboard deck attachment & gentle pitch
    rig.hoverboardGroup.visible = hoverActive;
    if (hoverActive) {
      rig.hoverboardGroup.position.y = -0.06;
      rig.hoverboardGroup.rotation.x = Math.sin(effectClockRef.current * 4) * 0.03;
    }

    // Shield energy dome rotation & shimmer
    rig.shieldDome.visible = shieldActive;
    if (shieldActive) {
      rig.shieldDome.rotation.y += delta * 1.4;
      const pulse = 1 + Math.sin(effectClockRef.current * 6) * 0.022;
      rig.shieldDome.scale.setScalar(pulse);
    }

    // Keep contact shadow anchored on the ground directly beneath the character
    const charY = state ? state.y + hoverLift : position[1] + hoverLift;
    if (shadowMeshRef.current && shadowMatRef.current) {
      shadowMeshRef.current.position.y = -charY + 0.015;
      const shadowScale = THREE.MathUtils.clamp(1.05 - charY * 0.22, 0.38, 1.05);
      shadowMeshRef.current.scale.set(shadowScale, shadowScale, 1);
      shadowMatRef.current.opacity = THREE.MathUtils.clamp(0.9 - charY * 0.26, 0.2, 0.9);
    }

    // Natural eye blink
    blinkTimerRef.current += delta;
    const cycle = blinkTimerRef.current % 3.8;
    let blinkScaleY = 0.02;
    if (cycle > 3.62) {
      const t = (cycle - 3.62) / 0.18;
      blinkScaleY = 0.02 + Math.sin(t * Math.PI) * 1.05;
    }
    rig.eyelids[0].scale.y = blinkScaleY;
    rig.eyelids[1].scale.y = blinkScaleY;
  });

  return (
    <group ref={outerGroupRef} position={position} rotation={[0, rotationY, 0]}>
      <primitive object={rig.rootGroup} />
      <primitive object={skeletonHelper} />

      {/* Grounding contact shadow anchored to asphalt plane */}
      <mesh ref={shadowMeshRef} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshBasicMaterial ref={shadowMatRef} map={shadowTex} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
