# ASSETS — provenance

All art is AI-generated from ONE style target (the user-approved WAYANG
concept mockup): traditional Javanese wayang kulit — carved buffalo
leather puppets, dark brown-black silhouettes with gold perforated
carving (tatah sungging), warm cream kelir screen, carved teak frame.
Anti-slop rules applied: no neon glow, no glowing blobs, no emoji
sprites, no generic gradients; silhouettes must read at 300 px.

| Asset | Source | Processing |
|---|---|---|
| `bg-screen.png` | AI image tool, style-target reference | resized 1280×720 |
| `kayon.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=460 |
| `hero.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=300 |
| `ogre.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=320 |
| `dancer.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=290 |
| `eater.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=290 |
| `ninth.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=430 |
| `lamp.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=130 |
| `kendi.png` | AI image tool, style-target reference | magenta chroma-key, despill, trim, h=110 |

Pipeline: `process-assets.py` (chroma-key + despill + trim + resize +
contact sheet). Alpha QA on the contact sheet: all nine silhouettes
chunky and readable, no magenta fringe visible at game size, one
consistent carved-leather family. Raw generations are kept outside
`game/` in `assets-raw/` (not shipped).

Shadows on the screen are runtime tints of the same carved sprites
(`assets.js` pre-renders dark silhouettes), so every cast shadow is the
puppet's own silhouette — never a glow or a blur blob. HUD text is
typeset HTML/CSS, never baked into images. Audio is synthesized
(WebAudio pentatonic gamelan), no audio assets.
