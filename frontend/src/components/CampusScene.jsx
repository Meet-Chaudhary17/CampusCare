
const points = Array.from({length:32}, (_,i)=>{
  const a = Math.PI * i / 16
  const r = i%2 ? 49 : 60
  return [60 + Math.cos(a)*r,60 + Math.sin(a)*r].join(',')
}).join(' ')

export function Stamp() {
  return (
    <span className="stamp" aria-hidden="true">
      {[4, 3, 2, 1].map(depth => (
        <svg key={depth} viewBox="0 0 120 120" style={{transform:'translateZ(-' + depth + 'px) translateY(' + depth * .65 + 'px)'}}>
          <polygon points={points} stroke="currentColor" fill="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      ))}
      <svg viewBox="0 0 120 120" fill="currentColor">
        <polygon points={points} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <g fill="#143a30" transform="rotate(-10 60 60)">
          <ellipse cx="47" cy="48" rx="4.2" ry="10"/>
          <ellipse cx="73" cy="48" rx="4.2" ry="10"/>
          <path d="M32 66c7 26 46 29 56 0M28 69l8-5m49 0 7 5" fill="none" stroke="#143a30" strokeWidth="4.6" strokeLinecap="round"/>
        </g>
      </svg>
    </span>
  )
}

export default function CampusScene() {
  function tilt(event) {
    if (event.pointerType === 'touch') return
    const target=event.currentTarget
    const bounds=target.getBoundingClientRect()
    const x=(event.clientX-bounds.left)/bounds.width-.5
    const y=(event.clientY-bounds.top)/bounds.height-.5
    target.style.setProperty('--tilt-y',x*38+'deg')
    target.style.setProperty('--tilt-x',y*-38+'deg')
  }
  function reset(event) {
    event.currentTarget.style.removeProperty('--tilt-y')
    event.currentTarget.style.removeProperty('--tilt-x')
  }
  return (
    <div className="scene" onPointerMove={tilt} onPointerLeave={reset}>
      <div className="print"><img src="/resident.webp" width="1447" height="1087" fetchPriority="high" alt="Student checking his phone in a hostel room" draggable="false" /></div>
      <Stamp />
      <svg className="sun-marks" viewBox="0 0 96 90" aria-hidden="true">
        <path d="M12 47 Q18 22 32 5M36 56 Q54 34 75 24M46 79 Q66 70 90 70" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none"/>
      </svg>
    </div>
  )
}
