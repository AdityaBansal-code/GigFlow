import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import useGigStore from '../store/gigStore';
import useAuthStore from '../store/authStore';
import useBidStore from '../store/bidStore';
import BidList from '../components/bid/BidList';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import SuccessMessage from '../components/common/SuccessMessage';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import { isGigAccepting } from '../utils/ui';
export default function ViewBids(){const {id}=useParams();return <ViewBidsScreen key={id} id={id}/>;}
function ViewBidsScreen({id}){
 const {currentGig,detailId,detailLoading,detailError,fetchGigById,updateGigStatus}=useGigStore();
 const {user}=useAuthStore();
 const {bids,bidGigId,isLoading,error,fetchBidsByGig,clearError}=useBidStore();
 const [success,setSuccess]=useState(''),[actionError,setActionError]=useState('');
 const gig=detailId===id&&currentGig?._id===id?currentGig:null;
 const ownerId=gig?.ownerId?._id||gig?.ownerId;const isOwner=!!gig&&user?._id===ownerId;
 useEffect(()=>{void fetchGigById(id).catch(()=>{});},[id,fetchGigById]);
 useEffect(()=>{if(isOwner)void fetchBidsByGig(id).catch(()=>{});},[id,isOwner,fetchBidsByGig]);
 const refresh=()=>{void fetchGigById(id).catch(()=>{});void fetchBidsByGig(id).catch(()=>{});};
 if(detailLoading||detailId!==id)return <LoadingSpinner/>;
 if(!gig||!isOwner)return <section className="empty-panel"><h1>Proposals unavailable</h1><p>{detailError||'Only the project owner can review its proposals.'}</p><Link className="ui-btn ui-btn-primary" to="/gigs">Browse projects</Link></section>;
 return <div className="form-shell"><Link to={'/gigs/'+id} className="back-link"><Icon name="back" size={18}/> Back to project</Link><div className="page-heading"><p className="eyebrow">Client workspace</p><h1>Proposals for {gig.title}</h1><p>Review prices and approaches before selecting a freelancer.</p></div><SuccessMessage message={success}/><ErrorMessage message={actionError}/>{error&&<Button variant="secondary" onClick={refresh}>Refresh proposals</Button>}
 <BidList bids={bidGigId===id?bids:[]} isLoading={isLoading||bidGigId!==id} error={actionError?null:error} gigOwnerId={ownerId} gigStatus={isGigAccepting(gig)?'open':'closed'} gigId={id} updateGigStatus={updateGigStatus} onHireSuccess={()=>{clearError();setActionError('');setSuccess('Freelancer hired successfully. Other pending proposals have been rejected.');refresh();}} onHireError={message=>{setSuccess('');setActionError(message);refresh();}}/>
 </div>;
}
