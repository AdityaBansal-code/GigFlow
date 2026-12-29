import { Link } from 'react-router-dom';
import Icon from '../common/Icon';
import { highlightText } from '../../utils/highlightText';
import { formatMoney,formatDate,initials } from '../../utils/ui';
const categoryIcon={'Web Dev':'code','Design':'design','Writing':'writing','Marketing':'chart','Data':'chart','Other':'briefcase'};
export default function GigCard({gig,searchQuery=''}){
 const owner=gig.ownerId;
 return <Link className="gig-card" to={'/gigs/'+gig._id} aria-label={'View project: '+gig.title}>
  <div className="card-top"><span className={'category-badge category-'+String(gig.category||'Other').toLowerCase().replace(/\s+/g,'-')}><Icon name={categoryIcon[gig.category]||'briefcase'} size={16}/>{gig.category||'Other'}</span><span className={'status-badge status-'+gig.status}><span aria-hidden="true"/>{gig.status==='open'?'Open':gig.status==='assigned'?'Assigned':'Cancelled'}</span></div>
  <h3>{highlightText(gig.title,searchQuery)}</h3>
  <p className="gig-description">{gig.description}</p>
  <div className="gig-meta"><span><Icon name="briefcase" size={16}/>{gig.difficulty||'Intermediate'}</span><span><Icon name="calendar" size={16}/>{gig.deadline?formatDate(gig.deadline):'Flexible'}</span></div>
  <div className="gig-owner"><span className="avatar">{initials(owner?.name)}</span><span><strong>{owner?.name||'Client'}</strong><small>{owner?.totalReviews>0?Number(owner.avgRating||0).toFixed(1)+' / 5 rating':'Project owner'}</small></span></div>
  <div className="gig-card-footer"><div><span>Project budget</span><strong>{formatMoney(gig.budget)}</strong></div><span className="card-arrow"><span>View project</span><Icon name="arrow" size={18}/></span></div>
 </Link>;
}
