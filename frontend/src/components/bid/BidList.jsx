import BidCard from './BidCard';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';
import Icon from '../common/Icon';
export default function BidList({bids,isLoading,error,gigOwnerId,gigStatus,gigId,onHireSuccess,onHireError,updateGigStatus}){
 if(isLoading)return <LoadingSpinner/>;
 if(error)return <ErrorMessage message={error}/>;
 if(!bids?.length)return <div className="empty-panel"><span className="empty-icon"><Icon name="briefcase" size={26}/></span><h2>No proposals yet</h2><p>New proposals will appear here when freelancers apply.</p></div>;
 return <div>{[...bids].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(bid=><BidCard key={bid._id} bid={bid} gigOwnerId={gigOwnerId} gigStatus={gigStatus} gigId={gigId} onHireSuccess={onHireSuccess} onHireError={onHireError} updateGigStatus={updateGigStatus}/>)}</div>;
}
