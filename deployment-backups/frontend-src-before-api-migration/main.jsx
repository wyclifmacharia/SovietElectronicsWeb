
// import { StrictMode } from 'react'
// import { createRoot } from 'react-dom/client'
// import { BrowserRouter } from 'react-router'

// import SiteRoutes from './SiteRoutes.jsx'

// import './index.css'

// createRoot(document.getElementById('root')).render(
//   <StrictMode>
//     <BrowserRouter>
//       <SiteRoutes />
//     </BrowserRouter>
//   </StrictMode>
// )



import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'

import SiteRoutes from './SiteRoutes.jsx'

import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <SiteRoutes />
    </HashRouter>
  </StrictMode>
)

