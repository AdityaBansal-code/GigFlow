import { useState } from 'react';
import { Link } from 'react-router-dom';
import GigCard from '../gig/GigCard';
import ReviewForm from '../review/ReviewForm';
import { formatMoney,initials } from '../../utils/ui';
export default function ClientSection({data,onRefresh}){
 const [active,setActive]=useState(null);
 return <section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="eyebrow">As a client</p><h2>Manage your projects</h2></div><Link className="text-link" to="/gigs/new">Post a project</Link></div>
 {!data?.postedGigs?.length?<div className="empty-state"><p>No projects posted yet. Publish your first brief to receive proposals.</p><Link className="ui-btn ui-btn-secondary" to="/gigs/new">Create a project</Link></div>:<div className="subsection"><h3>Recent listings</h3><div className="gigs-grid">{data.postedGigs.map(gig=><GigCard key={gig._id} gig={gig}/>)}</div></div>}
 {!!data?.receivedBids?.length&&<div className="subsection"><h3>Recent proposals</h3><div className="dashboard-list">{data.receivedBids.map(bid=><article className="dashboard-row" key={bid._id}><div className="proposal-person"><span className="avatar">{initials(bid.freelancerId?.name)}</span><div><h4>{bid.gigId?.title||'Unavailable project'}</h4><p>From {bid.freelancerId?.name||'Freelancer'}</p></div></div><strong>{formatMoney(bid.price)}</strong><span className={'status-badge status-'+bid.status}><span/>{bid.status}</span>{bid.gigId&&<Link className="ui-btn ui-btn-secondary ui-btn-small" to={'/gigs/'+bid.gigId._id+'/bids'}>Review</Link>}</article>)}</div></div>}
 {!!data?.hiredFreelancers?.length&&<div className="subsection"><h3>Hired freelancers</h3><div className="dashboard-list">{data.hiredFreelancers.map(bid=><article className="hired-row" key={bid._id}><div className="dashboard-row"><div className="proposal-person"><span className="avatar">{initials(bid.freelancerId?.name)}</span><div><h4>{bid.freelancerId?.name||'Freelancer'}</h4><p>{bid.gigId?.title||'Project'} / {formatMoney(bid.price)}</p></div></div>{bid.freelancerId?._id&&<Link className="text-link" to={'/profile/'+bid.freelancerId._id}>Profile</Link>}{bid.gigId&&<button type="button" className="ui-btn ui-btn-secondary ui-btn-small" onClick={()=>setActive(active===bid._id?null:bid._id)}>{active===bid._id?'Close':'Leave review'}</button>}</div>{active===bid._id&&bid.gigId&&<ReviewForm gigId={bid.gigId._id} bidId={bid._id} onSuccess={()=>{setActive(null);onRefresh?.();}}/>}</article>)}</div></div>}
 </section>;
}
