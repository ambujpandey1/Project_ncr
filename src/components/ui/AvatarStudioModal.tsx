"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  X,
  Camera,
  Upload,
  Sparkles,
  CheckCircle2,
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

  const [tab, setTab] = useState<"selfie" | "style" | "outfits">("selfie");
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [outfitLabel, setOutfitLabel] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  const applySelfieFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      pushToast("Please choose a valid JPG/PNG photo.", "error");
      return;
    }
    const analysis = await analyzeAvatarPhoto(file);
    const preview = URL.createObjectURL(file);
    setSelfieUrl(preview);
    setStatusMsg(analysis.message);

    if (analysis.valid) {
      updateCustomAvatar({
        useCustomAvatar: true,
        consentGranted: true,
        skinColor: analysis.sampledSkinHex,
        hairColor: analysis.sampledHairHex,
        shirtColor: analysis.sampledShirtHex,
      });
      pushToast("Avatar created from your selfie! Ready to play.", "success");
    } else {
      pushToast(analysis.message, "warning");
    }
  };

  const startLiveCamera = async () => {
    setStatusMsg(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        pushToast("Camera not available — use Upload Photo instead.", "warning");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      pushToast("Camera permission denied — tap Upload Photo instead.", "warning");
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d")!;
    // Mirror front camera so it feels natural
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      stopCamera();
      if (!blob) return;
      const file = new File([blob], "selfie.jpg", { type: "image/jpeg" });
      void applySelfieFile(file);
    }, "image/jpeg", 0.92);
  };

  const handleGlbUpload = async (file: File | undefined) => {
    if (!file || !file.name.toLowerCase().endsWith(".glb")) {
      pushToast("Please choose a valid .glb 3D model file.", "error");
      return;
    }
    const objUrl = await storeLocalGlbBlob(file);
    if (!objUrl) return;
    updateCustomAvatar({
      useCustomAvatar: true,
      customGlbUrl: objUrl,
      customGlbName: file.name,
    });
    pushToast(`Imported rigged 3D avatar: ${file.name}`, "success");
  };

  return (
    <div
      data-ui-control
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="ncr-glass-gold flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wider text-amber-400 uppercase">
              MY REAL AVATAR — SELFIE STUDIO
            </h2>
            <p className="text-[11px] text-slate-400">
              Take 1 selfie or upload 1 photo — your PROJECT NCR avatar updates instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setOpen(false);
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-4 overflow-y-auto p-4 md:grid-cols-[0.95fr_1.2fr]">
          {/* Live 3D Avatar Preview */}
          <div className="flex flex-col items-center rounded-xl border border-white/10 bg-[#070d1b] p-3">
            <div className="relative h-72 w-full overflow-hidden rounded-lg sm:h-80">
              <Canvas camera={{ position: [0, 0.35, 3.3], fov: 40 }}>
                <ambientLight intensity={0.95} />
                <directionalLight position={[4, 6, 4]} intensity={1.8} />
                <directionalLight position={[-3, 2, -3]} intensity={0.6} color="#38bdf8" />
                <TurntableAvatar />
              </Canvas>
              {selfieUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={selfieUrl}
                  alt="Your selfie"
                  className="absolute top-2.5 left-2.5 h-14 w-14 rounded-full border-2 border-amber-400 object-cover shadow-lg"
                />
              )}
            </div>

            <div className="mt-2.5 flex w-full items-center justify-between text-xs">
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
          </div>

          {/* Right Controls */}
          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              {[
                { id: "selfie", label: "Selfie / Photo", icon: Camera },
                { id: "style", label: "Customize", icon: Shirt },
                { id: "outfits", label: `Outfits (${savedOutfits.length})`, icon: Save },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setTab(id as typeof tab);
                  }}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    tab === id ? "bg-amber-500 text-slate-950" : "bg-white/5 text-slate-300"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {tab === "selfie" && (
              <div className="space-y-3 text-xs">
                {cameraActive ? (
                  <div className="space-y-2">
                    <div className="relative overflow-hidden rounded-xl border-2 border-amber-400 bg-black">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-56 w-full -scale-x-100 object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={captureSelfie}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
                      >
                        <Camera className="h-4 w-4" />
                        Capture Selfie &amp; Build Avatar
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="rounded-xl bg-white/10 px-4 text-xs font-semibold text-slate-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={startLiveCamera}
                      className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-amber-400/60 bg-amber-500/15 p-6 text-center transition hover:bg-amber-500/25"
                    >
                      <Camera className="h-8 w-8 text-amber-300" />
                      <div className="font-display text-lg font-bold text-white uppercase">
                        Take Selfie
                      </div>
                      <span className="text-[11px] text-slate-300">Open phone or laptop camera</span>
                    </button>

                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sky-400/60 bg-sky-500/10 p-6 text-center transition hover:bg-sky-500/20">
                      <Upload className="h-8 w-8 text-sky-300" />
                      <div className="font-display text-lg font-bold text-white uppercase">
                        Upload Photo
                      </div>
                      <span className="text-[11px] text-slate-300">Pick 1 clear front selfie</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void applySelfieFile(f);
                        }}
                      />
                    </label>
                  </div>
                )}

                {statusMsg && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-[11px] text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{statusMsg}</span>
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-[11px] text-slate-300">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Privacy-first: Your selfie stays **on your device only** (zero cloud upload). It
                    automatically samples your approximate skin, hair &amp; shirt tones onto the 3D
                    character right away.
                  </span>
                </div>

                {/* Optional Direct .GLB Import for Mixamo / Blender Rigs */}
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-1 flex items-center gap-1.5 font-bold text-white">
                    <Box className="h-3.5 w-3.5 text-sky-400" />
                    Optional: Import Mixamo / Blender `.GLB` Rig
                  </div>
                  <input
                    type="file"
                    accept=".glb"
                    onChange={(e) => handleGlbUpload(e.target.files?.[0])}
                    className="mt-1 text-[11px] text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500/20 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-sky-300"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    updateCustomAvatar({ useCustomAvatar: true });
                    stopCamera();
                    setOpen(false);
                  }}
                  className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold tracking-wider text-slate-950 uppercase hover:bg-emerald-400"
                >
                  Save &amp; Play as This Avatar
                </button>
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
                    <div className="mb-1 text-slate-400">Shirt</div>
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
                    <div className="mb-1 text-slate-400">Pants</div>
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
                    placeholder="Outfit name (e.g. Sector 62 Casual)"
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
                    <p className="text-slate-400">No saved outfits yet.</p>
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
