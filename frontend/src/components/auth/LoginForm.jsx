import { useState } from 'react';
import { Link,useNavigate,useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import Input from '../common/Input';
import Button from '../common/Button';
import ErrorMessage from '../common/ErrorMessage';
import { safeReturnPath } from '../../utils/ui';
export default function LoginForm(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState('');
 const {loginUser,isLoading}=useAuthStore(); const navigate=useNavigate(),location=useLocation();
 const from=safeReturnPath(location.state?.from);
 async function submit(e){e.preventDefault();setError('');try{await loginUser(email,password);navigate(from,{replace:true});}catch(err){setError(err.message);}}
 return <section className="auth-layout"><div className="auth-story"><p className="eyebrow">Your next project awaits</p><h1>Welcome back.</h1><p>Pick up where you left off, manage your proposals and find the right work.</p><div className="auth-story-note"><strong>One account. Two possibilities.</strong><span>Post a project or work as a freelancer.</span></div></div><div className="surface auth-card">
 <p className="eyebrow">Your GigFlow account</p><h2>Sign in</h2>
 <ErrorMessage message={error} className="mb-4"/>
 <form onSubmit={submit}>
 <Input label="Email address" type="email" name="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/>
 <Input label="Password" type="password" name="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Your password"/>
 <Button type="submit" isLoading={isLoading} className="w-full">Sign in</Button>
 </form><p className="auth-bottom">New to GigFlow? <Link to="/register" state={{from}}>Create an account</Link></p>
 </div></section>;
}
