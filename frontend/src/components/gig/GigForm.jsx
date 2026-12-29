import { useState } from 'react';
import { useNavigate,Link } from 'react-router-dom';
import useGigStore from '../../store/gigStore';
import Input from '../common/Input';
import Textarea from '../common/Textarea';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import Icon from '../common/Icon';
const cats=['Web Dev','Design','Writing','Marketing','Data','Other'];
const levels=['Basic','Intermediate','Advanced'];
const initial=gig=>({title:gig?.title||'',description:gig?.description||'',budget:gig?.budget??'',category:gig?.category||'Web Dev',difficulty:gig?.difficulty||'Intermediate',deadline:gig?.deadline?new Date(gig.deadline).toISOString().slice(0,10):''});
export default function GigForm({gig,onCancel,onSaved}){
 const [data,setData]=useState(()=>initial(gig));const [error,setError]=useState('');
 const {createGig,editGig,isLoading}=useGigStore();const navigate=useNavigate();
 const change=e=>setData(prev=>({...prev,[e.target.name]:e.target.value}));
 async function submit(e){
   e.preventDefault();setError('');
   const budget=Number(data.budget);
   if(data.title.trim().length<3||data.description.trim().length<10||!Number.isFinite(budget)||budget<1||budget>1000000){setError('Add a title, a useful description and a budget between $1 and $1,000,000.');return;}
   const extra={category:data.category,difficulty:data.difficulty,deadline:data.deadline?new Date(data.deadline+'T23:59:59').toISOString():null};
   try{
     const result=gig?await editGig(gig._id,{title:data.title.trim(),description:data.description.trim(),budget,...extra}):await createGig(data.title.trim(),data.description.trim(),budget,extra);
     if(onSaved)onSaved(result.data);else navigate('/gigs/'+result.data._id);
   }catch(err){setError(err.message);}
 }
 return <section className={gig?'surface form-surface':'form-shell'}>{!gig&&<><Link to="/gigs" className="back-link"><Icon name="back" size={17}/> Back to projects</Link><div className="page-heading"><p className="eyebrow">Client workspace</p><h1>Post a project</h1><p>A clear brief helps freelancers send more useful proposals.</p></div></>}
 <form className={gig?'':'surface form-surface'} onSubmit={submit}><h2>{gig?'Edit project brief':'Project details'}</h2><ErrorMessage message={error}/>
 <Input label="Project title" name="title" value={data.title} onChange={change} minLength={3} maxLength={120} required placeholder="e.g. Build a responsive analytics dashboard"/>
 <Textarea label="What do you need done?" name="description" rows={6} minLength={10} maxLength={3000} value={data.description} onChange={change} required help="Describe deliverables, expectations and any relevant context." placeholder="The work, scope and what success looks like..."/>
 <div className="form-row"><Input label="Project budget (USD)" type="number" name="budget" value={data.budget} onChange={change} required min={1} max={1000000} step="0.01" placeholder="500"/><Input label="Target deadline (optional)" type="date" name="deadline" value={data.deadline} onChange={change}/></div>
 <div className="form-row"><div className="form-field"><label htmlFor="project-category">Category</label><select className="field-control" id="project-category" name="category" value={data.category} onChange={change}>{cats.map(c=><option key={c}>{c}</option>)}</select></div><div className="form-field"><label htmlFor="project-difficulty">Experience level</label><select className="field-control" id="project-difficulty" name="difficulty" value={data.difficulty} onChange={change}>{levels.map(l=><option key={l}>{l}</option>)}</select></div></div>
 <div className="form-actions"><Button variant="secondary" onClick={onCancel||(()=>navigate('/gigs'))}>Cancel</Button><Button type="submit" isLoading={isLoading}>{gig?'Save changes':'Publish project'} <Icon name="arrow" size={16}/></Button></div>
 </form></section>;
}
