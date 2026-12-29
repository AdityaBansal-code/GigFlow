import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LoadingSpinner from './common/LoadingSpinner';
import { safeReturnPath } from '../utils/ui';
export default function PublicRoute({children}){
  const {initialized,isAuthenticated}=useAuthStore();
  const location=useLocation();
  if(!initialized)return <LoadingSpinner/>;
  if(isAuthenticated)return <Navigate to={safeReturnPath(location.state?.from)} replace/>;
  return children;
}
