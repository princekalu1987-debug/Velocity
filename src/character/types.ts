import type * as THREE from 'three';

export const HUMANOID_BONE_NAMES = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  'HairBun',
  'BraidLeft',
  'BraidRight',
  'LeftShoulder',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightShoulder',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'LeftToeBase',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
  'RightToeBase',
] as const;

export type HumanoidBoneName = (typeof HUMANOID_BONE_NAMES)[number];

export type CharacterAnimId =
  | 'Idle'
  | 'Running'
  | 'Sprinting'
  | 'Jumping'
  | 'Falling'
  | 'Landing'
  | 'Sliding'
  | 'LeftLane'
  | 'RightLane'
  | 'HitReaction'
  | 'Victory';

export const CHARACTER_ANIMATIONS: ReadonlyArray<{
  id: CharacterAnimId;
  label: string;
  loop: boolean;
  duration: number;
}> = [
  { id: 'Idle', label: 'Idle', loop: true, duration: 2.2 },
  { id: 'Running', label: 'Running', loop: true, duration: 0.68 },
  { id: 'Sprinting', label: 'Sprinting', loop: true, duration: 0.48 },
  { id: 'Jumping', label: 'Jumping', loop: false, duration: 0.72 },
  { id: 'Falling', label: 'Falling', loop: true, duration: 0.8 },
  { id: 'Landing', label: 'Landing', loop: false, duration: 0.45 },
  { id: 'Sliding', label: 'Sliding', loop: true, duration: 0.72 },
  { id: 'LeftLane', label: 'Left Lane', loop: false, duration: 0.36 },
  { id: 'RightLane', label: 'Right Lane', loop: false, duration: 0.36 },
  { id: 'HitReaction', label: 'Hit Reaction', loop: false, duration: 0.85 },
  { id: 'Victory', label: 'Victory', loop: true, duration: 1.6 },
];

export interface CharacterAppearance {
  skinBase: string;
  skinShadow: string;
  hairColor: string;
  hairHighlight: string;
  eyeColor: string;
  hasCheekStripes: boolean;
  hasVisor: boolean;
  jacketPrimary: string;
  jacketSecondary: string;
  pantsBase: string;
  accentGlow: string;
  shoeAccent: string;
}

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  skinBase: '#a8643f',
  skinShadow: '#8c4e2f',
  hairColor: '#1c1210',
  hairHighlight: '#5b21b6',
  eyeColor: '#854d1e',
  hasCheekStripes: true,
  hasVisor: false,
  jacketPrimary: '#6d28d9',
  jacketSecondary: '#f8fafc',
  pantsBase: '#1b1d26',
  accentGlow: '#a855f7',
  shoeAccent: '#c084fc',
};

export type BoneMap = Record<HumanoidBoneName, THREE.Bone>;
