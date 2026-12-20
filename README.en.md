<p align="center">
  <a href="https://12fireworks.github.io/Lumora/"><img src="docs/lumora.jpg" width="100%" alt="Lumora · 浮光图鉴. Open a pack of illustrated AI trading cards featuring Claude, ChatGPT and Gemini."></a>
</p>

<p align="center"><strong>If the AI you chat with came in a pack of trading cards, who would you hope to pull?</strong></p>
<p align="center">12 characters. 24 illustrated cards. One special in every pack of five.</p>

<p align="center">
  <a href="https://12fireworks.github.io/Lumora/"><strong>Open a pack</strong></a> ·
  <a href="https://github.com/12fireworks/Lumora/releases/latest/download/Lumora.html">Play offline</a> ·
  <a href="https://github.com/12fireworks/Lumora/releases/latest/download/Lumora-Gallery.html">Gallery</a> ·
  <a href="README.md">中文</a>
</p>

<p align="center">
  <a href="https://12fireworks.github.io/Lumora/"><img src="docs/open.webp" width="680" alt="Switching packs, tearing the foil, revealing a special Qwen card and rotating it in the viewer."></a>
</p>

## Pick any card first

The interface is in Chinese. Tap the center pack and drag across the seal. Flip any of the five cards. Each position has a **one-in-five chance** of holding the special. Tap a revealed card to inspect it, drag to rotate it, or tap again to turn it over.

Look for Doubao twice. On card 10, she holds a star lantern. On card 22, the star bursts into fireworks. Turn the special over and the lights keep circling the card.

![Sunset Prelude pack with Doubao’s regular and special illustrations and the phoenix card back](docs/doubao.jpg)

[Regular](docs/cast.jpg) · [Special](docs/special.jpg) · [Mobile](docs/mobile.jpg) · [Desktop](docs/packs.jpg)

## Each back tells you where the card came from

![Three layered backs featuring a jade moon, an amethyst in orbit and a golden phoenix](docs/backs.jpg)

| Pack | Featured characters |
| --- | --- |
| Moonlit Garden | ChatGPT, ERNIE, Yuanbao, GLM |
| Astral Tide | Gemini, DeepSeek, Kimi, Qwen |
| Sunset Prelude | Claude, Doubao, Grok, MiniMax |

Each pack contains five different characters, including at least three from its featured group. You can collect all 24 cards from any one pack. The album remembers the pack in which you first found each edition. Duplicates leave that back intact.

## Keep a copy

- Download [Lumora.html](https://github.com/12fireworks/Lumora/releases/latest/download/Lumora.html) and open it in a browser. The art and sound work offline. No account or API key is required.
- [Lumora-Gallery.html](https://github.com/12fireworks/Lumora/releases/latest/download/Lumora-Gallery.html) opens all 24 cards without reading or changing your collection.
- To work on the project, [download the source](https://github.com/12fireworks/Lumora/archive/refs/heads/main.zip), extract it and open `index.html`. No build step is required.

Your collection is local to the browser. The live site and downloaded file have separate albums. Clearing site data can erase progress. Older cards with no pack history use their character’s featured back.

## Inside the project

[collection.js](collection.js) defines the cast and draw rules. [foil.js](foil.js) handles the foil mesh and tearing. [card.js](card.js), [motion.js](motion.js) and [viewer.js](viewer.js) handle geometry, lighting, character effects and rotation.

The viewer uses WebGL 2 with a CSS 3D fallback. The packs fall back to Canvas 2D. Reduced motion keeps manual rotation and flipping available. Use the arrow keys to tilt, `Home` to face forward and `Esc` to close.

<details>
<summary><strong>Replace the artwork</strong></summary>

Run `python art/layers.py unpack` with Python 3 at the project root. Existing files are skipped.

- Each character in `art/images/` has a 2∶3 scene (`plate`) and two transparent portrait layers (`normal` and `special`).
- In `art/images/backs/`, each pack has a 2∶3 scene and a transparent square crest. The packs share [one frame](art/edge.svg).
- [The avatar strip](art/faces.webp) contains twelve 144 × 144 portraits in cast order.

Run `python art/layers.py pack` to update the embedded layers, then refresh the page.

</details>

<details>
<summary><strong>Run a local server or publish a copy</strong></summary>

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/) or serve the project root on any static host. For GitHub Pages, publish the root of `main`.

</details>

---

**Want a photo with an AI companion?** [Kacha](https://github.com/12fireworks/Kacha) puts you both in the same instant print. Your photo stays on your device. [Open the camera](https://12fireworks.github.io/Kacha/)

**焱为光12.fireworks** · [MIT](LICENSE) · [Report an issue](https://github.com/12fireworks/Lumora/issues)

The characters are unofficial interpretations of AI products. The illustrations are AI-generated. The project is independent of the brands depicted. Please retain the license notice when reusing the project.
