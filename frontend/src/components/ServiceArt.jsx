const paper = '#fffbee'
const ink = '#173e34'

function Cleaning() {
  return <>
    <g transform="rotate(-12 40 53)">
      <path fill={paper} d="M25 73V50q0-6 6-11l3-5v-8h14v10l5 10v27Z"/>
      <path fill="var(--paint)" d="M30 26V16l25 1 6 4v6H46v6H34v-7Z"/>
      <path d="M51 27q0 6 6 10M61 21h4M70 16l6-2m-6 7h8m-8 5 6 3"/>
    </g>
    <path d="M59 58l5-19a6 6 0 0 1 7-4l15 5q5 1 3 8l-5 16Z" fill="#ffcf69"/>
    <path d="M70 43h.5m6 6h.5m6-4h.5M25 55c-4-11 10-15 13-8 5-13 23-11 25 3 8-4 12 1 11 7" fill={paper}/>
    <path d="m20 57 6 33q1 5 9 5h37q7 0 8-6l6-32Z" fill="var(--paint)"/>
    <rect x="16" y="53" width="74" height="9" rx="4" fill={paper}/>
    <path d="M27 66c0 26 49 26 51 0M44 85h15" />
    <path d="M15 17q0 10-8 10 8 0 8 9 0-9 8-9-8 0-8-10Z" fill={paper}/>
  </>
}

function Electrical() {
  return <g transform="rotate(16 56 54)">
    <path fill="var(--paint)" d="M41 75c0-11-15-14-15-33a29 29 0 1 1 58 0c0 18-14 21-15 33Z"/>
    <path d="M36 39q2-11 12-14" stroke={paper} strokeWidth="5"/>
    <path d="M50 73 45 50q0-6 5-5c6 1 5 12 12 10 6-1 6-10 1-10-4 0-6 7-6 11l2 17" fill="none" />
    <path d="M41 73h28v13l-7 7H48l-7-7Z" fill={paper}/>
    <path d="M40 80h30M41 86h27m-19 8q6 11 12 0" fill={ink}/>
    <path d="m12 35 6 2M20 13l7 7m62-1 7-8m-4 26 9-2m-9 24 8 4M18 58l-8 5M55 5V1" strokeWidth="3.8"/>
  </g>
}

function Plumbing() {
  return <>
    <path d="M58 24v18H48V24Z" fill={paper}/>
    <rect x="33" y="15" width="40" height="11" rx="5.5" fill="var(--paint)"/>
    <path d="M89 46H68q-14-16-29 0H28Q12 46 12 63v8h19v-8h8q13 14 29 0h21" fill={paper}/>
    <rect x="83" y="34" width="13" height="42" rx="4" fill="var(--paint)"/>
    <path d="M46 58q6 6 13 0M35 46h4m35 7h8" />
    <rect x="9" y="67" width="25" height="8" rx="3" fill="var(--paint)"/>
    <path fill="var(--paint)" d="M21 81q-15 17 0 19 15-2 0-19Z"/>
    <path d="M12 28q8 0 8-10 0 10 8 10-8 0-8 9 0-9-8-9Z" fill={paper}/>
  </>
}

function Cooling() {
  return <>
    <rect x="8" y="22" width="92" height="42" rx="9" fill={paper}/>
    <path d="M9 49h90v7q0 8-10 8H18q-9 0-9-8Z" fill="var(--paint)"/>
    <path d="M19 57h69M79 36h9M18 31h26m-23 6h11" />
    <path d="M35 70q0 16-15 15-6 0-5-5 0-5 6-4M54 71v14q0 10-8 10-6 0-5-6 1-4 5-4m23-15q0 17 16 17 7 0 7-6t-7-5" />
    <circle cx="68" cy="36" r="1.6" fill={ink}/>
  </>
}

function Furniture() {
  return <>
    <path d="M22 48V34q0-15 15-15h34q15 0 15 15v14l-6 29H28Z" fill="var(--paint)"/>
    <path d="M37 54V39q0-6 6-6h22q6 0 6 6v15" />
    <path d="M29 63q0-8 11-8h28q11 0 11 8v10H29Z" fill={paper}/>
    <path d="M17 76V62C4 53 14 40 24 43q8 2 8 13v13h44V55q0-13 11-12 16 1 5 19v14q0 9-9 9H26q-9 0-9-9Z" fill="var(--paint)"/>
    <path d="M23 85l-1 11h7l5-11m40 0 4 11h7l-1-11" fill={paper}/>
    <path d="M36 77h35M45 42h1m16 0h1"/>
  </>
}

const drawings = [Cleaning, Electrical, Plumbing, Cooling, Furniture]
export default function ServiceArt({ index }) {
  const Drawing = drawings[index]
  return (
    <svg className="service-art" aria-hidden="true" viewBox="0 0 108 108" fill="none" stroke={ink} strokeWidth="3.05" strokeLinecap="round" strokeLinejoin="round">
      <Drawing />
    </svg>
  )
}
