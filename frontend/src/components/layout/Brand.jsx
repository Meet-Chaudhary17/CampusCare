import { Link } from 'react-router-dom'

export default function Brand({ homeAnchor, onClick }) {
  const Tag = homeAnchor ? 'a' : Link
  const destination = homeAnchor ? { href: '#home' } : { to: '/' }
  return (
    <Tag className="brand" {...destination} onClick={onClick} aria-label="CampusCare home">
      <img src="/campuscare.svg" width="42" height="42" alt="" />
      <span>CampusCare</span>
    </Tag>
  )
}
