# 30fps WebP Frame Sequence (`frames/`)

This folder holds the sequentially numbered 30fps `.webp` frames for the **AI Smart Energy Guardian** continuous scroll-driven canvas background (`js/scroll-animation.js`).

## Expected Naming Convention

Files are 1-indexed with 4-digit zero padding:

```text
frames/
  frame_0001.webp
  frame_0002.webp
  ...
  frame_0241.webp   (currently populated with 241 upscaled 4K frames)
```

## Exporting 4K 30fps `.webp` Frames with FFmpeg

From a 30fps MP4/MOV video master:

```bash
ffmpeg -y -i product_animation.mp4 \
  -vf "fps=30,scale=3840:2160:flags=lanczos,unsharp=3:3:0.30:3:3:0.0" \
  -c:v libwebp -quality 90 -start_number 1 \
  "frames/frame_%04d.webp"
```

From a 4K JPEG/PNG render sequence (e.g., `product_4k-0001.jpg` ...):

```bash
ffmpeg -y -start_number 1 -i "product_4k-%04d.jpg" \
  -vf "scale=3840:2160:flags=lanczos,unsharp=3:3:0.30:3:3:0.0" \
  -c:v libwebp -quality 90 -start_number 1 \
  "frames/frame_%04d.webp"
```

## Updating `ANIMATION_CONFIG.totalFrames`

Open `js/scroll-animation.js` and update `totalFrames` at the top of the file to match your exact exported frame count:

```js
const ANIMATION_CONFIG = {
  totalFrames: 241, // Matches Product_Clean_4K-jpg-frames (241 upscaled 4K WebP frames)
  framePath: (i) => `frames/frame_${String(i).padStart(4, '0')}.webp`,
  frameLerp: 0.22,
  positionLerp: 0.18,
  rightAnchorX: 0.75,
  leftAnchorX: 0.25,
};
```
