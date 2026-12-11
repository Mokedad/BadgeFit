// The still photo at the top of a test screen (lib/police/test-screen.js). Until BadgeFit has its
// own photo for a test, a plain frame holds the place, so the screens keep their shape.
import { testPhoto } from '../lib/police/test-screen.js'

export default function TestPhoto({ id }) {
  const src = testPhoto(id)
  return <figure className={'tf-photo' + (src ? '' : ' empty')} aria-hidden="true">
    {src ? <img src={src} alt="" draggable="false" /> : null}
  </figure>
}
