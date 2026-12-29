import { create } from 'zustand';
import { createBid,getBidsByGig,hireFreelancer,withdrawBid } from '../services/bidService';
import { createLatestRequest } from '../utils/ui';
const gate=createLatestRequest();
const useBidStore=create((set)=>({
 bids:[],bidGigId:null,isLoading:false,error:null,
 fetchBidsByGig:async gigId=>{
   const id=gate.begin();set({isLoading:true,error:null,bidGigId:gigId});
   try{const res=await getBidsByGig(gigId);if(gate.isCurrent(id))set({bids:res.data||[],isLoading:false});return res;}
   catch(err){if(gate.isCurrent(id))set({isLoading:false,error:err.message,bids:[]});throw err;}
 },
 createBid:async(gigId,message,price)=>{
   set({isLoading:true,error:null});try{const res=await createBid(gigId,message,price);set({isLoading:false});return res;}
   catch(err){set({isLoading:false,error:err.message});throw err;}
 },
 hireFreelancer:async(bidId,gigId,updateGigStatus)=>{
   set({isLoading:true,error:null});try{const res=await hireFreelancer(bidId);set(state=>({bids:state.bidGigId===gigId?state.bids.map(b=>b._id===bidId?{...b,status:'hired'}:b.status==='pending'?{...b,status:'rejected'}:b):state.bids,isLoading:false}));updateGigStatus?.(gigId,'assigned');return res;}
   catch(err){set({isLoading:false,error:err.message});throw err;}
 },
 withdrawBid:async bidId=>{
   set({isLoading:true,error:null});try{const res=await withdrawBid(bidId);set(state=>({bids:state.bids.map(b=>b._id===bidId?{...b,status:'withdrawn'}:b),isLoading:false}));return res;}catch(err){set({isLoading:false,error:err.message});throw err;}
 },
 clearBids:()=>{gate.invalidate();set({bids:[],bidGigId:null,error:null,isLoading:false});},clearError:()=>set({error:null}),
}));
export default useBidStore;
