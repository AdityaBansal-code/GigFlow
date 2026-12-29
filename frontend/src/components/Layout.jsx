import { Link, Outlet } from 'react-router-dom';
import Header from './Header';
export default function Layout(){
 return <div className="app-shell">
  <a href="#main" className="skip-link">Skip to content</a>
  <Header/>
  <main id="main" className="shell main-content"><Outlet/></main>
  <footer className="site-footer"><div className="shell footer-inner"><span><strong>gigflow.</strong> A place for independent work.</span><Link to="/gigs">Explore projects</Link></div></footer>
 </div>;
}
