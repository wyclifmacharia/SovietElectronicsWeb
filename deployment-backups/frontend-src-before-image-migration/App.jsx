import { apiFetch } from "./config/api";
// import { useEffect, useState } from 'react'
// import './App.css'
// import './components/HomeRefinements.css'
// import { PublicBrandMark, PublicSocialLinks } from './components/PublicBranding.jsx'
// import ServicesSection from './components/ServicesSection.jsx'
// import ProjectsSection from './components/ProjectsSection.jsx'
// import GallerySection from './components/GallerySection.jsx'
// import BookingSection from './components/BookingSection.jsx'
// import ContactSection from './components/ContactSection.jsx'

// //import TestimonialsSection from './components/TestimonialsSection.jsx'

// const navigation = [
//   { label: 'Services', href: '#services' },
//   { label: 'Projects', href: '#projects' },
//   { label: 'Gallery', href: '#gallery' },
//   { label: 'Reviews', href: '/reviews' },
//   { label: 'Booking', href: '#booking' },
//   { label: 'Our approach', href: '#approach' },
//   { label: 'Our philosophy', href: '#philosophy' },
// ]

// const principles = [
//   {
//     number: '01',
//     title: 'Think beyond',
//     description:
//       'Every great outcome begins with understanding the challenge and looking beyond the obvious.',
//   },
//   {
//     number: '02',
//     title: 'Care about detail',
//     description:
//       'The difference is in the details. We believe in thoughtful decisions at every stage.',
//   },
//   {
//     number: '03',
//     title: 'Build with purpose',
//     description:
//       'Meaningful solutions begin with clear intentions and a commitment to doing things well.',
//   },
// ]

// function ArrowIcon({ diagonal = false }) {
//   return (
//     <svg
//       width="18"
//       height="18"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//       strokeLinecap="round"
//       strokeLinejoin="round"
//       aria-hidden="true"
//     >
//       {diagonal ? (
//         <>
//           <path d="M5 19 19 5" />
//           <path d="M8 5h11v11" />
//         </>
//       ) : (
//         <>
//           <path d="M4 12h16" />
//           <path d="m13 5 7 7-7 7" />
//         </>
//       )}
//     </svg>
//   )
// }

// function App() {
//   const [profile, setProfile] = useState(null)
//   const [menuOpen, setMenuOpen] = useState(false)

//   useEffect(() => {
//     const controller = new AbortController()

//     async function loadCompanyProfile() {
//       try {
//         const response = await fetch('/api/website-settings', {
//           signal: controller.signal,
//           cache: 'no-store',
//         })

//         // An unpublished company profile is not an error.
//         if (response.status === 404) {
//           setProfile(null)
//           return
//         }

//         if (!response.ok) {
//           throw new Error(`Profile request failed: ${response.status}`)
//         }

//         const result = await response.json()

//         if (result.success && result.data) {
//           setProfile(result.data)
//         }
//       } catch (error) {
//         if (error.name !== 'AbortError') {
//           console.error('Company profile unavailable:', error)
//         }
//       }
//     }

//     loadCompanyProfile()

//     return () => controller.abort()
//   }, [])

//   const businessName = profile?.businessName || 'Soviet Business'
//   const contactEmail = profile?.contactEmail
//   const contactPhone = profile?.contactPhone

//   const closeMenu = () => setMenuOpen(false)

//   return (
//     <div className="site-shell">
//       <a className="skip-link" href="#main">
//         Skip to content
//       </a>

//       {/* HEADER */}
//       <header className="site-header">
//         <a
//           className="brand"
//           href="#top"
//           aria-label={`${businessName} — Home`}
//           onClick={closeMenu}
//         >
//           <PublicBrandMark profile={profile} />
//         </a>

//         <nav
//           id="main-navigation"
//           className={`site-nav ${menuOpen ? 'site-nav-open' : ''}`}
//           aria-label="Main navigation"
//         >
//           {navigation.map((item) => (
//             <a
//               key={item.href}
//               href={item.href}
//               onClick={closeMenu}
//             >
//               {item.label}
//             </a>
//           ))}

//           <a
//             href="#contact"
//             className="nav-contact"
//             onClick={closeMenu}
//           >
//             Let's connect
//             <ArrowIcon diagonal />
//           </a>
//         </nav>

//         <button
//           type="button"
//           className="menu-toggle"
//           aria-label={menuOpen ? 'Close menu' : 'Open menu'}
//           aria-controls="main-navigation"
//           aria-expanded={menuOpen}
//           onClick={() => setMenuOpen((open) => !open)}
//         >
//           <span />
//           <span />
//         </button>
//       </header>

//       <main id="main">
//         {/* HERO */}
//         <section
//           className="hero-section"
//           id="top"
//           aria-labelledby="hero-title"
//         >
//           <div className="hero-content">
//             <div className="eyebrow">
//               <span className="eyebrow-line" />
//               <span>A DIFFERENT KIND OF THINKING</span>
//             </div>

//             <h1 id="hero-title">
//               Built for
//               <span className="hero-title-accent">
//                 what's next<span className="hero-period">.</span>
//               </span>
//             </h1>

//             <p className="hero-description">
//               {profile?.tagline ||
//                 'Ideas with purpose. Solutions with character. A commitment to making every detail count.'}
//             </p>

//             <div className="hero-actions">
//               <a href="#approach" className="button-primary">
//                 Explore our approach
//                 <ArrowIcon diagonal />
//               </a>

//               <a href="#contact" className="button-text">
//                 Start a conversation
//                 <ArrowIcon />
//               </a>
//             </div>

//             <div className="hero-bottom">
//               <span className="hero-bottom-line" />
//               <span>DISCOVER THE DIFFERENCE</span>
//               <span className="hero-bottom-index">01 / 03</span>
//             </div>
//           </div>

//           {/* ORIGINAL CSS ARCHITECTURAL ARTWORK */}
//           <div className="hero-visual" aria-hidden="true">
//             <div className="visual-grid" />
//             <div className="visual-glow" />
//             <div className="visual-ring visual-ring-one" />
//             <div className="visual-ring visual-ring-two" />
//             <div className="visual-ring visual-ring-three" />

//             <div className="visual-sculpture">
//               <span>S</span>
//             </div>

//             <div className="visual-top-label">
//               <span className="visual-label-square" />
//               SOVIET / 001
//             </div>

//             <div className="visual-caption">
//               <span>FORM FOLLOWS PURPOSE</span>
//               <span>EST. IN POSSIBILITY</span>
//             </div>

//             <div className="visual-corner visual-corner-top" />
//             <div className="visual-corner visual-corner-bottom" />
//           </div>
//         </section>

//         {/* BRAND VALUES STRIP */}
//         <div className="values-strip" aria-label="Our values">
//           <span>THINK BOLDLY</span>
//           <span className="strip-star" aria-hidden="true">✳</span>
//           <span>CREATE THOUGHTFULLY</span>
//           <span className="strip-star" aria-hidden="true">✳</span>
//           <span>BUILD WITH PURPOSE</span>
//         </div>
//         {/* RENDERING THE PAGES */}
//         <ServicesSection />
//         <ProjectsSection />
//         <GallerySection />
//        {/* <TestimonialsSection />*/}
//         <BookingSection />
//         {/* APPROACH */}
//         <section
//           className="approach-section section-container"
//           id="approach"
//           aria-labelledby="approach-title"
//         >
//           <div className="section-intro">
//             <span className="section-eyebrow">
//               <span className="section-index">01 /</span>
//               THE SOVIET APPROACH
//             </span>

//             <div className="section-intro-grid">
//               <h2 id="approach-title">
//                 Ordinary isn't
//                 <span>our ambition.</span>
//               </h2>

//               <div className="section-intro-side">
//                 <span className="section-small-line" />
//                 <p>
//                   We believe exceptional experiences are shaped by
//                   clarity of purpose, intelligent thinking, and
//                   attention to the details that matter.
//                 </p>
//               </div>
//             </div>
//           </div>

//           <div className="principles-grid">
//             {principles.map((principle) => (
//               <article
//                 className="principle-card"
//                 key={principle.number}
//               >
//                 <div className="principle-top">
//                   <span>{principle.number} / 03</span>
//                   <ArrowIcon diagonal />
//                 </div>

//                 <div>
//                   <h3>{principle.title}</h3>
//                   <p>{principle.description}</p>
//                 </div>
//               </article>
//             ))}
//           </div>
//         </section>

//         {/* PHILOSOPHY */}
//         <section
//           className="philosophy-section"
//           id="philosophy"
//           aria-labelledby="philosophy-title"
//         >
//           <div className="philosophy-art" aria-hidden="true">
//             <div className="philosophy-circle" />
//             <div className="philosophy-square" />
//             <span className="philosophy-art-label">
//               PRECISION / PERSPECTIVE / POSSIBILITY
//             </span>
//           </div>

          
//           {/* A self-contained quote CTA in the artwork's open left area. */}
//           <aside className="philosophy-quote" aria-label="Request a quote">
//             <span className="philosophy-quote-overline">HAVE A PROJECT IN MIND?</span>
//             <span className="philosophy-quote-title">Let's bring it to life.</span>
//             <a className="philosophy-quote-link" href="#booking">
//               Get a Quote <span aria-hidden="true">↗</span>
//             </a>
//           </aside>

//           <div className="philosophy-copy">
//             <span className="section-eyebrow">
//               <span className="section-index">02 /</span>
//               OUR PHILOSOPHY
//             </span>

//             <h2 id="philosophy-title">
//               It's the details
//               <span>that define us.</span>
//             </h2>

//             <p>
//               A remarkable result isn't a single moment. It's the
//               sum of thoughtful choices, clear communication, and
//               a relentless focus on what matters.
//             </p>

//             <a href="#contact" className="inline-link">
//               Let's create something meaningful
//               <ArrowIcon diagonal />
//             </a>
//           </div>
//         </section>

//         {/* CONTACT */}
//    {/* PREMIUM CONTACT FORM */}
// <ContactSection />

// {/* COMPANY CONTACT DETAILS */}
// <section
//   className="contact-section"
//   id="contact-info"
//   aria-labelledby="contact-title"
// >
//           <div className="section-container contact-layout">
//             <div>
//               <span className="section-eyebrow">
//                 <span className="section-index">03 /</span>
//                 BEGIN THE CONVERSATION
//               </span>

//               <h2 id="contact-title">
//                 Have something
//                 <span>in mind?</span>
//               </h2>

//               <p>
//                 The best ideas start with a conversation.
//                 Let's talk about what comes next.
//               </p>
//             </div>

//             <div className="contact-details">
//               {contactEmail ? (
//                 <a
//                   className="contact-email"
//                   href={`mailto:${contactEmail}`}
//                 >
//                   {contactEmail}
//                   <ArrowIcon diagonal />
//                 </a>
//               ) : (
//                 <p className="contact-unavailable">
//                   Company contact details will appear here
//                   when the published profile is available.
//                 </p>
//               )}

//               {contactPhone && (
//                 <a
//                   className="contact-phone"
//                   href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}
//                 >
//                   {contactPhone}
//                 </a>
//               )}

//               {profile?.city && (
//                 <span className="contact-location">
//                   {[profile.city, profile.country]
//                     .filter(Boolean)
//                     .join(', ')}
//                 </span>
//               )}
//             </div>
//           </div>
//         </section>
//       </main>

//       {/* FOOTER */}
//       <footer className="site-footer">
//         <div className="footer-inner">
//           <PublicSocialLinks profile={profile} />
//           <span className="footer-brand">SOVIET BUSINESS</span>

//           <span>
//             © {new Date().getFullYear()} {businessName}
//           </span>

//           <a href="#top">
//             Back to top
//             <ArrowIcon diagonal />
//           </a>
//         </div>
//       </footer>
//     </div>
//   )
// }

// export default App
import { Link, useLocation } from 'react-router'
import { useEffect, useState } from 'react'
import './App.css'
import './components/HomeRefinements.css'
import { PublicBrandMark, PublicSocialLinks } from './components/PublicBranding.jsx'
import ServicesSection from './components/ServicesSection.jsx'
import ProjectsSection from './components/ProjectsSection.jsx'
import GallerySection from './components/GallerySection.jsx'
import BookingSection from './components/BookingSection.jsx'
import ContactSection from './components/ContactSection.jsx'
//import { Link } from 'react-router'
//import TestimonialsSection from './components/TestimonialsSection.jsx'

const navigation = [
  { label: 'Services', href: '#services' },
  { label: 'Projects', href: '#projects' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Reviews', href: '/reviews' },
  { label: 'Booking', href: '#booking' },
  { label: 'Our approach', href: '#approach' },
  { label: 'Our philosophy', href: '#philosophy' },
]

const principles = [
  {
    number: '01',
    title: 'Think beyond',
    description:
      'Every great outcome begins with understanding the challenge and looking beyond the obvious.',
  },
  {
    number: '02',
    title: 'Care about detail',
    description:
      'The difference is in the details. We believe in thoughtful decisions at every stage.',
  },
  {
    number: '03',
    title: 'Build with purpose',
    description:
      'Meaningful solutions begin with clear intentions and a commitment to doing things well.',
  },
]

function ArrowIcon({ diagonal = false }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {diagonal ? (
        <>
          <path d="M5 19 19 5" />
          <path d="M8 5h11v11" />
        </>
      ) : (
        <>
          <path d="M4 12h16" />
          <path d="m13 5 7 7-7 7" />
        </>
      )}
    </svg>
  )
}

function App() {
  const [profile, setProfile] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)


const location = useLocation()


useEffect(() => {
  const targetId = location.state?.scrollTo

  if (!targetId) return

  let frameId
  const timers = []

  function scrollToSection(behavior = 'auto') {
    const target = document.getElementById(targetId)

    if (!target) return

    target.scrollIntoView({
      behavior,
      block: 'start',
    })
  }

  // Scroll once after the homepage mounts.
  frameId = window.requestAnimationFrame(() => {
    scrollToSection()
  })

  // Recalculate after asynchronous sections adjust the layout.
  timers.push(
    window.setTimeout(() => scrollToSection(), 300)
  )

  timers.push(
    window.setTimeout(() => scrollToSection(), 1000)
  )

  timers.push(
    window.setTimeout(() => scrollToSection(), 2000)
  )

  return () => {
    window.cancelAnimationFrame(frameId)
    timers.forEach(window.clearTimeout)
  }
}, [location.key, location.state])



  useEffect(() => {
    const controller = new AbortController()

    async function loadCompanyProfile() {
      try {
        const response = await apiFetch('/api/website-settings', {
          signal: controller.signal,
          cache: 'no-store',
        })

        // An unpublished company profile is not an error.
        if (response.status === 404) {
          setProfile(null)
          return
        }

        if (!response.ok) {
          throw new Error(`Profile request failed: ${response.status}`)
        }

        const result = await response.json()

        if (result.success && result.data) {
          setProfile(result.data)
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Company profile unavailable:', error)
        }
      }
    }

    loadCompanyProfile()

    return () => controller.abort()
  }, [])

  const businessName = profile?.businessName || 'Soviet Business'
  const contactEmail = profile?.contactEmail
  const contactPhone = profile?.contactPhone

  const closeMenu = () => setMenuOpen(false)

  // Keep section links scrolling without overwriting HashRouter's route hash.
  const handleSectionNavigation = (event) => {
    const element = event.target
    if (!(element instanceof Element)) return

    const link = element.closest('a[href^="#"]')
    if (!link) return

    const href = link.getAttribute('href')
    if (!href || href === '#') return

    const target = document.getElementById(href.slice(1))
    if (!target) return

    event.preventDefault()
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })

    if (link.classList.contains('skip-link')) {
      target.setAttribute('tabindex', '-1')
      target.focus({ preventScroll: true })
    }
  }

  return (
    <div className="site-shell" onClickCapture={handleSectionNavigation}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {/* HEADER */}
      <header className="site-header">
        <a
          className="brand"
          href="#top"
          aria-label={`${businessName} — Home`}
          onClick={closeMenu}
        >
          <PublicBrandMark profile={profile} />
        </a>

        <nav
          id="main-navigation"
          className={`site-nav ${menuOpen ? 'site-nav-open' : ''}`}
          aria-label="Main navigation"
        >
{navigation.map((item) =>
  item.href.startsWith('/') ? (
    <Link
      key={item.href}
      to={item.href}
      onClick={closeMenu}
    >
      {item.label}
    </Link>
  ) : (
    <a
      key={item.href}
      href={item.href}
      onClick={closeMenu}
    >
      {item.label}
    </a>
  )
)}


          <a
            href="#contact"
            className="nav-contact"
            onClick={closeMenu}
          >
            Let's connect
            <ArrowIcon diagonal />
          </a>
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-controls="main-navigation"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>
      </header>

      <main id="main">
        {/* HERO */}
        <section
          className="hero-section"
          id="top"
          aria-labelledby="hero-title"
        >
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              <span>A DIFFERENT KIND OF THINKING</span>
            </div>

            <h1 id="hero-title">
              Built for
              <span className="hero-title-accent">
                what's next<span className="hero-period">.</span>
              </span>
            </h1>

            <p className="hero-description">
              {profile?.tagline ||
                'Ideas with purpose. Solutions with character. A commitment to making every detail count.'}
            </p>

            <div className="hero-actions">
              <a href="#approach" className="button-primary">
                Explore our approach
                <ArrowIcon diagonal />
              </a>

              <a href="#contact" className="button-text">
                Start a conversation
                <ArrowIcon />
              </a>
            </div>

            <div className="hero-bottom">
              <span className="hero-bottom-line" />
              <span>DISCOVER THE DIFFERENCE</span>
              <span className="hero-bottom-index">01 / 03</span>
            </div>
          </div>

          {/* ORIGINAL CSS ARCHITECTURAL ARTWORK */}
          <div className="hero-visual" aria-hidden="true">
            <div className="visual-grid" />
            <div className="visual-glow" />
            <div className="visual-ring visual-ring-one" />
            <div className="visual-ring visual-ring-two" />
            <div className="visual-ring visual-ring-three" />

            <div className="visual-sculpture">
              <span>S</span>
            </div>

            <div className="visual-top-label">
              <span className="visual-label-square" />
              SOVIET / 001
            </div>

            <div className="visual-caption">
              <span>FORM FOLLOWS PURPOSE</span>
              <span>EST. IN POSSIBILITY</span>
            </div>

            <div className="visual-corner visual-corner-top" />
            <div className="visual-corner visual-corner-bottom" />
          </div>
        </section>

        {/* BRAND VALUES STRIP */}
        <div className="values-strip" aria-label="Our values">
          <span>THINK BOLDLY</span>
          <span className="strip-star" aria-hidden="true">✳</span>
          <span>CREATE THOUGHTFULLY</span>
          <span className="strip-star" aria-hidden="true">✳</span>
          <span>BUILD WITH PURPOSE</span>
        </div>
        {/* RENDERING THE PAGES */}
        <ServicesSection />
        <ProjectsSection />
        <GallerySection />
       {/* <TestimonialsSection />*/}
        <BookingSection />
        {/* APPROACH */}
        <section
          className="approach-section section-container"
          id="approach"
          aria-labelledby="approach-title"
        >
          <div className="section-intro">
            <span className="section-eyebrow">
              <span className="section-index">01 /</span>
              THE SOVIET APPROACH
            </span>

            <div className="section-intro-grid">
              <h2 id="approach-title">
                Ordinary isn't
                <span>our ambition.</span>
              </h2>

              <div className="section-intro-side">
                <span className="section-small-line" />
                <p>
                  We believe exceptional experiences are shaped by
                  clarity of purpose, intelligent thinking, and
                  attention to the details that matter.
                </p>
              </div>
            </div>
          </div>

          <div className="principles-grid">
            {principles.map((principle) => (
              <article
                className="principle-card"
                key={principle.number}
              >
                <div className="principle-top">
                  <span>{principle.number} / 03</span>
                  <ArrowIcon diagonal />
                </div>

                <div>
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* PHILOSOPHY */}
        <section
          className="philosophy-section"
          id="philosophy"
          aria-labelledby="philosophy-title"
        >
          <div className="philosophy-art" aria-hidden="true">
            <div className="philosophy-circle" />
            <div className="philosophy-square" />
            <span className="philosophy-art-label">
              PRECISION / PERSPECTIVE / POSSIBILITY
            </span>
          </div>

          
          {/* A self-contained quote CTA in the artwork's open left area. */}
          <aside className="philosophy-quote" aria-label="Request a quote">
            <span className="philosophy-quote-overline">HAVE A PROJECT IN MIND?</span>
            <span className="philosophy-quote-title">Let's bring it to life.</span>
            <a className="philosophy-quote-link" href="#booking">
              Get a Quote <span aria-hidden="true">↗</span>
            </a>
          </aside>

          <div className="philosophy-copy">
            <span className="section-eyebrow">
              <span className="section-index">02 /</span>
              OUR PHILOSOPHY
            </span>

            <h2 id="philosophy-title">
              It's the details
              <span>that define us.</span>
            </h2>

            <p>
              A remarkable result isn't a single moment. It's the
              sum of thoughtful choices, clear communication, and
              a relentless focus on what matters.
            </p>

            <a href="#contact" className="inline-link">
              Let's create something meaningful
              <ArrowIcon diagonal />
            </a>
          </div>
        </section>

        {/* CONTACT */}
   {/* PREMIUM CONTACT FORM */}
<ContactSection />

{/* COMPANY CONTACT DETAILS */}
<section
  className="contact-section"
  id="contact-info"
  aria-labelledby="contact-title"
>
          <div className="section-container contact-layout">
            <div>
              <span className="section-eyebrow">
                <span className="section-index">03 /</span>
                BEGIN THE CONVERSATION
              </span>

              <h2 id="contact-title">
                Have something
                <span>in mind?</span>
              </h2>

              <p>
                The best ideas start with a conversation.
                Let's talk about what comes next.
              </p>
            </div>

            <div className="contact-details">
              {contactEmail ? (
                <a
                  className="contact-email"
                  href={`mailto:${contactEmail}`}
                >
                  {contactEmail}
                  <ArrowIcon diagonal />
                </a>
              ) : (
                <p className="contact-unavailable">
                  Company contact details will appear here
                  when the published profile is available.
                </p>
              )}

              {contactPhone && (
                <a
                  className="contact-phone"
                  href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}
                >
                  {contactPhone}
                </a>
              )}

              {profile?.city && (
                <span className="contact-location">
                  {[profile.city, profile.country]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="footer-inner">
          <PublicSocialLinks profile={profile} />
          <span className="footer-brand">SOVIET BUSINESS</span>

          <span>
            © {new Date().getFullYear()} {businessName}
          </span>

          <a href="#top">
            Back to top
            <ArrowIcon diagonal />
          </a>
        </div>
      </footer>
    </div>
  )
}

export default App