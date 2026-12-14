import { useState } from 'react';
import type { GameManager } from '../../game/GameManager';
import type { HudSnapshot, SaveData } from '../../game/types';
import { CustomizeModal } from './CustomizeModal';
import { GameOverModal } from './GameOverModal';
import { GameplayHud } from './GameplayHud';
import { MainMenu, type MenuModalId } from './MainMenu';
import { MissionsModal } from './MissionsModal';
import { PauseMenu } from './PauseMenu';
import { SettingsModal } from './SettingsModal';
import { ShopModal } from './ShopModal';

interface UIManagerProps {
  gameManager: GameManager;
  hud: HudSnapshot;
  save: SaveData;
}

export function UIManager({ gameManager, hud, save }: UIManagerProps) {
  const [menuModal, setMenuModal] = useState<MenuModalId>(null);
  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);

  const handlePlay = () => {
    setMenuModal(null);
    setPauseSettingsOpen(false);
    gameManager.startRun();
  };

  return (
    <>
      {hud.phase === 'menu' && !menuModal && (
        <MainMenu
          save={save}
          onPlay={handlePlay}
          onOpenModal={(m) => {
            gameManager.audio.unlock();
            gameManager.audio.play('uiClick');
            setMenuModal(m);
          }}
        />
      )}

      {hud.phase === 'menu' && (menuModal === 'characters' || menuModal === 'outfits') && (
        <CustomizeModal
          mode={menuModal}
          save={save}
          onSelectOrUnlockCharacter={(id) => gameManager.selectOrUnlockCharacter(id)}
          onSelectOrUnlockOutfit={(id) => gameManager.selectOrUnlockOutfit(id)}
          onSwitchMode={(m) => setMenuModal(m)}
          onClose={() => {
            gameManager.audio.play('uiClick');
            setMenuModal(null);
          }}
        />
      )}

      {hud.phase === 'menu' && menuModal === 'missions' && (
        <MissionsModal
          save={save}
          onClaimMission={(id) => gameManager.claimMission(id)}
          onClose={() => {
            gameManager.audio.play('uiClick');
            setMenuModal(null);
          }}
        />
      )}

      {hud.phase === 'menu' && menuModal === 'shop' && (
        <ShopModal
          save={save}
          onBuyUpgrade={(id) => gameManager.buyUpgrade(id)}
          onClose={() => {
            gameManager.audio.play('uiClick');
            setMenuModal(null);
          }}
        />
      )}

      {hud.phase === 'menu' && menuModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onUpdateSettings={(p) => gameManager.updateSettings(p)}
          onResetProgress={() => gameManager.resetProgress()}
          onClose={() => {
            gameManager.audio.play('uiClick');
            setMenuModal(null);
          }}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameplayHud
          hud={hud}
          muted={save.settings.muted}
          onPause={() => gameManager.pauseGame()}
          onToggleMute={() => gameManager.updateSettings({ muted: !save.settings.muted })}
        />
      )}

      {hud.phase === 'paused' && !pauseSettingsOpen && (
        <PauseMenu
          onResume={() => gameManager.resumeGame()}
          onRestart={() => {
            setPauseSettingsOpen(false);
            gameManager.startRun();
          }}
          onOpenSettings={() => {
            gameManager.audio.play('uiClick');
            setPauseSettingsOpen(true);
          }}
          onMainMenu={() => {
            setPauseSettingsOpen(false);
            gameManager.returnToMenu();
          }}
        />
      )}

      {hud.phase === 'paused' && pauseSettingsOpen && (
        <SettingsModal
          settings={save.settings}
          onUpdateSettings={(p) => gameManager.updateSettings(p)}
          onResetProgress={() => gameManager.resetProgress()}
          onClose={() => {
            gameManager.audio.play('uiClick');
            setPauseSettingsOpen(false);
          }}
        />
      )}

      {hud.phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          save={save}
          onRetry={() => gameManager.startRun()}
          onMainMenu={() => gameManager.returnToMenu()}
        />
      )}
    </>
  );
}
