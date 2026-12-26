"use client";

import {
  Play,
  Map,
  Target,
  ShoppingBag,
  Car,
  Settings,
  Save,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { GAME_NAME, SHOP_ITEMS, VEHICLE_CATALOG } from "@/game/constants";
import { MISSIONS } from "@/game/missions/missionDefinitions";
import { getMissionStatus } from "@/game/missions/missionEngine";
import { useGameStore } from "@/game/store";
import { saveGameToCloud } from "@/lib/firebase/service";
import { SettingsPanel } from "./SettingsPanel";

const PAINT_SWATCHES = ["#f8fafc", "#0284c7", "#dc2626", "#f59e0b", "#10b981", "#7c3aed", "#18181b"];

export function PauseMenu() {
  const pauseTab = useGameStore((s) => s.pauseTab);
  const setPauseTab = useGameStore((s) => s.setPauseTab);
  const setScreen = useGameStore((s) => s.setScreen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const money = useGameStore((s) => s.money);
  const completedMissionIds = useGameStore((s) => s.completedMissionIds);
  const activeMissionId = useGameStore((s) => s.activeMissionId);
  const startMission = useGameStore((s) => s.startMission);
  const abandonMission = useGameStore((s) => s.abandonMission);
  const ownedVehicles = useGameStore((s) => s.ownedVehicles);
  const buyVehicle = useGameStore((s) => s.buyVehicle);
  const setVehicleColor = useGameStore((s) => s.setVehicleColor);
  const inventory = useGameStore((s) => s.inventory);
  const properties = useGameStore((s) => s.properties);
  const buyShopItem = useGameStore((s) => s.buyShopItem);
  const consumeItem = useGameStore((s) => s.useConsumable);
  const persistLocalSave = useGameStore((s) => s.persistLocalSave);
  const buildSavePayload = useGameStore((s) => s.buildSavePayload);
  const user = useGameStore((s) => s.user);
  const pushToast = useGameStore((s) => s.pushToast);

  const handleSaveAndExit = async () => {
    await persistLocalSave();
    if (user?.isCloud) {
      await saveGameToCloud(user.uid, buildSavePayload()).catch(() => {});
    }
    pushToast("Progress saved locally" + (user?.isCloud ? " & synced to Firebase!" : "!"), "success");
    setScreen("menu");
  };

  return (
    <div
      data-ui-control
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="ncr-glass-gold flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl md:flex-row">
        {/* Sidebar Navigation */}
        <aside className="flex flex-row gap-1.5 overflow-x-auto border-b border-white/10 bg-black/35 p-3 md:w-52 md:flex-col md:border-r md:border-b-0 md:p-4">
          <div className="mb-2 hidden px-2 md:block">
            <div className="font-display text-2xl font-bold tracking-wider text-amber-400">
              {GAME_NAME}
            </div>
            <div className="text-[11px] font-semibold text-emerald-400">
              ₹{money.toLocaleString("en-IN")}
            </div>
          </div>

          {[
            { id: "resume", label: "Resume", icon: Play },
            { id: "missions", label: "Missions", icon: Target },
            { id: "inventory", label: "Shop & Bag", icon: ShoppingBag },
            { id: "vehicles", label: "Garage", icon: Car },
            { id: "settings", label: "Settings", icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (id === "resume") setScreen("playing");
                else setPauseTab(id as typeof pauseTab);
              }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                pauseTab === id
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setScreen("playing");
              setMapOpen(true);
            }}
            className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-sky-300 transition hover:bg-white/10"
          >
            <Map className="h-4 w-4" />
            Noida Map
          </button>

          <button
            type="button"
            onClick={handleSaveAndExit}
            className="mt-auto flex shrink-0 items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <Save className="h-4 w-4" />
            Save &amp; Exit
          </button>
        </aside>

        {/* Tab Body */}
        <main className="ncr-scroll flex-1 overflow-y-auto p-5">
          {pauseTab === "resume" && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-white uppercase">Paused</h2>
              <p className="text-sm text-slate-300">
                Choose a mission, customize your NCR garage, shop for supplies, adjust graphics, or
                resume exploring Noida.
              </p>
              <button
                type="button"
                onClick={() => setScreen("playing")}
                className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                Resume Playing
              </button>
            </div>
          )}

          {pauseTab === "missions" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white uppercase">
                  Missions ({completedMissionIds.length}/{MISSIONS.length})
                </h2>
                {activeMissionId && (
                  <button
                    type="button"
                    onClick={abandonMission}
                    className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300"
                  >
                    Abandon Active
                  </button>
                )}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {MISSIONS.map((m) => {
                  const status = getMissionStatus(m, completedMissionIds, activeMissionId);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3.5 ${
                        status === "active"
                          ? "border-amber-400 bg-amber-500/15"
                          : status === "completed"
                            ? "border-emerald-400/40 bg-emerald-500/10"
                            : "border-white/10 bg-white/5"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-display text-base font-bold text-white">{m.title}</div>
                        {status === "completed" && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                        {status === "locked" && (
                          <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{m.description}</p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-emerald-400">
                          ₹{m.rewardMoney.toLocaleString("en-IN")} • {m.rewardXp} XP
                        </span>
                        {status !== "locked" && (
                          <button
                            type="button"
                            onClick={() => {
                              startMission(m.id);
                              setScreen("playing");
                            }}
                            className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-400"
                          >
                            {status === "active" ? "Track" : status === "completed" ? "Replay" : "Start"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {pauseTab === "inventory" && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white uppercase">
                  Your Inventory
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {inventory.length === 0 && (
                    <span className="text-xs text-slate-400">No consumable items in bag.</span>
                  )}
                  {inventory.map((inv) => {
                    const spec = SHOP_ITEMS.find((s) => s.id === inv.itemId);
                    return (
                      <button
                        key={inv.itemId}
                        type="button"
                        onClick={() => consumeItem(inv.itemId)}
                        className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-left text-xs hover:bg-amber-500/20"
                      >
                        <div className="font-bold text-white">
                          {spec?.name ?? inv.itemId} ×{inv.quantity}
                        </div>
                        <div className="text-[10px] text-amber-300">Click to use</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-amber-400 uppercase">
                  Noida Market &amp; Properties
                </h3>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {SHOP_ITEMS.map((item) => {
                    const ownedProp = item.type === "property" && properties.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-white">{item.name}</div>
                          <div className="text-[11px] text-slate-400">{item.effect}</div>
                        </div>
                        <button
                          type="button"
                          disabled={ownedProp}
                          onClick={() => buyShopItem(item.id, item.price, item.type)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                            ownedProp
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                          }`}
                        >
                          {ownedProp ? "Owned" : `₹${item.price.toLocaleString("en-IN")}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {pauseTab === "vehicles" && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-white uppercase">
                NCR Garage &amp; Customization
              </h2>
              <div className="grid gap-3">
                {VEHICLE_CATALOG.map((spec) => {
                  const owned = ownedVehicles.find((v) => v.modelId === spec.id);
                  return (
                    <div
                      key={spec.id}
                      className="rounded-xl border border-white/10 bg-white/5 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display text-xl font-bold text-white">
                            {spec.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {spec.category.toUpperCase()} • Top {spec.topSpeedKmh} km/h •{" "}
                            {spec.description}
                          </div>
                        </div>
                        {owned ? (
                          <span className="rounded-lg bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                            Owned
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => buyVehicle(spec.id)}
                            className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                          >
                            Buy ₹{spec.price.toLocaleString("en-IN")}
                          </button>
                        )}
                      </div>
                      {owned && (
                        <div className="mt-3 flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">Paint:</span>
                          {PAINT_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setVehicleColor(owned.id, hex)}
                              style={{ backgroundColor: hex }}
                              className={`h-6 w-6 rounded-full border-2 ${
                                owned.color === hex ? "border-amber-400 scale-110" : "border-white/30"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {pauseTab === "settings" && <SettingsPanel />}
        </main>
      </div>
    </div>
  );
}
