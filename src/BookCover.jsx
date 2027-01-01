// The cover of a booklet, drawn in code: patterned boards with a cloth spine, cloth corners and a pasted label, like the old account books and parish books.
// The patterns are small drawings of what the booklets are about. To change one, change its tile here: [width, height, drawing].
import React,{memo,useId} from 'react'

export const PATTERNS={
  // Tacking thread and cross-stitch
  stitch:[26,26,<path d="M2 6h9M15 19h9M17 3l5 6M22 3l-5 6M4 16l5 6M9 16l-5 6"/>],
  // A twig: 'kvist'
  twig:[38,46,<path d="M19 0v46M19 17c1-7 5-11 12-12c0 7-5 12-12 12M19 40c-1-7-5-11-12-12c0 7 5 12 12 12"/>],
  // The braid on a uniform
  braid:[22,32,<path d="M0 3l5.5 6L11 3l5.5 6L22 3M0 9l5.5 6L11 9l5.5 6L22 9M1 24h5M12 24h5"/>],
  // A roundpole fence
  fence:[44,44,<path d="M0 11L44 0M0 22L44 11M0 33L44 22M0 44L44 33M19 0v44M23 0v44"/>],
  // A fishing net
  net:[22,24,<><path d="M0 12Q8 8 11 0Q14 8 22 12Q14 16 11 24Q8 16 0 12"/><path className="full" d="M11-1.4L12.4 0L11 1.4L9.6 0zM11 22.6L12.4 24L11 25.4L9.6 24zM0 10.6L1.4 12L0 13.4zM22 10.6L20.6 12L22 13.4z"/></>],
  // Iron plates with rivets
  rivet:[34,34,<><path d="M0 0h34M0 0v34"/><g className="full"><circle cx="6" cy="6" r="1.7"/><circle cx="28" cy="6" r="1.7"/><circle cx="6" cy="28" r="1.7"/><circle cx="28" cy="28" r="1.7"/></g></>],
  // Fells
  fells:[56,34,<path d="M0 28L13 11L19 18L30 4L45 22L49 17L56 28M22 14l5 3l5-4l4 3"/>],
  // Spruce forest
  spruce:[40,54,<path d="M11 4l-6 9h4l-7 9h18l-7-9h4zM11 22v5M31 31l-6 9h4l-7 9h18l-7-9h4zM31 49v5"/>],
  // A lake
  ripple:[48,24,<path d="M2 7q5-4 10 0t10 0M26 19q5-4 10 0t10 0"/>],
  // The sign for an unchecked lead, a dashed ring
  rings:[42,42,<g strokeDasharray="4 3.1"><circle cx="11" cy="11" r="8"/><circle cx="32" cy="32" r="8"/></g>],
  // Parents and children
  lineage:[44,50,<><path d="M22 12v11M11 33V23h22v10M11 41v9M33 41v9M11 0v3h22V0M22 3v3"/><circle cx="22" cy="9" r="3"/><circle cx="11" cy="37" r="3.6"/><circle cx="33" cy="37" r="3.6"/></>],
  // The mounts that hold photographs in an album
  corners:[46,54,<path d="M6 16V7h9zM40 16V7h-9zM6 38v9h9zM40 38v9h-9z"/>],
  // Contours on a map
  contour:[92,92,<path d="M44 10c20-3 37 12 36 33S62 80 42 80S11 65 12 44S26 13 44 10zM45 20c14-2 26 9 25 23S57 70 43 69S22 58 23 44S32 22 45 20zM46 31c8-1 14 5 13 12S51 58 44 57S34 51 35 44S39 32 46 31zM0 4q5-1 9-4M0 88q6 0 10 4M92 4q-5-1-8-4M92 88q-6 0-9 4"/>],
}
export const Cover=memo(function Cover({title,sub,pattern,colour}) {
  const id='bk'+useId().replace(/\W/g,''),[w,h,drawing]=PATTERNS[pattern]||PATTERNS.lineage
  // A long word gets smaller letters, so that no title is divided.
  const long=Math.max(...title.split(/\s+/).map(x=>x.length)),size=Math.min(9.6,96/long)
  return <span className={'bk-cover bk-'+colour}>
    <svg viewBox="0 0 200 284" preserveAspectRatio="none" aria-hidden="true">
      <defs><pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse" x="30">{drawing}</pattern></defs>
      <rect className="board" width="200" height="284"/><rect className="drawing" x="26" width="174" height="284" fill={`url(#${id})`}/>
      <path className="cloth" d="M0 0h26v284H0zM200 0v30L170 0zM200 284v-30l-30 30z"/><path className="hinge" d="M26 0v284"/>
    </svg>
    <span className="bk-label"><b style={{fontSize:`max(${size.toFixed(1)}cqw,${size<9?11:12.5}px)`}}>{title}</b>{sub&&<small>{sub}</small>}</span>
  </span>
})
