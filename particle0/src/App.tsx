/**
 * App — root component.
 * Sets up event listeners, theme, and overlay layout.
 */
import { Component, onMount, onCleanup } from "solid-js";
import Overlay from "./components/Overlay";
import { setupEventListeners } from "./lib/tauri-events";
import { invoke } from "@tauri-apps/api/core";
import { applyThemeFromSettings, setupSystemThemeListener, appSettings, setBackendStatus, setAppSettings } from "./signals/settings";
import type { AppSettings, BackendStatus } from "./lib/api-types";
import "./styles/globals.css";
import "./styles/overlay.css";

const App: Component = () => {
  let cleanupEvents: (() => void) | undefined;
  let cleanupTheme: (() => void) | undefined;

  onMount(async () => {
    // Apply initial theme
    applyThemeFromSettings(appSettings().theme);

    // Watch system theme changes when set to "system"
    cleanupTheme = setupSystemThemeListener(() => appSettings().theme);

    // Register all Rust → Frontend event listeners
    cleanupEvents = await setupEventListeners();

    // Sync initial backend status from Rust (covers the window-open race before events fire)
    try {
      const status = await invoke<BackendStatus>("get_backend_status");
      setBackendStatus(status);
    } catch {}

    // Load settings from Rust, hydrate the signal, and apply theme
    try {
      const settings = await invoke<AppSettings>("load_settings");
      setAppSettings(settings);
      applyThemeFromSettings(settings.theme);
    } catch {}
  });

  onCleanup(() => {
    cleanupEvents?.();
    cleanupTheme?.();
  });

  return (
    <div class="w-full h-full flex items-start justify-center p-0">
      <div class="w-full">
        <Overlay />
      </div>
    </div>
  );
};

export default App;
