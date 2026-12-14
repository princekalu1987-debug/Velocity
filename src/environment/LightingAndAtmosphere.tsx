import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface LightingAndAtmosphereProps {
  enableShadows: boolean;
}

const FOG_COLOR = '#bdd0e4';

export function LightingAndAtmosphere({ enableShadows }: LightingAndAtmosphereProps) {
  const { gl, scene } = useThree();

  // Procedural studio/sky IBL reflection map via RoomEnvironment (zero external HDR 404s)
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const renderTarget = pmremGenerator.fromScene(roomEnv, 0.04);

    scene.environment = renderTarget.texture;
    scene.environmentIntensity = 0.72;
    scene.background = new THREE.Color(FOG_COLOR);
    scene.fog = new THREE.Fog(FOG_COLOR, 95, 440);

    roomEnv.dispose();
    pmremGenerator.dispose();

    return () => {
      renderTarget.dispose();
      scene.environment = null;
      scene.fog = null;
    };
  }, [gl, scene]);

  // Procedural gradient sky dome with subtle golden-hour sun glow
  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          topColor: { value: new THREE.Color('#2c588e') },
          midColor: { value: new THREE.Color('#6f9bc7') },
          horizonColor: { value: new THREE.Color(FOG_COLOR) },
          sunDirection: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
          sunColor: { value: new THREE.Color('#fff1d6') },
        },
        vertexShader: `
          varying vec3 vWorldPosition;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 midColor;
          uniform vec3 horizonColor;
          uniform vec3 sunDirection;
          uniform vec3 sunColor;
          varying vec3 vWorldPosition;

          void main() {
            vec3 dir = normalize(vWorldPosition);
            float h = clamp(dir.y, 0.0, 1.0);
            vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
            sky = mix(sky, topColor, smoothstep(0.2, 0.85, h));

            float sunDot = max(dot(dir, sunDirection), 0.0);
            sky += sunColor * pow(sunDot, 22.0) * 0.28;
            sky += sunColor * pow(sunDot, 280.0) * 0.85;

            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
    };
  }, [skyMaterial]);

  return (
    <group name="LightingAndAtmosphere">
      {/* Sky Dome */}
      <mesh position={[0, 0, -140]} material={skyMaterial}>
        <sphereGeometry args={[560, 32, 20]} />
      </mesh>

      {/* Cool Sky / Ground Hemisphere Fill */}
      <hemisphereLight args={['#94c0eb', '#3b414d', 0.88]} position={[0, 80, -80]} />

      {/* Primary Warm Metropolitan Sunlight (Key Light) */}
      <directionalLight
        color="#fff0d4"
        intensity={2.6}
        position={[58, 92, 46]}
        target-position={[0, 0, -100]}
        castShadow={enableShadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={340}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={130}
        shadow-camera-bottom={-150}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Cool Architectural Rim / Shadow Fill Light */}
      <directionalLight
        color="#8ec5fc"
        intensity={0.62}
        position={[-65, 42, -90]}
      />
    </group>
  );
}
