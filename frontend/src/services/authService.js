import apiClient from '../utils/apiClient';
import { getErrorMessage } from '../utils/errorHandler';
const call=async fn=>{try{return (await fn()).data;}catch(error){throw new Error(getErrorMessage(error));}};
export const register=(name,email,password)=>call(()=>apiClient.post('/api/auth/register',{name,email,password}));
export const login=(email,password)=>call(()=>apiClient.post('/api/auth/login',{email,password}));
// The existing real logout request is retained. Report a failure if the server
// could not clear its HttpOnly cookie rather than claiming a secure logout.
export const logout=()=>call(()=>apiClient.post('/api/auth/logout'));
export const getMe=()=>call(()=>apiClient.get('/api/auth/me'));
