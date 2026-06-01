var ReferenceShift = {
  pluginID: "zotero-better-popups",
  prefPrefix: "extensions.zotero.betterReaderHoverPopups.",
  activeGraceMS: 1500,
  patchedViews: new WeakMap(),
  pollID: null,
  rootURI: null,

  async startup(data) {
    this.rootURI = data.rootURI;
    await Zotero.initializationPromise;
    await Zotero.uiReadyPromise;
    this.registerPreferencePane();
    this.scanReaders();
    this.pollID = setInterval(() => this.scanReaders(), 1000);
    Zotero.debug("[Better Reader Hover Popups] Started");
  },

  shutdown() {
    if (this.pollID) {
      clearInterval(this.pollID);
      this.pollID = null;
    }
    this.restoreViews();
    Zotero.debug("[Better Reader Hover Popups] Stopped");
  },

  registerPreferencePane() {
    Zotero.PreferencePanes?.register({
      pluginID: this.pluginID,
      src: this.rootURI + "preferences.xhtml",
      label: "Better Reader Hover Popups"
    });
  },

  scanReaders() {
    let readers = Zotero.Reader?._readers;
    if (!Array.isArray(readers)) {
      return;
    }
    for (let reader of readers) {
      this.patchView(reader?._primaryView);
      this.patchView(reader?._secondaryView);
    }
  },

  patchView(view) {
    if (!this.isPatchableView(view) || this.patchedViews.has(view)) {
      return;
    }

    let overlaySetter = this.getOverlaySetter(view);
    let state = {
      triggerPressed: false,
      triggerActiveUntil: 0,
      overlaySetter,
      originalOnSetOverlayPopup: overlaySetter.owner[overlaySetter.key],
      listeners: []
    };

    overlaySetter.owner[overlaySetter.key] = (popup) => {
      if (this.shouldBlockPopup(popup, state)) {
        view._selectedOverlay = null;
        state.originalOnSetOverlayPopup.call(view, null);
        return;
      }
      state.originalOnSetOverlayPopup.call(view, popup);
    };

    this.attachInputListeners(view, state);
    this.patchedViews.set(view, state);
    Zotero.debug("[Better Reader Hover Popups] Patched reader view");
  },

  isPatchableView(view) {
    return !!(view && view._iframeWindow && this.getOverlaySetter(view));
  },

  getOverlaySetter(view) {
    if (typeof view?._onSetOverlayPopup === "function") {
      return { owner: view, key: "_onSetOverlayPopup" };
    }
    if (typeof view?._options?.onSetOverlayPopup === "function") {
      return { owner: view._options, key: "onSetOverlayPopup" };
    }
    return null;
  },

  isHoverPopup(popup) {
    return !!popup && [
      "citation",
      "reference",
      "internal-link",
      "external-link",
      "footnote"
    ].includes(popup.type);
  },

  shouldBlockPopup(popup, state) {
    return this.isEnabled() && this.isHoverPopup(popup) && !this.canShowHoverPopup(state);
  },

  attachInputListeners(view, state) {
    let win = view._iframeWindow;
    let updateTrigger = (event) => {
      state.triggerPressed = this.isTriggerActive(event);
      if (state.triggerPressed) {
        state.triggerActiveUntil = Date.now() + this.activeGraceMS;
      } else if (event.type === "keyup") {
        state.triggerActiveUntil = 0;
      }
      if (this.isEnabled() && !this.canShowHoverPopup(state) && event.type === "keyup") {
        this.closeHoverPopup(view, state);
      }
    };
    let handleKeyDown = (event) => updateTrigger(event);
    let handleKeyUp = (event) => updateTrigger(event);
    let handlePointerMove = (event) => updateTrigger(event);
    let handleBlur = () => {
      closeInactive();
    };
    let closeInactive = () => {
      state.triggerPressed = false;
      state.triggerActiveUntil = 0;
      if (this.isEnabled()) {
        this.closeHoverPopup(view, state);
      }
    };

    this.addListener(state, win, "keydown", handleKeyDown, true);
    this.addListener(state, win, "keyup", handleKeyUp, true);
    this.addListener(state, win, "pointermove", handlePointerMove, true);
    this.addListener(state, win, "blur", handleBlur, true);
  },

  addListener(state, target, type, handler, capture) {
    target.addEventListener(type, handler, capture);
    state.listeners.push({ target, type, handler, capture });
  },

  closeHoverPopup(view, state) {
    if (this.isHoverPopup(view._overlayPopup)) {
      view._selectedOverlay = null;
      state.originalOnSetOverlayPopup.call(view, null);
    }
  },

  isTriggerActive(event) {
    let key = this.getTriggerKey();
    if (key === "none") {
      return true;
    }
    if (key === "shift") {
      return !!event.shiftKey;
    }
    if (key === "alt") {
      return !!event.altKey;
    }
    if (key === "ctrl") {
      return !!event.ctrlKey;
    }
    if (key === "meta") {
      return !!event.metaKey;
    }
    return !!event.shiftKey;
  },

  canShowHoverPopup(state) {
    if (this.getTriggerKey() === "none") {
      return true;
    }
    return state.triggerPressed || Date.now() <= state.triggerActiveUntil;
  },

  isEnabled() {
    return Services.prefs.getBoolPref(this.prefPrefix + "enabled", true);
  },

  getTriggerKey() {
    return Services.prefs.getCharPref(this.prefPrefix + "triggerKey", "shift");
  },

  restoreViews() {
    let readers = Zotero.Reader?._readers;
    if (!Array.isArray(readers)) {
      return;
    }
    for (let reader of readers) {
      this.restoreView(reader?._primaryView);
      this.restoreView(reader?._secondaryView);
    }
  },

  restoreView(view) {
    let state = view && this.patchedViews.get(view);
    if (!state) {
      return;
    }
    state.overlaySetter.owner[state.overlaySetter.key] = state.originalOnSetOverlayPopup;
    for (let listener of state.listeners) {
      listener.target.removeEventListener(
        listener.type,
        listener.handler,
        listener.capture
      );
    }
    this.patchedViews.delete(view);
  }
};

function install(data, reason) {}

async function startup(data, reason) {
  await ReferenceShift.startup(data);
}

async function shutdown(data, reason) {
  if (reason === APP_SHUTDOWN) {
    return;
  }
  ReferenceShift.shutdown();
}

function uninstall(data, reason) {}
