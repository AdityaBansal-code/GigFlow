import './demo-config.js';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Gig from '../src/models/Gig.js';
import Bid from '../src/models/Bid.js';
import Review from '../src/models/Review.js';

const password = 'GigFlow-Demo-2026!';
const accounts = [
  { key:'client', name:'Maya Rao', email:'client@example.test', bio:'Product manager working with independent designers and developers.', skills:['Product strategy','Web applications'] },
  { key:'freelancer', name:'Alex Chen', email:'freelancer@example.test', bio:'Full-stack developer focused on clear interfaces and dependable APIs.', skills:['React','Node.js','MongoDB'] },
  { key:'jordan', name:'Jordan Lee', email:'jordan@example.test', bio:'Independent founder building practical digital products.', skills:['Product development'] },
  { key:'nina', name:'Nina Patel', email:'nina@example.test', bio:'Designer and researcher focused on accessible products.', skills:['Design','Accessibility'] },
];
const fixtures = [
 ['client','Build a responsive inventory dashboard','Create a mobile-friendly dashboard for an independent retailer. Include inventory alerts, a searchable product table and a clear summary of key metrics. Deliver reusable React components and documented API integration.',850,'Web Dev','Intermediate',12],
 ['jordan','Design an accessible onboarding experience','Redesign the first-time user journey for a scheduling app. Deliver a concise Figma flow, responsive screen designs and accessibility annotations, with an emphasis on keyboard navigation.',600,'Design','Intermediate',15],
 ['nina','Write a practical API integration guide','Create a developer-friendly guide for a REST API, with authentication, sample requests, error responses and a step-by-step example. The audience is developers integrating for the first time.',320,'Writing','Basic',8],
 ['jordan','Audit database queries and improve reporting','Review a small PostgreSQL reporting workload and identify slow queries. Provide a reproducible benchmark, optimized SQL and clear documentation of tradeoffs.',900,'Data','Advanced',20],
 ['client','Launch a landing page for a local coffee roaster','Build a fast, accessible landing page with product categories, story, opening hours and a contact form. Keep the design warm, editorial and lightweight.',450,'Web Dev','Basic',10],
 ['nina','Create a brand toolkit for a community project','Develop a simple brand system with a wordmark, accessible palette, type scale and reusable social and event templates.',520,'Design','Intermediate',18],
 ['jordan','Automate weekly CSV reporting','Build a reliable script that validates and aggregates weekly sales CSV files, identifies missing values and generates a simple summary with clear errors.',420,'Data','Intermediate',9],
 ['client','Improve search and filtering for a catalogue','Implement debounced search, category filters and pagination for a small product catalogue. Include clear loading and empty states and test the important edge cases.',730,'Web Dev','Intermediate',16],
 ['nina','Plan a launch campaign for an indie newsletter','Create a practical two-week launch campaign with channel ideas, audience messaging and measurable milestones. Deliver a concise calendar and creative brief.',380,'Marketing','Basic',14],
 ['jordan','Accessibility review for a web application','Review a multi-page web app for keyboard usage, forms, colour contrast and responsive behaviour. Prioritise actionable findings and provide clear implementation examples.',680,'Other','Advanced',21],
 ['client','Prototype a reusable appointment calendar','Implement a calendar view for booking appointments with accessible date navigation and conflict handling. Provide an interactive prototype and component documentation.',1100,'Web Dev','Advanced',25],
 ['nina','Edit onboarding emails for a SaaS product','Rewrite five onboarding emails in natural language with consistent tone, clear next steps and useful subject lines.',240,'Writing','Basic',7],
];
const deadline = days => new Date(Date.now()+days*86400000);
async function main(){
 await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});
 if(mongoose.connection.name!=='gigflow_demo' || !['127.0.0.1','localhost'].includes(mongoose.connection.host)) throw new Error('Refusing to seed anything except isolated demo database');
 await Promise.all([User.init(),Gig.init(),Bid.init(),Review.init()]);
 const users={};
 for(const {key,...data} of accounts){
   users[key]=await User.findOne({email:data.email})||await User.create({...data,password});
 }
 const gigs=[];
 for(const [key,title,description,budget,category,difficulty,days] of fixtures){
   const ownerId=users[key]._id;
   const gig=await Gig.findOne({ownerId,title})||await Gig.create({ownerId,title,description,budget,category,difficulty,deadline:deadline(days)});
   gigs.push(gig);
 }
 // Create intentionally useful fixture history without modifying existing proposals.
 for(const [index,key,price,message] of [[0,'freelancer',780,'I can build the dashboard with reusable data components and a clear testing plan.'],[0,'nina',820,'I can deliver an accessible interface with well-defined states.'],[1,'freelancer',550,'I can prototype and implement the responsive flow.']]){
   if(gigs[index].status==='open') await Bid.updateOne({gigId:gigs[index]._id,freelancerId:users[key]._id},{
      $setOnInsert:{message,price,status:'pending'}
   },{upsert:true});
 }
 console.log('Demo seeded: '+await Gig.countDocuments({status:'open'})+' open projects');
 console.log('Client: client@example.test / '+password);
 console.log('Freelancer: freelancer@example.test / '+password);
}
main().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());
