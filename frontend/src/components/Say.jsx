// What a bot "says" in its bubble: words stay words, a symbol becomes one of our drawn icons.
// Emoji are kept in the data (tests and the server send them), but never drawn: they look
// different on every phone and are not BadgeFit's style.
import Icon from './Icon.jsx'
import { iconFor } from '../lib/police/emoji-icon.js'

export const isWords = v => /[A-Za-z0-9]/.test(String(v || ''))

export default function Say({ v, size }) {
  if (!v) return null
  return isWords(v) ? v : <Icon name={iconFor(v)} size={size} />
}
