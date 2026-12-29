import { useEffect,useRef,useState } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import useGigStore from '../store/gigStore';
import useAuthStore from '../store/authStore';
import GigList from '../components/gig/GigList';
import GigFilters from '../components/gig/GigFilters';
import SearchBar from '../components/common/SearchBar';
import Button from '../components/common/Button';
import Icon from '../components/common/Icon';
import { useDebounce } from '../hooks/useDebounce';

const PAGE_SIZE = 6;

export default function Gigs(){
  const [params,setParams]=useSearchParams();
  const [filtersOpen,setFiltersOpen]=useState(false);
  const resultsStart=useRef(null);
  const {gigs,meta,listLoading,listError,fetchGigsFiltered}=useGigStore();
  const isAuthenticated=useAuthStore(s=>s.isAuthenticated);
  const search=params.get('search')||'';
  const debounced=useDebounce(search,350);
  const category=params.get('category')||'',difficulty=params.get('difficulty')||'',sortBy=params.get('sortBy')||'latest';
  const activeFilters=Number(Boolean(category))+Number(Boolean(difficulty));
  const page=Math.max(1,Math.min(1000,Math.floor(Number(params.get('page'))||1)));
  const fetchData=()=>fetchGigsFiltered({search:debounced,category,difficulty,sortBy,page,limit:PAGE_SIZE}).catch(()=>{});
  useEffect(()=>{void fetchGigsFiltered({search:debounced,category,difficulty,sortBy,page,limit:PAGE_SIZE}).catch(()=>{});},[debounced,category,difficulty,sortBy,page,fetchGigsFiltered]);
  function change(values){const next=new URLSearchParams(params);for(const [key,value] of Object.entries(values)){if(!value||value==='latest')next.delete(key);else next.set(key,String(value));}if(!Object.hasOwn(values,'page'))next.delete('page');setParams(next,{replace:true});}
  function changePage(nextPage){
    change({page:nextPage});
    resultsStart.current?.focus({preventScroll:true});
    resultsStart.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  const reset=()=>setParams({}, {replace:true});
  const postTarget=isAuthenticated?'/gigs/new':'/login';
  const postState=isAuthenticated?undefined:{from:'/gigs/new'};
  return <>
    <section className="market-hero">
      <div><p className="eyebrow">Freelance marketplace</p><h1>Good work starts with <em>the right people.</em></h1><p>Browse clear project briefs, send a proposal, or find a freelancer.</p><div className="hero-actions"><a href="#marketplace" className="ui-btn ui-btn-primary">Find a project <Icon name="arrow" size={17}/></a><Link to={postTarget} state={postState} className="ui-btn ui-btn-secondary"><Icon name="plus" size={17}/> Post a project</Link></div></div>
      <div className="hero-guide"><div className="guide-heading"><h2>From brief to collaboration</h2></div>{[['01','Publish a clear brief','Set a budget, category and deadline.'],['02','Send thoughtful proposals','Freelancers share their price and approach.'],['03','Choose the right match','The client hires one freelancer.']].map(([n,title,desc])=><div className="guide-step" key={n}><span className="guide-number">{n}</span><div><strong>{title}</strong><small>{desc}</small></div></div>)}</div>
    </section>
    <section id="marketplace" aria-labelledby="market-title">
      <div className="market-title"><div><h2 id="market-title">Explore open projects</h2></div></div>
      <div className="market-toolbar"><SearchBar value={search} onChange={e=>change({search:e.target.value})} onClear={()=>change({search:''})} placeholder="Search by project title..."/><button type="button" className="mobile-filter-toggle" aria-expanded={filtersOpen} aria-controls="project-filters" onClick={()=>setFiltersOpen(v=>!v)}><Icon name="sliders" size={17}/> Filters{activeFilters>0&&<span className="filter-count">{activeFilters}</span>}</button><select className="sort-select" aria-label="Sort projects" value={sortBy} onChange={e=>change({sortBy:e.target.value})}><option value="latest">Newest first</option><option value="budgetAsc">Budget: low to high</option><option value="budgetDesc">Budget: high to low</option><option value="deadlineAsc">Deadline: soonest</option></select></div>
      <div className="market-grid"><GigFilters mobileOpen={filtersOpen} filters={{category,difficulty}} onChange={change} onReset={reset}/>
        <div><div ref={resultsStart} tabIndex={-1} className="result-count" style={{scrollMarginTop:88}} aria-live="polite">{listLoading?'Finding projects...':listError?'Projects unavailable':meta.total+' '+(meta.total===1?'project':'projects')+' found'}</div><GigList gigs={gigs} isLoading={listLoading} error={listError} searchQuery={search} retry={fetchData} onReset={reset}/>
        {!listLoading&&!listError&&meta.totalPages>1&&<nav className="pagination" aria-label="Results pages"><Button variant="secondary" size="small" disabled={page<=1} onClick={()=>changePage(page-1)}>Previous</Button><span>Page {page} of {meta.totalPages}</span><Button variant="secondary" size="small" disabled={page>=meta.totalPages} onClick={()=>changePage(page+1)}>Next</Button></nav>}</div>
      </div>
    </section>
  </>;
}
