# pi-extensions

Personal pi extensions packaged for pi.

## Included extensions

- `extensions/copilot-usage-widget.ts` - shows GitHub Copilot premium request usage in the pi UI and adds refresh/toggle commands.
- `extensions/upstream-master-diff-footer.ts` - shows diff stats against the first available base ref from `upstream/master`, `upstream/main`, `origin/master`, or `origin/main`, plus uncommitted changes in the footer.

## Install

### From a local path

```bash
pi install /home/kurt/pi-extensions
```

### From git

```bash
pi install git:git@github.com:xXJSONDeruloXx/pi-extensions
```

Pi will load the package via the `pi` manifest in `package.json`.

## Development

You can also symlink the individual extension files into your global pi extension directory:

```bash
mkdir -p ~/.pi/agent/extensions
ln -s "$(pwd)/extensions/copilot-usage-widget.ts" ~/.pi/agent/extensions/copilot-usage-widget.ts
ln -s "$(pwd)/extensions/upstream-master-diff-footer.ts" ~/.pi/agent/extensions/upstream-master-diff-footer.ts
```

Then run `/reload` inside pi.

## Notes

- This repo is structured as a pi package.
- The Copilot widget requires the GitHub CLI (`gh`) to be authenticated.
- The diff footer now falls back through `upstream/master`, `upstream/main`, `origin/master`, and `origin/main` automatically.
