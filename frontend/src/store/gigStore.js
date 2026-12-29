import { create } from 'zustand';
import { getAllGigsWithFilters,createGig,getGigById,updateGig,deleteGig } from '../services/gigService';
import { createLatestRequest } from '../utils/ui';
const listGate=createLatestRequest(),detailGate=createLatestRequest();
const useGigStore=create((set,get)=>({
 gigs:[],currentGig:null,meta:{page:1,total:0,totalPages:0},listLoading:false,listError:null,
 detailLoading:false,detailError:null,detailId:null,isLoading:false,error:null,searchQuery:'',filters:{category:'',difficulty:'',sortBy:'latest'},
 fetchGigs:search=>get().fetchGigsFiltered({search:search||''}),
 fetchGigsFiltered:async(params={})=>{
   const rid=listGate.begin();set({listLoading:true,listError:null});
   try{const response=await getAllGigsWithFilters(params);if(listGate.isCurrent(rid))set({gigs:response.data||[],meta:response.meta||{page:1,total:response.data?.length||0,totalPages:1},listLoading:false});return response;}
   catch(error){if(listGate.isCurrent(rid))set({listLoading:false,listError:error.message});throw error;}
 },
 fetchGigById:async id=>{
   const rid=detailGate.begin();set({detailLoading:true,detailError:null,detailId:id});
   try{const response=await getGigById(id);if(detailGate.isCurrent(rid))set({currentGig:response.data,detailLoading:false,detailError:null});return response;}
   catch(error){if(detailGate.isCurrent(rid))set({currentGig:null,detailError:error.message,detailLoading:false});throw error;}
 },
 createGig:async(title,description,budget,extraFields={})=>{
   set({isLoading:true,error:null});try{const response=await createGig(title,description,budget,extraFields);set({isLoading:false});return response;}catch(error){set({isLoading:false,error:error.message});throw error;}
 },
 editGig:async(id,payload)=>{
   set({isLoading:true,error:null});try{const response=await updateGig(id,payload);set(state=>({gigs:state.gigs.map(g=>g._id===id?response.data:g),currentGig:state.currentGig?._id===id?response.data:state.currentGig,isLoading:false}));return response;}catch(error){set({isLoading:false,error:error.message});throw error;}
 },
 removeGig:async id=>{
   set({isLoading:true,error:null});try{await deleteGig(id);set(state=>({gigs:state.gigs.filter(g=>g._id!==id),currentGig:state.currentGig?._id===id?null:state.currentGig,isLoading:false}));}catch(error){set({isLoading:false,error:error.message});throw error;}
 },
 updateGigStatus:(id,status)=>set(state=>({gigs:state.gigs.map(g=>g._id===id?{...g,status}:g),currentGig:state.currentGig?._id===id?{...state.currentGig,status}:state.currentGig})),
 setCurrentGig:gig=>set({currentGig:gig}),setSearchQuery:searchQuery=>set({searchQuery}),setFilters:filters=>set(state=>({filters:{...state.filters,...filters}})),
 clearError:()=>set({error:null}),
}));
export default useGigStore;
