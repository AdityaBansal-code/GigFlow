import {Link} from 'react-router-dom';
import GigCard from './GigCard';
import SkeletonLoader from '../common/SkeletonLoader';
import ErrorMessage from '../common/ErrorMessage';
import Button from '../common/Button';
import Icon from '../common/Icon';
export default function GigList({gigs,isLoading,error,searchQuery='',retry,onReset}){
 if(isLoading)return <SkeletonLoader count={6}/>;
 if(error)return <div className="empty-panel"><span className="empty-icon"><Icon name="briefcase" size={25}/></span><h2>Projects could not load</h2><ErrorMessage message={error}/>{retry&&<Button variant="secondary" onClick={retry}>Try again</Button>}</div>;
 if(!gigs?.length)return <section className="empty-panel"><span className="empty-icon"><Icon name="search" size={26}/></span><h2>No open projects match right now.</h2><p>{searchQuery?'Try another search term or clear your filters.':'Clear your filters, or post the first one yourself.'}</p><div className="empty-actions">{onReset&&<Button variant="secondary" onClick={onReset}>Clear filters</Button>}<Link to="/gigs/new" className="ui-btn ui-btn-primary">Post a project</Link></div></section>;
 return <div className="gig-grid">{gigs.map(gig=><GigCard key={gig._id} gig={gig} searchQuery={searchQuery}/>)}</div>;
}
