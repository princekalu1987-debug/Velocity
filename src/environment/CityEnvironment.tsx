import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { Buildings } from './Buildings';
import { LightingAndAtmosphere } from './LightingAndAtmosphere';
import { createEnvironmentMaterialBank } from './materials';
import { ParkedVehicles } from './ParkedVehicles';
import { RailwaySystem } from './RailwaySystem';
import { RoadSystem } from './RoadSystem';
import { StreetDetails } from './StreetDetails';
import { Vegetation } from './Vegetation';

interface CityEnvironmentProps {
  enableShadows: boolean;
}

export function CityEnvironment({ enableShadows }: CityEnvironmentProps) {
  const { gl } = useThree();
  const maxAnisotropy = useMemo(() => Math.min(gl.capabilities.getMaxAnisotropy(), 16), [gl]);

  const materials = useMemo(() => createEnvironmentMaterialBank(maxAnisotropy), [maxAnisotropy]);

  useEffect(() => {
    return () => {
      materials.dispose();
    };
  }, [materials]);

  return (
    <group name="VelocityCityEnvironment">
      <LightingAndAtmosphere enableShadows={enableShadows} />
      <RoadSystem materials={materials} />
      <Buildings materials={materials} />
      <RailwaySystem materials={materials} />
      <StreetDetails materials={materials} maxAnisotropy={maxAnisotropy} />
      <Vegetation materials={materials} />
      <ParkedVehicles materials={materials} />
    </group>
  );
}
