// The picture at the top of a test screen (lib/police/test-screen.js): BadgeFit's own photo when a
// test has one, otherwise its drawing (lib/police/test-art.js): a shaded figure with the muscles
// the test works in red. `small` is the row of tests along the top; `uid` keeps the drawings'
// shading apart when the same test is drawn twice on a screen.
import { testPhoto } from '../lib/police/test-screen.js'
import { artSvg } from '../lib/police/test-art.js'

export default function TestPhoto({ id, small = false, uid = 'big' }) {
  const src = testPhoto(id)
  const cls = 'tf-photo' + (small ? ' sm' : '')
  if (src) return <figure className={cls} aria-hidden="true"><img src={src} alt="" draggable="false" /></figure>
  const svg = artSvg(id, `${uid}-${id}`)
  return svg ? <figure className={cls + ' tf-art'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
    : <figure className={cls + ' empty'} aria-hidden="true" />
}
