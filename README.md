<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/edcd679b-ecc9-45a9-9043-c4a7908a9688

## Camera Access

This application uses your webcam to detect hand gestures. **Camera permissions are required for full functionality.**

### Granting Camera Permissions

The browser will prompt for camera access when you click "Enable Camera". You'll need to:
- **Chrome/Edge**: Grant camera permission when prompted, or enable in Settings → Privacy → Site Settings → Camera
- **Firefox**: Grant camera permission when prompted, or enable in Preferences → Privacy & Security → Permissions → Camera
- **Safari**: Enable in Settings → Websites → Camera

**Note:** If camera access is denied, you can still use the app with keyboard controls (1-5 keys) and manual buttons.

For detailed setup instructions, see [CAMERA_PERMISSIONS.md](./CAMERA_PERMISSIONS.md).

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

