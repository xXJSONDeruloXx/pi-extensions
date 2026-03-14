# pi-extensions

Personal pi extensions extracted from `~/.pi/agent/extensions`.

## Included extensions

- `extensions/copilot-usage-widget.ts` - shows GitHub Copilot premium request usage in the pi UI and adds refresh/toggle commands.
- `extensions/upstream-master-diff-footer.ts` - shows diff stats against `upstream/master` plus uncommitted changes in the footer.

## Install

Copy or symlink the files into your global pi extension directory:

```bash
mkdir -p ~/.pi/agent/extensions
ln -s "$(pwd)/extensions/copilot-usage-widget.ts" ~/.pi/agent/extensions/copilot-usage-widget.ts
ln -s "$(pwd)/extensions/upstream-master-diff-footer.ts" ~/.pi/agent/extensions/upstream-master-diff-footer.ts
```

Then run `/reload` inside pi.

## Notes

- These are global pi extensions.
- The Copilot widget requires the GitHub CLI (`gh`) to be authenticated.
- The diff footer is most useful in git repos that have an `upstream/master` ref.
