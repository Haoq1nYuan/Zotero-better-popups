# Better Reader Hover Popups

Better Reader Hover Popups is a small Zotero plugin that shows reader hover popups (e.g., references, sections) only while a chosen trigger key is held. This **prevents the popups from being accidentally triggered when selecting text** for translation or annotation.

## Compatibility

- Zotero 9.x, with a relaxed compatibility range for Zotero's installer
- Tested against the local Zotero app version 9.0.4

## Install

Open Zotero, choose Tools > Plugins, then drag `zotero-better-popups.xpi` into the Plugins window.

## Use

- Hover body content without the configured trigger key: automatic hover popups do not appear.
- Hold the configured trigger key while hovering body content: Zotero's original hover popups appear.
- Click-triggered popups, such as image zoom popups, keep Zotero's original behavior.

## Settings

Open Zotero Preferences and select Better Reader Hover Popups.

- Enable or disable trigger-key gating.
- Choose the trigger key: Shift, Option/Alt, Control, Command, or no trigger key.

## Development

The plugin is intentionally small and dependency-free. The implementation patches Zotero Reader view instances at runtime and restores the original methods when the plugin shuts down.

```bash
scripts/build_xpi.sh
```