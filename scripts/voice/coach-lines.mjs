// Prints every line the app says out loud (frontend/src/lib/police/voice-lines.js) as JSON, for
// render-coach.py and the recording list. Run: node scripts/voice/coach-lines.mjs
import { VOICE_LINES } from '../../frontend/src/lib/police/voice-lines.js'
console.log(JSON.stringify(VOICE_LINES.map(([file, text, how]) => ({ file, text, how }))))
