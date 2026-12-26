"use client";

import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  X,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Shirt,
  Save,
  Trash2,
  Box,
} from "lucide-react";
import { useGameStore } from "@/game/store";
import {
  analyzeAvatarPhoto,
  storeLocalGlbBlob,
  type HairStyleId,
} from "@/lib/avatar/storageAdapter";
import { RealisticHuman } from "@/components/game3d/RealisticHuman";

const PHOTO_SLOTS = [
  { id: "front_face", label: "Front Face" },
  { id: "left_face", label: "Left Face" },
  { id: "right_face", label: "Right Face" },
  { id: "front_body", label: "Front Full-Body" },
  { id: "side_body", label: "Side Full-Body" },
] as const;

const HAIR_STYLES: { id: HairStyleId; label: string }[] = [
  { id: "short", label: "Short" },
  { id: "spiky", label: "Spiky" },
  { id: "long", label: "Long" },
  { id: "bun", label: "Bun" },
  { id: "buzz", label: "Buzz" },
];

const SHIRT_COLORS = ["#f59e0b", "#0ea5e9", "#dc2626", "#10b981", "#8b5cf6", "#f8fafc", "#18181b"];
const PANTS_COLORS = ["#1e293b", "#1e3a8a", "#3f3f46", "#44403c", "#0f172a"];
const SHOE_COLORS = ["#f8fafc", "#18181b", "#ef4444", "#f59e0b", "#0284c7"];

function TurntableAvatar() {
  const customAvatar = useGameStore((s) => s.customAvatar);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, dt) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += Math.min(dt, 0.05) * 0.65;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.95, 0]}>
      <RealisticHuman
        skinColor={customAvatar.skinColor}
        shirtColor={customAvatar.shirtColor}
        pantsColor={customAvatar.pantsColor}
        hairColor={customAvatar.hairColor}
        hairStyle={customAvatar.hairStyle}
        shoeColor={customAvatar.shoeColor}
        hasCap={customAvatar.hasCap}
        hasBackpack={customAvatar.hasBackpack}
        hasWatch={customAvatar.hasWatch}
        isSunglasses={customAvatar.hasSunglasses}
        idleWave
      />
    </group>
  );
}

export function AvatarStudioModal() {
  const open = useGameStore((s) => s.avatarStudioOpen);
  const setOpen = useGameStore((s) => s.setAvatarStudioOpen);
  const customAvatar = useGameStore((s) => s.customAvatar);
  const updateCustomAvatar = useGameStore((s) => s.updateCustomAvatar);
  const savedOutfits = useGameStore((s) => s.savedOutfits);
  const addSavedOutfit = useGameStore((s) => s.addSavedOutfit);
  const applySavedOutfit = useGameStore((s) => s.applySavedOutfit);
  const deleteSavedOutfit = useGameStore((s) => s.deleteSavedOutfit);
  const pushToast = useGameStore((s) => s.pushToast);

  const [tab, setTab] = useState<"photos" | "style" | "outfits">("photos");
  const [previews, setPreviews] = useState<Record<string, { url: string; note: string; valid: boolean }>>({});
  const [outfitLabel, setOutfitLabel] = useState("");
  const [genStatus, setGenStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handlePhotoUpload = async (slotId: string, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Please select a valid JPG/PNG image.", "error");
      return;
    }
    const analysis = await analyzeAvatarPhoto(file);
    const previewUrl = URL.createObjectURL(file);
    setPreviews((p) => ({
      ...p,
      [slotId]: { url: previewUrl, note: analysis.message, valid: analysis.valid },
    }));
    if (analysis.valid && slotId === "front_face") {
      updateCustomAvatar({
        useCustomAvatar: true,
        skinColor: analysis.sampledSkinHex,
        hairColor: analysis.sampledHairHex,
      });
      pushToast("Front face analyzed locally! Sampled tones applied to preview.", "success");
    } else if (!analysis.valid) {
      pushToast(analysis.message, "warning");
    }
  };

  const handleGlbUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) {
      pushToast("Please choose a valid .glb 3D model file.", "error");
      return;
    }
    const objUrl = await storeLocalGlbBlob(file);
    if (!objUrl) {
      pushToast("Could not cache GLB in IndexedDB.", "error");
      return;
    }
    updateCustomAvatar({
      useCustomAvatar: true,
      customGlbUrl: objUrl,
      customGlbName: file.name,
    });
    pushToast(`Imported custom 3D avatar: ${file.name}`, "success");
  };

  const handleSubmitToAiService = async () => {
    if (!customAvatar.consentGranted) {
      pushToast("Please accept the photo privacy consent checkbox first.", "warning");
      return;
    }
    const slots = Object.keys(previews);
    if (slots.length === 0) {
      pushToast("Upload at least a Front Face photo first.", "warning");
      return;
    }
    setBusy(true);
    setGenStatus(null);
    try {
      const res = await fetch("/api/avatar/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consentGranted: true,
          photoSlots: slots,
          provider: "hunyuan3d",
        }),
      });
      const json = (await res.json()) as { message?: string; status?: string };
      setGenStatus(
        json.message ||
          "No external GPU generation worker configured yet. Local preview & GLB import are active."
      );
    } catch {
      setGenStatus("Could not reach /api/avatar/generate.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-ui-control
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="ncr-glass-gold flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wider text-amber-400 uppercase">
              MY REAL AVATAR — CREATE YOURSELF
            </h2>
            <p className="text-[11px] text-slate-400">
              PROJECT NCR Character Studio • Upload photos, customize outfits, or import a rigged .GLB
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 md:grid-cols-[0.9fr_1.3fr]">
          {/* Live 3D Avatar Preview */}
          <div className="flex flex-col items-center rounded-xl border border-white/10 bg-[#070d1b] p-3">
            <div className="h-72 w-full overflow-hidden rounded-lg sm:h-80">
              <Canvas camera={{ position: [0, 0.35, 3.3], fov: 40 }}>
                <ambientLight intensity={0.9} />
                <directionalLight position={[4, 6, 4]} intensity={1.8} />
                <directionalLight position={[-3, 2, -3]} intensity={0.6} color="#38bdf8" />
                <TurntableAvatar />
              </Canvas>
            </div>
            <div className="mt-2 flex w-full items-center justify-between text-xs">
              <span className="font-semibold text-white">{customAvatar.name}</span>
              <label className="flex cursor-pointer items-center gap-1.5 text-emerald-300">
                <input
                  type="checkbox"
                  checked={customAvatar.useCustomAvatar}
                  onChange={(e) => updateCustomAvatar({ useCustomAvatar: e.target.checked })}
                  className="accent-emerald-400"
                />
                Use in Game
              </label>
            </div>
            {customAvatar.customGlbName && (
              <div className="mt-1.5 flex w-full items-center justify-between rounded bg-sky-500/15 px-2 py-1 text-[10px] text-sky-300">
                <span>GLB: {customAvatar.customGlbName}</span>
                <button
                  type="button"
                  onClick={() => updateCustomAvatar({ customGlbUrl: null, customGlbName: null })}
                  className="hover:text-rose-300"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              {[
                { id: "photos", label: "Photo & GLB", icon: Upload },
                { id: "style", label: "Customize", icon: Shirt },
                { id: "outfits", label: `Outfits (${savedOutfits.length})`, icon: Save },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id as typeof tab)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    tab === id ? "bg-amber-500 text-slate-950" : "bg-white/5 text-slate-300"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {tab === "photos" && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PHOTO_SLOTS.map((slot) => {
                    const entry = previews[slot.id];
                    return (
                      <label
                        key={slot.id}
                        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/25 bg-white/5 p-2 text-center transition hover:border-amber-400/60"
                      >
                        {entry ? (
                          <div className="flex items-center gap-1 text-[10px] font-semibold">
                            {entry.valid ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                            )}
                            <span className="truncate">{slot.label}</span>
                          </div>
                        ) : (
                          <Upload className="mb-1 h-4 w-4 text-slate-400" />
                        )}
                        <span className="text-[11px] font-semibold text-slate-200">{slot.label}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handlePhotoUpload(slot.id, e.target.files?.[0])}
                        />
                      </label>
                    );
                  })}
                </div>

                <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] text-slate-200">
                  <input
                    type="checkbox"
                    checked={customAvatar.consentGranted}
                    onChange={(e) => updateCustomAvatar({ consentGranted: e.target.checked })}
                    className="mt-0.5 accent-amber-400"
                  />
                  <span>
                    I explicitly consent to local color-tone sampling and optional submission of
                    my own photos to an external avatar generation service. Photos are never shared
                    publicly by default.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSubmitToAiService}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {busy ? "Checking AI Pipeline..." : "Generate 3D Avatar (External GPU Service)"}
                </button>

                {genStatus && (
                  <div className="rounded-lg border border-sky-400/30 bg-sky-500/10 p-2.5 text-[11px] text-sky-200">
                    {genStatus}
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-1.5 flex items-center gap-1.5 font-bold text-white">
                    <Box className="h-3.5 w-3.5 text-sky-400" />
                    Import Rigged .GLB Avatar Directly (Blender / Mixamo)
                  </div>
                  <p className="mb-2 text-[10px] text-slate-400">
                    Stored privately in your browser IndexedDB (zero paid Firebase Storage required).
                  </p>
                  <input
                    type="file"
                    accept=".glb"
                    onChange={(e) => handleGlbUpload(e.target.files?.[0])}
                    className="text-[11px] text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-300"
                  />
                </div>
              </div>
            )}

            {tab === "style" && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block text-slate-400">Avatar Name</label>
                  <input
                    type="text"
                    value={customAvatar.name}
                    onChange={(e) => updateCustomAvatar({ name: e.target.value, useCustomAvatar: true })}
                    className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 text-white"
                  />
                </div>

                <div>
                  <div className="mb-1 text-slate-400">Hairstyle</div>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_STYLES.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => updateCustomAvatar({ hairStyle: h.id, useCustomAvatar: true })}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          customAvatar.hairStyle === h.id
                            ? "bg-amber-500 text-slate-950"
                            : "bg-white/10 text-slate-200"
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <div className="mb-1 text-slate-400">Shirt / Jacket</div>
                    <div className="flex flex-wrap gap-1">
                      {SHIRT_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateCustomAvatar({ shirtColor: hex, useCustomAvatar: true })}
                          style={{ backgroundColor: hex }}
                          className={`h-5 w-5 rounded-full border ${
                            customAvatar.shirtColor === hex ? "border-amber-400 scale-110" : "border-white/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-slate-400">Jeans / Pants</div>
                    <div className="flex flex-wrap gap-1">
                      {PANTS_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateCustomAvatar({ pantsColor: hex, useCustomAvatar: true })}
                          style={{ backgroundColor: hex }}
                          className={`h-5 w-5 rounded-full border ${
                            customAvatar.pantsColor === hex ? "border-amber-400 scale-110" : "border-white/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-slate-400">Shoes</div>
                    <div className="flex flex-wrap gap-1">
                      {SHOE_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateCustomAvatar({ shoeColor: hex, useCustomAvatar: true })}
                          style={{ backgroundColor: hex }}
                          className={`h-5 w-5 rounded-full border ${
                            customAvatar.shoeColor === hex ? "border-amber-400 scale-110" : "border-white/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-slate-200">
                  {[
                    { key: "hasCap" as const, label: "Cap" },
                    { key: "hasSunglasses" as const, label: "Glasses" },
                    { key: "hasBackpack" as const, label: "Backpack" },
                    { key: "hasWatch" as const, label: "Gold Watch" },
                  ].map((acc) => (
                    <label key={acc.key} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={customAvatar[acc.key]}
                        onChange={(e) =>
                          updateCustomAvatar({ [acc.key]: e.target.checked, useCustomAvatar: true })
                        }
                        className="accent-amber-400"
                      />
                      {acc.label}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {tab === "outfits" && (
              <div className="space-y-3 text-xs">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Outfit name (e.g. Sector 18 Night)"
                    value={outfitLabel}
                    onChange={(e) => setOutfitLabel(e.target.value)}
                    className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addSavedOutfit({
                        id: `${Date.now()}`,
                        label: outfitLabel.trim() || `Outfit ${savedOutfits.length + 1}`,
                        shirtColor: customAvatar.shirtColor,
                        pantsColor: customAvatar.pantsColor,
                        shoeColor: customAvatar.shoeColor,
                        hairStyle: customAvatar.hairStyle,
                        hasCap: customAvatar.hasCap,
                        hasSunglasses: customAvatar.hasSunglasses,
                        hasBackpack: customAvatar.hasBackpack,
                        hasWatch: customAvatar.hasWatch,
                      });
                      setOutfitLabel("");
                      pushToast("Outfit saved!", "success");
                    }}
                    className="rounded-lg bg-amber-500 px-4 font-bold text-slate-950"
                  >
                    Save
                  </button>
                </div>

                <div className="ncr-scroll max-h-48 space-y-1.5 overflow-y-auto">
                  {savedOutfits.length === 0 && (
                    <p className="text-slate-400">No saved outfits yet. Customize &amp; save one above.</p>
                  )}
                  {savedOutfits.map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded-full border border-white/30" style={{ backgroundColor: o.shirtColor }} />
                        <span className="font-semibold text-white">{o.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => applySavedOutfit(o.id)}
                          className="rounded bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-300"
                        >
                          Equip
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedOutfit(o.id)}
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
