# Camera Access Configuration Guide

## Overview
This project requires camera access to function. The application uses the MediaPipe gesture recognition library to detect hand gestures from your webcam.

## Browser Permissions

### Chrome/Chromium (Chrome, Edge, Brave, etc.)
1. Go to Settings → Privacy and Security → Site Settings
2. Find "Camera" in the list
3. Add this site to the "Allow" list
4. Reload the page

### Firefox
1. Go to Preferences → Privacy & Security
2. Scroll to "Permissions" section
3. Find "Camera" 
4. Click "Settings" and add this site to the "Allow" list
5. Reload the page

### Safari (macOS/iOS)
1. Go to Settings → Websites → Camera
2. Find this site and set it to "Allow"
3. Reload the page

### Safari (iOS)
1. Go to Settings → Safari → Camera
2. Ensure camera access is enabled
3. Grant permission when prompted

## HTTPS Requirement
- **Production**: Camera access requires HTTPS protocol for security reasons
- **Development (localhost)**: Camera access works over HTTP on localhost (127.0.0.1:3000)

## Fallback Features
If camera access is denied or unavailable:
- Use **Keyboard Fallback** (Press 1-5 keys to simulate gestures)
- Use **Quick Buttons** in the UI to manually trigger gestures
- All visual effects and interactions work without the camera

## Installation Checklist
✓ HTML metadata tags configured for camera permissions
✓ Vite server headers configured for development
✓ Web manifest (manifest.json) includes camera permission declaration
✓ Error handling with specific permission feedback
✓ Fallback UI controls available

## Troubleshooting

### "Camera Permission Denied"
- Check browser permissions settings
- Look for camera icon in address bar (might show blocked)
- Grant permission and reload

### "No camera device found"
- Ensure your device has a working webcam
- Check device manager (Windows) or System Report (macOS) for camera hardware
- Try reconnecting USB camera if using external

### "Camera is in use by another application"
- Close other apps using the camera (Zoom, Teams, Skype, etc.)
- Close other browser tabs with camera access
- Try in an incognito/private window

### "Camera access blocked by browser security policy"
- Ensure site is served over HTTPS in production
- For development, localhost (127.0.0.1) should work over HTTP
- Check browser extensions that might block camera access

## API Used
- `navigator.mediaDevices.getUserMedia()` with constraints:
  - Video: 640x480 resolution (ideal)
  - Audio: disabled
  - Face-facing camera preferred
