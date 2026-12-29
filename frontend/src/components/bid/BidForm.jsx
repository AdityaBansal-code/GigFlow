import { useState } from 'react';
import useBidStore from '../../store/bidStore';
import Textarea from '../common/Textarea';
import Input from '../common/Input';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
export default function BidForm({gigId,onSuccess,onCancel}){
 const [message,setMessage]=useState(''),[price,setPrice]=useState(''),[error,setError]=useState('');
 const {createBid,isLoading}=useBidStore();
 async function submit(e){e.preventDefault();setError('');const amount=Number(price);if(!message.trim()||!Number.isFinite(amount)||amount<1||amount>1000000){setError('Add a proposal and a valid price.');return;}try{const res=await createBid(gigId,message.trim(),amount);onSuccess?.(res.data);}catch(err){setError(err.message);}}
 return <div className="surface proposal-card"><h2 className="mb-5">Write your proposal</h2><form onSubmit={submit}><ErrorMessage message={error}/><Textarea label="Your approach" name="message" value={message} onChange={e=>setMessage(e.target.value)} required maxLength={3000} rows={5} placeholder="What would you deliver, and how would you approach the project?"/><Input label="Your price (USD)" type="number" name="price" value={price} onChange={e=>setPrice(e.target.value)} required min={1} max={1000000} step="0.01" placeholder="450"/><div className="form-actions"><Button variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit" isLoading={isLoading}>Send proposal</Button></div></form></div>;
}
