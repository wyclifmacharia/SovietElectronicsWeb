import { useState } from 'react'
import './ServiceOfferingsPreview.css'

export default function ServiceOfferingsPreview({ offerings, serviceName }) {
  const [open, setOpen] = useState(false)
  if (!offerings.length) return null

  return (
    <div className="sop-host" data-open={open ? 'true' : 'false'} onMouseLeave={() => setOpen(false)}>
      <div className="sop-panel" id={`sop-offerings-${offerings[0].id}`}>
        <div className="sop-heading"><span>EXPLORE WHAT'S POSSIBLE</span><span>{offerings.length} OFFERINGS</span></div>
        <ul>
          {offerings.map((item) => (
            <li key={item.id}>
              <span className="sop-arrow" aria-hidden="true">↗</span>
              <span><strong>{item.title}</strong>{item.detail && <small>{item.detail}</small>}</span>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" className="sop-toggle" aria-controls={`sop-offerings-${offerings[0].id}`} aria-expanded={open} aria-label={`${open ? 'Hide' : 'Explore'} offerings for ${serviceName}`} onClick={() => setOpen((value) => !value)}>
        <span>{open ? 'Close offerings' : 'Explore offerings'}</span><span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
    </div>
  )
}
