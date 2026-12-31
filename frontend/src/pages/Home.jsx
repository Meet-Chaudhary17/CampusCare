import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Plus, X, ClipboardList, BellRing, BadgeCheck } from 'lucide-react'
import ServiceArt from '../components/ServiceArt'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import CampusScene from '../components/CampusScene'
import useAuth from '../hooks/useAuth'
import '../styles/home.css'

const services = [
  ['Cleaning', 'Room cleaning', 'Request a sweep, a mop, or a thorough clean. Mention which part of your room needs attention.'],
  ['Electrical', 'Electrical maintenance', 'Report faulty lights, switches, fans, or power sockets. Include the location of the faulty fixture.'],
  ['Plumbing', 'Plumbing', 'Report a leaking tap, a blocked drain, or a water supply problem. Tell the team where you spotted it.'],
  ['AC Maintenance', 'AC maintenance', 'Request help with cooling, unusual noise, or water dripping from your air conditioner.'],
  ['Furniture', 'Furniture repair', 'Get help with a damaged bed, chair, desk, or cupboard. Describe the item and what needs fixing.'],
]

const steps = [
  [ClipboardList, 'Tell us what needs fixing', 'Choose a service and describe the issue in your room. CampusCare routes it to the maintenance team for your block.'],
  [BellRing, 'Follow the progress', 'Open History to see who’s handling the request and whether work has started.'],
  [BadgeCheck, 'Confirm the work', 'Once the job is done, share the completion code from your email with the technician. Then rate the service.'],
]

const questions = [
  ['Who can use CampusCare?', 'Students and maintenance staff can register with their hostel details. Staff accounts need administrator approval. Administrators can sign in to manage blocks, teams, and requests.'],
  ['How do I check the status of a request?', 'Sign in and open History to see your requests and their current status. The bell in your dashboard opens your notifications.'],
  ['Why do I need a completion code?', 'The one-time password (OTP) in your email lets the technician close a request. Share the completion code only when the job is finished.'],
  ['What if the issue is still unresolved?', 'Open Complaints in your student dashboard to describe what happened and ask the hostel administration to review it.'],
]

const team = [
  ['deepak', 'Deepak Dhewa', 'Frontend Developer'],
  ['meet', 'Meet Chaudhary', 'Backend Developer'],
  ['dipanshu', 'Dipanshu Shelke', 'Deployment Engineer'],
]

export default function Home() {
  const { role, isAuthenticated } = useAuth()
  const dashboard = isAuthenticated && role ? '/' + role.toLowerCase() + '/dashboard' : null
  const [selected, setSelected] = useState(0)
  const dialog = useRef(null)
  const student = role === 'STUDENT'
  const request = { category: services[selected][0] }

  return (
    <div className="landing">
      <Navbar dashboard={dashboard} />
      <main>
        <section id="home" className="hero">
          <div className="frame hero-grid">
            <div className="hero-copy">
              <h1>Your room,<br />our <span>care<svg aria-hidden="true" viewBox="0 0 240 24" preserveAspectRatio="none">
                <path d="M5 20Q91 -3 233 9Q164 8 101 19" pathLength="1"/>
              </svg></span>.</h1>
              <p>Book cleaning, report repairs and track your hostel service requests in one place.</p>
              <div className="hero-actions">
                <Link className="action primary" to={student ? '/student/services' : dashboard || '/login'} state={!dashboard ? {serviceRequest:{}} : undefined}>
                  {!student && dashboard ? 'My dashboard' : 'Request a service'} <ArrowRight size={20} />
                </Link>
                {student || !dashboard
                  ? <Link className="text-link" to={student ? '/student/history' : '/login'} state={{trackRequest:true}}>Track request <ArrowUpRight size={18} /></Link>
                  : <a className="text-link" href="#services">All services <ArrowRight size={18}/></a>}
              </div>
            </div>
            <CampusScene />
          </div>
        </section>

        <section className="frame catalog" id="services">
          <h2>Explore services</h2>
          <div className="service-grid">
            {services.map(([name], i) => (
              <button className={'service service-' + i} key={name} aria-haspopup="dialog"
                onClick={() => { setSelected(i); dialog.current.showModal() }}>
                <ServiceArt index={i} />
                <span>{name}</span>
                <span className="open-service"><ArrowUpRight size={18} /></span>
              </button>
            ))}
          </div>
        </section>
        <dialog ref={dialog} className={'service-modal service-' + selected} aria-labelledby="service-name"
          onClick={e => { if (e.target === e.currentTarget) dialog.current.close() }}>
          <article>
            <button className="close-modal" aria-label="Close" onClick={() => dialog.current.close()}><X size={20} /></button>
            <ServiceArt index={selected} />
            <h2 id="service-name">{services[selected][1]}</h2>
            <p>{services[selected][2]}</p>
            <Link className="action primary" to={student ? '/student/services' : dashboard || '/login'}
              state={student ? request : { serviceRequest: request }}>
              {student ? 'Request service' : dashboard ? 'Open dashboard' : 'Sign in to request'} <ArrowRight size={18} />
            </Link>
          </article>
        </dialog>

        <section className="guide" id="how-it-works">
          <div className="frame">
            <h2>How it works</h2>
            <ol>{steps.map(([Icon, title, description], i) => (
              <li key={title}>
                <span><Icon size={26} /><b>{i + 1}</b></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}</ol>
          </div>
        </section>
        <section className="frame team" id="about">
          <h2>Meet the team</h2>
          <div>{team.map(([image, name, job]) => (
            <figure key={name}>
              <img src={'/team/' + image + '.jpg'} alt="" width="128" height="128" loading="lazy" />
              <figcaption><h3>{name}</h3>{job}</figcaption>
            </figure>
          ))}</div>
        </section>
        <section className="frame faq" id="faq">
          <h2>Common questions</h2>
          <div>{questions.map(([question, answer]) => (
            <details key={question} name="questions">
              <summary>{question}<Plus size={20} /></summary>
              <p>{answer}</p>
            </details>
          ))}</div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
