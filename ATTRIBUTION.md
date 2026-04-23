# Third-Party Attributions

This project uses resources from the following open-source projects.

---

## ppt-master

- **Source**: https://github.com/zjtw7802/ppt-master
- **Author**: Hugo He
- **License**: MIT License
- **Resources Used**:
  - SVG Icon Libraries — chunk (640+ icons), tabler-filled (1000+ icons), tabler-outline (5000+ icons)
  - Layout Templates — 21 layout configurations (consulting, corporate, creative styles)
  - Chart Templates — 52+ SVG visualization templates with `charts_index.json` index
  - Example Projects — 15 example project metadata
  - Skill Definitions — 3 consulting-grade skills

### Sync Tool

A sync script is available to keep resources up-to-date with the ppt-master upstream:

```bash
# Check for differences without syncing
npm run sync:ppt-master:check

# Preview operations without executing
npm run sync:ppt-master:dry-run

# Execute sync
npm run sync:ppt-master
```

See `scripts/sync-ppt-master.mjs` and `scripts/ppt-master-sync.config.mjs` for details.
Sync history is tracked in `ppt-master-sync.json`.

### MIT License

Copyright (c) 2025-2026 Hugo He

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
