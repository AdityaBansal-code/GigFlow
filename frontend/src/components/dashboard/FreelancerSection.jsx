import { useState } from 'react';
import { Link } from 'react-router-dom';
import useBidStore from '../../store/bidStore';
import ErrorMessage from '../common/ErrorMessage';
import {formatMoney,initials} from '../../utils/ui';
export default function FreelancerSection({data,onRefresh}){
 const {withdrawBid,isLoading}=useBidStore();const [error,setError]=useState('');
 async function withdraw(id){setError('');try{await withdrawBid(id);onRefresh?.();}catch(err){setError(err.message);}}
 return <section className="dashboard-section"><div className="dashboard-section-heading"><div><p className="eyebrow">As a freelancer</p><h2>Track your work</h2></div><Link className="text-link" to="/gigs">Find projects</Link></div><ErrorMessage message={error}/>
 {!data?.submittedBids?.length?<div className="empty-state"><p>No proposals sent yet. Find a project that fits your skills and submit your first proposal.</p><Link className="ui-btn ui-btn-secondary" to="/gigs">Explore marketplace</Link></div>:<div className="subsection"><h3>Your proposals</h3><div className="dashboard-list">{data.submittedBids.map(bid=><article className="dashboard-row" key={bid._id}><div className="proposal-person"><span className="avatar">{initials(bid.gigId?.ownerId?.name)}</span><div><h4>{bid.gigId?.title||'Unavailable project'}</h4><p>Client: {bid.gigId?.ownerId?.name||'Project owner'}</p></div></div><strong>{formatMoney(bid.price)}</strong><span className={'status-badge status-'+bid.status}><span/>{bid.status}</span><div className="row-actions">{bid.gigId&&<Link className="ui-btn ui-btn-secondary ui-btn-small" to={'/gigs/'+bid.gigId._id}>View project</Link>}{bid.status==='pending'&&<button className="ui-btn ui-btn-danger ui-btn-small" type="button" disabled={isLoading} onClick={()=>withdraw(bid._id)}>Withdraw</button>}</div></article>)}</div></div>}
 {!!data?.hiredProjects?.length&&<div className="subsection"><h3>Projects won</h3><div className="dashboard-list">{data.hiredProjects.map(bid=><article className="dashboard-row" key={bid._id}><div><h4>{bid.gigId?.title||'Unavailable project'}</h4><p>{bid.gigId?.ownerId?.name||'Project owner'} / Agreed price {formatMoney(bid.price)}</p></div>{bid.gigId&&<Link className="ui-btn ui-btn-primary ui-btn-small" to={'/gigs/'+bid.gigId._id}>Project details</Link>}</article>)}</div></div>}
 {!!data?.receivedReviews?.length&&<div className="subsection"><h3>Your reviews</h3><div className="dashboard-list">{data.receivedReviews.map(review=><article className="dashboard-row" key={review._id}><div><h4>{review.gigId?.title||'Project'}</h4><p>{review.reviewerId?.name||'Client'}: {review.comment||'Rated this project'}</p></div><span className="category-badge">{review.rating} / 5</span></article>)}</div></div>}
 </section>;
}
