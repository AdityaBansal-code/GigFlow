import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import ClientSection from '../components/dashboard/ClientSection';
import FreelancerSection from '../components/dashboard/FreelancerSection';
import '../styles/Dashboard.css';
export default function Dashboard(){
 const {user,dashboard,fetchDashboard,isLoading,error}=useAuthStore();
 useEffect(()=>{void fetchDashboard().catch(()=>{});},[fetchDashboard]);
 const refresh=()=>void fetchDashboard().catch(()=>{});
 if(!dashboard&&!error)return <LoadingSpinner/>;
 return <div className="dashboard-container">
 <div className="dashboard-header"><div><p className="eyebrow">Your workspace</p><h1>Welcome back, {user?.name?.split(' ')[0]}.</h1><p>Your project briefs, proposals and hired work in one place.</p></div><Link className="ui-btn ui-btn-primary" to="/gigs/new"><Icon name="plus" size={18}/> Post a project</Link></div>
 {error&&<><ErrorMessage message={error}/><Button variant="secondary" onClick={refresh}>Retry</Button></>}
 {dashboard&&<div className="dashboard-content">
 <div className="dashboard-stats">{[['Projects posted',dashboard.stats.postedGigsCount,'briefcase'],['Proposals sent',dashboard.stats.submittedBidsCount,'writing'],['Freelancers hired',dashboard.stats.hiredFreelancersCount,'check'],['Projects won',dashboard.stats.hiredProjectsCount,'chart']].map(([label,val,icon])=><div className="stat-card" key={label}><span className="stat-icon"><Icon name={icon}/></span><div className="stat-value">{val}</div><div className="stat-label">{label}</div></div>)}{dashboard.stats.avgRating>0&&<div className="stat-card"><span className="stat-icon">★</span><div className="stat-value">{dashboard.stats.avgRating.toFixed(1)}</div><div className="stat-label">{dashboard.stats.totalReviews} reviews</div></div>}</div>
 {isLoading&&<p className="result-count" role="status">Refreshing workspace...</p>}
 <ClientSection data={dashboard.asClient} onRefresh={refresh}/>
 <FreelancerSection data={dashboard.asFreelancer} onRefresh={refresh}/>
 </div>}
 </div>;
}
