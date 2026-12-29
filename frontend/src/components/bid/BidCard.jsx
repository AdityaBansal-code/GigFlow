import { useState } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import useBidStore from '../../store/bidStore';
import Button from '../common/Button';
import { formatMoney,formatDate,initials } from '../../utils/ui';
export default function BidCard({bid,gigOwnerId,gigStatus='open',gigId,onHireSuccess,onHireError,updateGigStatus}){
 const {user}=useAuthStore(); const {hireFreelancer,isLoading}=useBidStore();const [confirm,setConfirm]=useState(false);
 const canHire=user?._id===gigOwnerId&&bid.status==='pending'&&gigStatus==='open';
 async function hire(){try{await hireFreelancer(bid._id,gigId,updateGigStatus);setConfirm(false);onHireSuccess?.();}catch(error){setConfirm(false);onHireError?.(error.message);}}
 const person=bid.freelancerId;
 return <article className="surface proposal-card"><div className="proposal-top"><div className="proposal-person"><span className="avatar">{initials(person?.name)}</span><div><h3>{person?.name||'Freelancer'}</h3>{person?._id&&<Link className="text-link" to={'/profile/'+person._id}>View profile</Link>}<p>{formatDate(bid.createdAt)}</p></div></div><span className={'status-badge status-'+bid.status}><span/>{bid.status}</span></div><p className="detail-description">{bid.message}</p><div className="proposal-actions"><div className="proposal-price"><span>Proposed price</span><strong>{formatMoney(bid.price)}</strong></div>{canHire&&<Button onClick={()=>setConfirm(!confirm)} isLoading={isLoading}>Hire freelancer</Button>}</div>{confirm&&<div className="confirm-box"><p>Hire {person?.name||'this freelancer'} for {formatMoney(bid.price)}? The project will close and all other pending proposals will be rejected.</p><div><Button size="small" onClick={hire} isLoading={isLoading}>Confirm hire</Button><Button variant="secondary" size="small" onClick={()=>setConfirm(false)}>Cancel</Button></div></div>}</article>;
}
