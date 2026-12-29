import apiClient from '../utils/apiClient';
import {getErrorMessage} from '../utils/errorHandler';
const call=async fn=>{try{return (await fn()).data;}catch(error){throw new Error(getErrorMessage(error));}};
export const createBid=(gigId,message,price)=>call(()=>apiClient.post('/api/bids',{gigId,message,price}));
export const getBidsByGig=gigId=>call(()=>apiClient.get('/api/bids/'+gigId));
export const hireFreelancer=bidId=>call(()=>apiClient.patch('/api/bids/'+bidId+'/hire'));
export const withdrawBid=bidId=>call(()=>apiClient.patch('/api/bids/'+bidId+'/withdraw'));

export const getMyBid = async gigId => {try{return (await apiClient.get('/api/bids/'+gigId+'/mine')).data;}catch(error){throw new Error(getErrorMessage(error));}};
