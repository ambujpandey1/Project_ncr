"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { useGameStore } from "@/game/store";
import { runtime } from "@/game/runtime";
import { loadGameFromIndexedDb } from "@/game/storage";
import { subscribeToAuth } from "@/lib/firebase/service";
import { GameErrorBoundary } from "./ErrorBoundary";
import { LoadingScreen } from "./ui/LoadingScreen";
import { MainMenu } from "./ui/MainMenu";
import { Hud } from "./ui/Hud";
import { PauseMenu } from "./ui/PauseMenu";
import { FullMapModal } from "./ui/FullMapModal";
import { MobileControls } from "./ui/MobileControls";
import { AuthModal } from "./ui/AuthModal";
import { AvatarStudioModal } from "./ui/AvatarStudioModal";

const GameCanvas = dynamic(() => import("./game3d/GameCanvas"), { ssr: false });

export default function GameShell() {
  const screen = useGameStore((s) => s.screen);
  const loadingProgress = useGameStore((s) => s.loadingProgress);
  const loadingStatus = useGameStore((s) => s.loadingStatus);
  const setLoading = useGameStore((s) => s.setLoading);
  const setScreen = useGameStore((s) => s.setScreen);
  const setHasExistingSave = useGameStore((s) => s.setHasExistingSave);
  const hydrateSettingsFromLocal = useGameStore((s) => s.hydrateSettingsFromLocal);
  const setUser = useGameStore((s) => s.setUser);

  // Boot sequence: hydrate settings, check IndexedDB save, register PWA SW, subscribe to Firebase Auth
  useEffect(() => {
    hydrateSettingsFromLocal();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const unsubscribeAuth = subscribeToAuth((u) => {
      setUser(u);
      if (u?.isCloud) {
        runtime.cloudSyncStatus = "syncing";
        import("@/lib/firebase/service")
          .then(({ loadGameFromCloud }) => loadGameFromCloud(u.uid))
          .then((cloudSave) => {
            if (cloudSave?.position) {
              runtime.playerPos = { ...cloudSave.position };
              runtime.teleportTarget = { ...cloudSave.position };
              if (typeof cloudSave.rotationY === "number") {
                runtime.playerHeading = cloudSave.rotationY;
                runtime.cameraYaw = cloudSave.rotationY;
              }
              useGameStore.getState().setHasExistingSave(true);
            }
            runtime.cloudSyncStatus = "synced";
          })
          .catch(() => {
            runtime.cloudSyncStatus = "error";
          });
      } else {
        runtime.cloudSyncStatus = "local";
      }
    });

    let cancelled = false;
    const steps: [number, string][] = [
      [18, "Loading Noida Sector 18 coordinates..."],
      [45, "Generating procedural PBR textures..."],
      [72, "Initializing Rapier physics engine..."],
      [94, "Streaming Sector 18 urban chunks..."],
      [100, "Ready to explore PROJECT NCR."],
    ];

    (async () => {
      const existing = await loadGameFromIndexedDb();
      if (!cancelled) setHasExistingSave(Boolean(existing));

      for (const [pct, msg] of steps) {
        if (cancelled) return;
        setLoading(pct, msg);
        await new Promise((r) => setTimeout(r, 220));
      }
      if (!cancelled) setScreen("menu");
    })();

    return () => {
      cancelled = true;
      unsubscribeAuth();
    };
  }, [hydrateSettingsFromLocal, setHasExistingSave, setLoading, setScreen, setUser]);

  // Global keyboard state & shortcut handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      runtime.pressedKeys.add(e.code);

      const state = useGameStore.getState();
      const kb = state.settings.keyBindings;

      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        if (state.screen === "playing") e.preventDefault();
      }

      if (e.code === kb.pause) {
        if (state.mapOpen) {
          state.setMapOpen(false);
        } else if (state.authOpen) {
          state.setAuthOpen(false);
        } else if (state.screen === "playing") {
          state.setScreen("paused");
        } else if (state.screen === "paused") {
          state.setScreen("playing");
        }
      } else if (e.code === kb.map && state.screen === "playing") {
        state.setMapOpen(!state.mapOpen);
      } else if (e.code === kb.camera && state.screen === "playing") {
        state.cycleCameraMode();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      runtime.pressedKeys.delete(e.code);
    };

    const onBlur = () => {
      runtime.pressedKeys.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return (
    <GameErrorBoundary>
      <div className="relative h-screen w-screen overflow-hidden bg-[#06090f]">
        {/* Persistent live 3D world canvas */}
        <GameCanvas />

        {screen === "loading" && <LoadingScreen progress={loadingProgress} status={loadingStatus} />}
        {screen === "menu" && <MainMenu />}
        {screen === "playing" && (
          <>
            <Hud />
            <MobileControls />
          </>
        )}
        {screen === "paused" && <PauseMenu />}

        <FullMapModal />
        <AuthModal />
        <AvatarStudioModal />
      </div>
    </GameErrorBoundary>
  );
}
