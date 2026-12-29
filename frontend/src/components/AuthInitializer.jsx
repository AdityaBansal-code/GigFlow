import { useEffect } from 'react';
import useAuthStore from '../store/authStore';
import { setUnauthorizedHandler } from '../utils/apiClient';
export default function AuthInitializer(){
  const initialize=useAuthStore(state=>state.initialize);
  useEffect(()=>{setUnauthorizedHandler(useAuthStore.getState().clearSession);void initialize();return ()=>setUnauthorizedHandler(null);},[initialize]);
  return null;
}
