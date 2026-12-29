import apiClient from '../utils/apiClient';
import { getErrorMessage } from '../utils/errorHandler';
const call=async fn=>{try{return (await fn()).data;}catch(error){throw new Error(getErrorMessage(error));}};
export const getAllGigs=search=>getAllGigsWithFilters({search});
export const getAllGigsWithFilters=({search='',category='',difficulty='',sortBy='latest',page=1,limit=12}={})=>
  call(()=>apiClient.get('/api/gigs',{params:{...(search&&{search}),...(category&&{category}),...(difficulty&&{difficulty}),sortBy:sortBy||'latest',page,limit}}));
export const createGig=(title,description,budget,extraFields={})=>call(()=>apiClient.post('/api/gigs',{title,description,budget,...extraFields}));
export const getGigById=id=>call(()=>apiClient.get('/api/gigs/'+id));
export const updateGig=(id,payload)=>call(()=>apiClient.patch('/api/gigs/'+id,payload));
export const deleteGig=id=>call(()=>apiClient.delete('/api/gigs/'+id));
