import { Navigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LoadingSpinner from './common/LoadingSpinner';
export default function ProtectedRoute({children}){
  const {initialized,isAuthenticated}=useAuthStore();
  const location=useLocation();
  if(!initialized)return <LoadingSpinner/>;
  if(!isAuthenticated)return <Navigate to="/login" state={{from:location.pathname+location.search}} replace/>;
  return children;
}
