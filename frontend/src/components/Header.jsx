import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import useAuthStore from '../store/authStore';
import Icon from './common/Icon';
import { initials } from '../utils/ui';
export default function Header(){
  const { user,isAuthenticated,initialized,logoutUser,isLoading }=useAuthStore();
  const navigate=useNavigate(); const [error,setError]=useState('');
  const signOut=async()=>{setError('');try{await logoutUser();navigate('/gigs');}catch{setError('Sign out could not finish. Please retry.');}};
  return <header className={isAuthenticated?"site-header":"site-header guest-header"}>
    <div className="shell header-inner">
      <Link to="/gigs" className="brand" aria-label="GigFlow marketplace"><span className="brand-mark"><svg viewBox="0 0 30 30" aria-hidden="true" fill="none"><path d="M7 19L15 11l8 8M7 12l8-8 8 8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>gig<span>flow.</span></span></Link>
      <nav aria-label="Main navigation" className="main-nav">
        <NavLink to="/gigs" end>Browse work</NavLink>
        {isAuthenticated&&<NavLink to="/dashboard">Dashboard</NavLink>}
      </nav>
      <div className="header-actions">
        {!initialized?<span className="header-loading">Loading account...</span>:isAuthenticated?<>
          <Link to={'/profile/'+user._id} className="account-link" title={'View '+user.name+' profile'}><span className="avatar avatar-small">{initials(user.name)}</span><span className="account-name">{user.name.split(' ')[0]}</span></Link>
          <button type="button" className="text-link signout" onClick={signOut} disabled={isLoading}>Sign out</button>
          <Link to="/gigs/new" className="ui-btn ui-btn-primary ui-btn-small"><Icon name="plus" size={17}/> Post a project</Link>
        </>:<>
          <Link to="/login" className="text-link">Sign in</Link>
          <Link to="/register" className="ui-btn ui-btn-primary ui-btn-small">Join GigFlow <Icon name="arrow" size={16}/></Link>
        </>}
      </div>
      {error&&<p className="field-error" role="alert">{error}</p>}
    </div>
  </header>;
}
