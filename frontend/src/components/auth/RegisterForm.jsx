import { useState } from 'react';
import { Link,useNavigate,useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import Input from '../common/Input';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import { safeReturnPath } from '../../utils/ui';
export default function RegisterForm(){
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[error,setError]=useState('');
 const {registerUser,isLoading}=useAuthStore();const navigate=useNavigate(),location=useLocation(); const from=safeReturnPath(location.state?.from);
 async function submit(e){e.preventDefault();setError('');if(password!==confirmPassword){setError('Passwords do not match');return;}try{await registerUser(name,email,password);navigate(from,{replace:true});}catch(err){setError(err.message);}}
 return <section className="auth-layout"><div className="auth-story"><p className="eyebrow">Make good work happen</p><h1>Find your people.</h1><p>Join a marketplace made for clear briefs, thoughtful proposals and meaningful projects.</p><div className="auth-story-note"><strong>One account. Two possibilities.</strong><span>Post a project or work as a freelancer.</span></div></div><div className="surface auth-card">
 <p className="eyebrow">Get started</p><h2>Create an account</h2><ErrorMessage message={error} className="mb-4"/>
 <form onSubmit={submit}>
 <Input label="Full name" name="name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={100} required placeholder="Your name"/>
 <Input label="Email address" type="email" name="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/>
 <Input label="Password" type="password" name="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} help="At least 8 characters"/>
 <Input label="Confirm password" type="password" name="confirmPassword" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required/>
 <Button type="submit" isLoading={isLoading} className="w-full">Create account</Button>
 </form><p className="auth-bottom">Already a member? <Link to="/login" state={{from}}>Sign in</Link></p></div></section>;
}
