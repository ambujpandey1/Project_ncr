"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { GAME_NAME } from "@/game/constants";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class GameErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error in 3D engine.",
    };
  }

  componentDidCatch(error: Error) {
    console.error(`[${GAME_NAME}] Render error:`, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#06090f] p-6 text-slate-100">
          <div className="ncr-glass-gold max-w-md rounded-2xl p-8 text-center shadow-2xl">
            <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-amber-400" />
            <h2 className="font-display text-2xl font-bold tracking-wide text-amber-400">
              {GAME_NAME} — Graphics Recovery
            </h2>
            <p className="mt-3 text-sm text-slate-300">{this.state.message}</p>
            <p className="mt-2 text-xs text-slate-400">
              Try switching Graphics quality to Low or enabling hardware acceleration in your browser.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
