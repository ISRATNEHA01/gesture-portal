# Deployment Guide - Camera Permissions

This guide covers how to properly configure camera permissions for different deployment platforms.

## Development (Local)

### Running with Vite
```bash
npm run dev
```
- Access at: `http://localhost:3000`
- Camera permissions work over HTTP on localhost
- Browser will prompt for camera access on first use

### Browser Settings
No additional configuration needed - browser handles permissions when site is localhost.

## Production Deployment

### HTTPS Requirement ⚠️
**Camera access REQUIRES HTTPS in production.** HTTP will be blocked by modern browsers for security reasons.

Ensure your deployment uses:
- Valid SSL/TLS certificate (use Let's Encrypt for free certificates)
- HTTPS protocol (https://)
- Valid domain name

### Platform-Specific Guides

## 1. Vercel

**Configuration File:** `vercel.json` (already provided)

**Deployment Steps:**
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

**What's configured:**
- ✅ Permissions-Policy headers for camera/microphone
- ✅ Cross-Origin headers for SharedArrayBuffer
- ✅ SPA routing
- ✅ Cache control
- ✅ HTTPS automatic

### 2. Netlify

**Configuration File:** `netlify.toml` (create if deploying to Netlify)

```toml
[build]
command = "npm run build"
publish = "dist"

[[headers]]
for = "/*"
[headers.values]
Permissions-Policy = "camera=*, microphone=*"
Cross-Origin-Embedder-Policy = "require-corp"
Cross-Origin-Opener-Policy = "same-origin"

[[redirects]]
from = "/*"
to = "/index.html"
status = 200
```

**Deployment:**
```bash
npm run build
# Connect via Netlify UI or CLI
```

### 3. AWS Amplify

**Configuration:** `amplify.yml`

```yaml
version: 1
frontend:
  phases:
    build:
      commands:
        - npm install
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

**Headers in AWS CloudFront:**
- Set Permissions-Policy: "camera=*, microphone=*"
- Set Cross-Origin-Embedder-Policy: "require-corp"
- Set Cross-Origin-Opener-Policy: "same-origin"

### 4. Apache Server

**Configuration File:** `public/.htaccess` (already provided)

**Setup:**
1. Ensure mod_rewrite and mod_headers are enabled:
   ```bash
   sudo a2enmod rewrite
   sudo a2enmod headers
   ```

2. Copy `.htaccess` to your web root

3. Ensure HTTPS is enabled (Let's Encrypt recommended)

### 5. Nginx

**Configuration File:** `nginx.conf` (already provided)

**Setup:**
1. Copy configuration to your nginx config file
2. Update server_name to your domain
3. Configure SSL certificates
4. Reload nginx:
   ```bash
   sudo nginx -s reload
   ```

### 6. Docker

**Dockerfile Example:**
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY --from=builder /app/public/.htaccess /usr/share/nginx/html/.htaccess
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]
```

**Build and run:**
```bash
docker build -t gesture-portal .
docker run -p 80:80 -p 443:443 gesture-portal
```

### 7. Firebase Hosting

**Configuration:** `firebase.json`

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "**",
        "headers": [
          {
            "key": "Permissions-Policy",
            "value": "camera=*, microphone=*"
          },
          {
            "key": "Cross-Origin-Embedder-Policy",
            "value": "require-corp"
          },
          {
            "key": "Cross-Origin-Opener-Policy",
            "value": "same-origin"
          }
        ]
      }
    ]
  }
}
```

**Deploy:**
```bash
npm run build
firebase deploy
```

## Security Headers Explained

### Permissions-Policy: "camera=*, microphone=*"
- Explicitly allows camera and microphone access
- `*` means all origins can access (if embedded)
- Prevents accidental blocking by default policies

### Cross-Origin-Embedder-Policy: "require-corp"
- Required for SharedArrayBuffer support (used by MediaPipe)
- Prevents timing attacks
- Must have Cross-Origin-Opener-Policy set

### Cross-Origin-Opener-Policy: "same-origin"
- Isolates window.opener to same-origin
- Works with COEP for SharedArrayBuffer

## Troubleshooting Deployment Issues

### Camera Not Working on Production
1. ✅ Verify HTTPS is enabled
2. ✅ Check Permissions-Policy headers are set:
   ```bash
   curl -i https://your-domain.com | grep Permissions-Policy
   ```
3. ✅ Test in browser DevTools - go to Security tab, check for permissions issues
4. ✅ Check for Content Security Policy conflicts

### SharedArrayBuffer Errors
- Ensure COEP and COOP headers are properly set
- Verify no CSP conflicts

### Build Issues
- Ensure Node.js version is compatible (18+)
- Clear node_modules: `rm -rf node_modules && npm install`
- Check for environment variable conflicts

## Testing Camera Permissions

### Local Test
```bash
npm run dev
# Visit http://localhost:3000
# Browser should prompt for camera access
```

### Production Test
```bash
npm run build
npm run preview
# Visit the preview URL (usually https://localhost:4173)
```

### Verify Headers
```bash
# Check if headers are present
curl -i https://your-deployed-domain.com | grep -i "permissions-policy\|cross-origin"
```

## Certificate Setup (HTTPS)

### Let's Encrypt (Free)
```bash
# Using Certbot on Ubuntu/Debian
sudo apt-get install certbot
sudo certbot certonly --standalone -d your-domain.com

# Auto-renewal
sudo systemctl enable certbot.timer
```

### Nginx with Let's Encrypt
```bash
sudo certbot --nginx -d your-domain.com
```

### Apache with Let's Encrypt
```bash
sudo certbot --apache -d your-domain.com
```

## Monitoring

Monitor camera access events:
- Check browser console for permission prompts
- Use DevTools → Application → Permissions
- Check server logs for Header compliance

## Support

If camera access issues persist:
1. Check [CAMERA_PERMISSIONS.md](./CAMERA_PERMISSIONS.md)
2. Review browser-specific permission settings
3. Ensure HTTPS is properly configured
4. Verify all required headers are set on your server
5. Check browser extensions blocking camera access
