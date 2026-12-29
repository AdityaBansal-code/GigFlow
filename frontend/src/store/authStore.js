import { create } from 'zustand';
import { register, login, logout, getMe } from '../services/authService';
import { getDashboard } from '../services/dashboardService';
import { getMyProfileStats } from '../services/profileService';
let initializing;
const signedOut = {user:null,isAuthenticated:false,dashboard:null,userStats:null};
const useAuthStore = create((set,get)=>({
  ...signedOut, initialized:false, isLoading:false, error:null,
  initialize: async () => {
    if(get().initialized) return;
    if(!initializing) initializing=(async()=>{
      // Clear obsolete script-readable JWT storage from previous versions.
      try { localStorage.removeItem('auth-storage'); } catch { /* storage may be disabled */ }
      try {
        const response=await getMe();
        set({user:response.data,isAuthenticated:true,initialized:true});
      } catch { set({...signedOut,initialized:true}); }
    })();
    return initializing;
  },
  registerUser:async(name,email,password)=>{
    set({isLoading:true,error:null});
    try {const response=await register(name,email,password);set({user:response.data.user,isAuthenticated:true,initialized:true,isLoading:false});return response;}
    catch(error){set({isLoading:false,error:error.message});throw error;}
  },
  loginUser:async(email,password)=>{
    set({isLoading:true,error:null});
    try {const response=await login(email,password);set({user:response.data.user,isAuthenticated:true,initialized:true,isLoading:false});return response;}
    catch(error){set({isLoading:false,error:error.message});throw error;}
  },
  logoutUser:async()=>{
    set({isLoading:true,error:null});
    try { await logout(); set({...signedOut,initialized:true,isLoading:false}); }
    catch(error){set({isLoading:false,error:'Could not sign out securely. Please try again.'});throw error;}
  },
  clearSession:()=>set({...signedOut,initialized:true,isLoading:false}),
  setUser:user=>set({user,isAuthenticated:!!user}),
  fetchDashboard:async()=>{
    set({isLoading:true,error:null});
    try {const response=await getDashboard();set({dashboard:response.data,isLoading:false});return response;}
    catch(error){set({isLoading:false,error:error.message});throw error;}
  },
  fetchUserStats:async()=>{
    set({isLoading:true,error:null});
    try {const response=await getMyProfileStats();set({userStats:response.data,isLoading:false});return response;}
    catch(error){set({isLoading:false,error:error.message});throw error;}
  },
  clearError:()=>set({error:null}),
}));
export default useAuthStore;
