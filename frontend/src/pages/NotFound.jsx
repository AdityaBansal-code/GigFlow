import { Link } from 'react-router-dom';
import Icon from '../components/common/Icon';
export default function NotFound(){return <section className="empty-panel not-found"><span className="empty-icon"><Icon name="search" size={28}/></span><p className="eyebrow">404 / Page not found</p><h1>Looks like this page has moved.</h1><p>Find another project or return to the marketplace.</p><Link className="ui-btn ui-btn-primary" to="/gigs">Browse work <Icon name="arrow"/></Link></section>;}
