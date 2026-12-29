import { useEffect,useState } from 'react';
import { Link,useNavigate,useParams } from 'react-router-dom';
import useGigStore from '../store/gigStore';
import useAuthStore from '../store/authStore';
import { getMyBid,withdrawBid } from '../services/bidService';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import ErrorMessage from '../components/common/ErrorMessage';
import SuccessMessage from '../components/common/SuccessMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';
import BidForm from '../components/bid/BidForm';
import GigForm from '../components/gig/GigForm';
import { formatMoney,formatDate,initials,isGigAccepting } from '../utils/ui';
export default function GigDetails(){const {id}=useParams();return <GigDetailsScreen key={id} id={id}/>;}
function GigDetailsScreen({id}){
 const navigate=useNavigate();
 const {currentGig,detailId,detailLoading,detailError,fetchGigById,removeGig,isLoading}=useGigStore();
 const {user,isAuthenticated,initialized}=useAuthStore();
 const [openForm,setOpenForm]=useState(false),[edit,setEdit]=useState(false),[confirm,setConfirm]=useState(false),[actionError,setActionError]=useState(''),[success,setSuccess]=useState('');
 const [ownRecord,setOwnRecord]=useState({key:null,bid:null,error:null});const [withdrawing,setWithdrawing]=useState(false);
 const gig=detailId===id&&currentGig?._id===id?currentGig:null;
 const owner=gig?.ownerId,ownerId=owner?._id||owner;
 const isOwner=!!user&&user._id===ownerId;
 const accepting=isGigAccepting(gig);
 const ownKey=isAuthenticated&&!isOwner&&gig?user._id+':'+id:null;
 useEffect(()=>{void fetchGigById(id).catch(()=>{});},[id,fetchGigById]);
 useEffect(()=>{
   if(!ownKey)return;
   let active=true;
   getMyBid(id).then(res=>{if(active)setOwnRecord({key:ownKey,bid:res.data,error:null});}).catch(err=>{if(active)setOwnRecord({key:ownKey,bid:null,error:err.message});});
   return()=>{active=false;};
 },[id,ownKey]);
 const myBid=ownRecord.key===ownKey?ownRecord.bid:null;
 const ownError=ownRecord.key===ownKey?ownRecord.error:null;
 const ownLoading=!!ownKey&&ownRecord.key!==ownKey;
 async function cancelListing(){setActionError('');try{await removeGig(id);navigate('/gigs');}catch(err){setActionError(err.message);setConfirm(false);}}
 async function withdraw(){setWithdrawing(true);setActionError('');try{const res=await withdrawBid(myBid._id);setOwnRecord({key:ownKey,bid:res.data,error:null});setSuccess('Your proposal has been withdrawn.');}catch(err){setActionError(err.message);void fetchGigById(id).catch(()=>{});}finally{setWithdrawing(false);}}
 if(detailLoading||detailId!==id)return <LoadingSpinner/>;
 if(!gig)return <section className="empty-panel"><span className="empty-icon"><Icon name="search" size={26}/></span><h1>Project unavailable</h1><p>{detailError||'This project could not be found.'}</p><div className="empty-actions"><Button variant="secondary" onClick={()=>void fetchGigById(id).catch(()=>{})}>Try again</Button><Link className="ui-btn ui-btn-primary" to="/gigs">Browse projects</Link></div></section>;
 return <>
 <Link className="back-link" to="/gigs"><Icon name="back" size={18}/> All projects</Link>
 <div className="detail-grid">
  <div><article className="surface detail-main"><div className="card-top"><span className="category-badge"><Icon name="briefcase" size={17}/>{gig.category||'Other'}</span><span className={'status-badge status-'+gig.status}><span/>{gig.status==='open'?(accepting?'Accepting proposals':'Deadline passed'):gig.status==='assigned'?'Assigned':'Cancelled'}</span></div><h1 className="detail-title">{gig.title}</h1><div className="detail-meta"><span><Icon name="briefcase" size={18}/>{gig.difficulty||'Intermediate'}</span><span><Icon name="calendar" size={18}/>{formatDate(gig.deadline)}</span><span><Icon name="clock" size={18}/> Posted {formatDate(gig.createdAt)}</span></div><div className="detail-section"><h2>Project brief</h2><p className="detail-description">{gig.description}</p></div><div className="detail-section"><h2>About the client</h2><div className="proposal-person"><span className="avatar avatar-large">{initials(owner?.name)}</span><div><h3>{owner?.name||'Client'}</h3><p>{owner?.totalReviews>0?owner.avgRating.toFixed(1)+' / 5 rating':'Marketplace member'}</p>{owner?._id&&<Link className="text-link" to={'/profile/'+owner._id}>View profile</Link>}</div></div></div></article>
  <div className="mt-4"><SuccessMessage message={success}/><ErrorMessage message={actionError}/></div>
  {edit&&isOwner&&gig.status==='open'&&<GigForm key={gig._id} gig={gig} onCancel={()=>setEdit(false)} onSaved={()=>{setEdit(false);setSuccess('Project updated.');void fetchGigById(id).catch(()=>{});}}/>}
  {openForm&&isAuthenticated&&!isOwner&&accepting&&!myBid&&<BidForm gigId={id} onCancel={()=>setOpenForm(false)} onSuccess={bid=>{setOwnRecord({key:ownKey,bid,error:null});setOpenForm(false);setSuccess('Proposal sent successfully. Track it in your dashboard.');}}/>}
  </div>
  <aside className="surface detail-aside"><p className="eyebrow">Project budget</p><div className="budget-value">{formatMoney(gig.budget)}</div><div className="aside-list"><div><span>Experience</span><strong>{gig.difficulty||'Intermediate'}</strong></div><div><span>Deadline</span><strong>{formatDate(gig.deadline)}</strong></div><div><span>Listing status</span><strong>{gig.status==='open'?(accepting?'Open':'Expired'):gig.status==='assigned'?'Assigned':'Cancelled'}</strong></div></div>
  <div className="aside-actions">{isOwner?<><Link to={'/gigs/'+id+'/bids'} className="ui-btn ui-btn-primary">Review proposals <Icon name="arrow" size={17}/></Link>{gig.status==='open'&&<><Button variant="secondary" onClick={()=>{setEdit(!edit);setConfirm(false);}}>Edit project</Button><Button variant="danger" onClick={()=>setConfirm(!confirm)}>Cancel listing</Button>{confirm&&<div className="confirm-box"><p>Cancel this listing? Pending proposals will be rejected, and the project history will remain.</p><div><Button variant="danger" size="small" isLoading={isLoading} onClick={cancelListing}>Confirm cancellation</Button><Button variant="secondary" size="small" onClick={()=>setConfirm(false)}>Keep listing</Button></div></div>}</>}</>:!initialized||ownLoading?<LoadingSpinner/>:!isAuthenticated&&accepting?<Link className="ui-btn ui-btn-primary" to="/login" state={{from:'/gigs/'+id}}>Sign in to submit a proposal <Icon name="arrow" size={17}/></Link>:ownError?<ErrorMessage message={ownError}/>:myBid?<><div className="notice notice-success"><div><strong>Your proposal</strong><p>{formatMoney(myBid.price)} / {myBid.status}</p></div></div>{myBid.status==='pending'&&<Button variant="secondary" isLoading={withdrawing} onClick={withdraw}>Withdraw proposal</Button>}<Link className="text-link" to="/dashboard">View your dashboard</Link></>:accepting?<Button onClick={()=>setOpenForm(!openForm)}>{openForm?'Close form':'Submit a proposal'} <Icon name="arrow" size={17}/></Button>:<p className="aside-note">This project is no longer accepting proposals.</p>}</div>
  <p className="aside-note">{isOwner?'Manage your brief and choose one freelancer from the proposals.':'Your proposal includes your price and approach. The client selects one freelancer.'}</p></aside>
 </div></>;
}
