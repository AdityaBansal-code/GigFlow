import {useEffect} from 'react';
import {useParams,useNavigate} from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useProfileStore from '../store/profileStore';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import ReviewCard from '../components/review/ReviewCard';
import {initials} from '../utils/ui';
import './UserProfile.css';
export default function UserProfile(){
 const {userId}=useParams(),navigate=useNavigate();
 const {user:current}=useAuthStore();
 const {profile,reviews,isLoading,error,fetchProfile,fetchUserReviews}=useProfileStore();
 useEffect(()=>{if(userId)void Promise.all([fetchProfile(userId),fetchUserReviews(userId)]).catch(()=>{});},[userId,fetchProfile,fetchUserReviews]);
 if(isLoading||(!profile&&!error))return <LoadingSpinner/>;
 if(error||profile?._id!==userId)return <ErrorMessage message={error||'Profile not found'}/>;
 const own=current?._id===userId;
 return <div className="profile-container"><div className="profile-card"><div className="profile-header">{profile.profilePhoto?<img src={profile.profilePhoto} alt="" className="profile-photo"/>:<span className="avatar avatar-large">{initials(profile.name)}</span>}<div className="profile-info"><p className="eyebrow">GigFlow member</p><h1>{profile.name}</h1>{own&&<p>{current.email}</p>}{profile.avgRating>0&&<div className="profile-rating">{profile.avgRating.toFixed(1)} / 5 ({profile.totalReviews} reviews)</div>}{own&&<button type="button" className="btn btn-primary" onClick={()=>navigate('/profile/edit')}>Edit profile</button>}</div></div><div className="profile-details"><div className="detail-section"><h3>About</h3><p>{profile.bio||'No introduction added yet.'}</p></div>{!!profile.skills?.length&&<div className="detail-section"><h3>Skills</h3><div className="skills-tags">{profile.skills.map(skill=><span className="skill-tag" key={skill}>{skill}</span>)}</div></div>}{profile.portfolio&&/^https?:\/\//i.test(profile.portfolio)&&<div className="detail-section"><h3>Portfolio</h3><a href={profile.portfolio} target="_blank" rel="noopener noreferrer" className="portfolio-link">View portfolio</a></div>}</div></div><section className="reviews-section"><h2>Reviews</h2>{reviews.length?<div className="reviews-list">{reviews.map(review=><ReviewCard key={review._id} review={review}/>)}</div>:<div className="empty-panel"><p>No reviews yet.</p></div>}</section></div>;
}
