import { useEffect, useMemo, useState } from 'react';
import { GameViewport } from './components/GameViewport';
import { UIManager } from './components/ui/UIManager';
import { GameManager } from './game/GameManager';
import type { HudSnapshot, SaveData } from './game/types';

export default function App() {
  const gameManager = useMemo(() => new GameManager(), []);

  const [hud, setHud] = useState<HudSnapshot>(() => gameManager.getHudSnapshot());
  const [save, setSave] = useState<SaveData>(() => gameManager.saveManager.getData());

  useEffect(() => {
    const unsubHud = gameManager.subscribeHud(setHud);
    const unsubSave = gameManager.subscribeSave(setSave);
    return () => {
      unsubHud();
      unsubSave();
      gameManager.audio.dispose();
    };
  }, [gameManager]);

  const appearance = useMemo(
    () => gameManager.getCurrentAppearance(),
    // Recompute whenever character or outfit selection changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gameManager, save.selectedCharacterId, save.selectedOutfitId],
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      <GameViewport
        gameManager={gameManager}
        appearance={appearance}
        graphicsQuality={save.settings.graphicsQuality}
        isPlaying={hud.phase === 'playing'}
      />
      <UIManager gameManager={gameManager} hud={hud} save={save} />
    </main>
  );
}
