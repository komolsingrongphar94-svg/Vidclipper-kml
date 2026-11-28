UNLIKELY VIDEO CLIPPING V2 — GEMINI AUTOMATIC MODE
=================================================

IMPORTANT
- Gemini API key is kept on the server, not in index.html.
- This version analyzes sampled video frames with Gemini, then uses FFmpeg in the browser to cut the original video.
- It does NOT upload the full video to Gemini.
- Best tested on a modern Chromium browser. Keep the tab open during processing.
- Current demo limit: video file up to 100 MB; 24 sampled frames; up to 5 clips.

SETUP ON NETLIFY
1. Create a Gemini API key in Google AI Studio:
   https://aistudio.google.com/app/apikey
2. Upload/deploy this whole folder to a Netlify site (not just index.html).
3. In Netlify, open:
   Site configuration (or Project configuration) > Environment variables
4. Add:
   Key: GEMINI_API_KEY
   Value: your Gemini API key
5. Save, then trigger a fresh deploy. The function will not see a new variable until redeployed.
6. Open the deployed Netlify URL. Select a video and tap FIND VIRAL CLIPS.

LOCAL TEST
- Acode's simple preview server does not run Netlify Functions. The AI button will fail there.
- To test locally, install Node.js and Netlify CLI, then run:
  netlify dev
- Add GEMINI_API_KEY to a local .env file (never commit it).

TROUBLESHOOTING
- "Gemini key is missing": add GEMINI_API_KEY in Netlify environment variables and redeploy.
- "API key not valid": check the key in Google AI Studio and replace the environment variable.
- "quota": check Gemini API quota/billing and try later.
- FFmpeg Worker errors: this page converts the CDN worker into a Blob URL before creating the Worker. If a browser blocks Blob Workers, try Chrome and allow site storage/worker permissions.
- For large videos, lower file size/resolution before uploading. Browser memory limits vary by device.

SECURITY
Never put your Gemini key in HTML, JavaScript sent to the browser, GitHub, or a public repository.
