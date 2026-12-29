import Icon from '../common/Icon';
const categories=[['','All categories'],['Web Dev','Web development'],['Design','Design'],['Writing','Writing'],['Marketing','Marketing'],['Data','Data'],['Other','Other']];
const levels=[['','Any experience'],['Basic','Basic'],['Intermediate','Intermediate'],['Advanced','Advanced']];
export default function GigFilters({filters,onChange,onReset,mobileOpen}){
 return <aside id="project-filters" className={mobileOpen?"filter-panel mobile-open":"filter-panel"} aria-label="Project filters">
  <div className="filter-heading"><h2><Icon name="sliders" size={18}/> Filters</h2><button type="button" className="text-link" onClick={onReset}>Reset</button></div>
  <fieldset><legend>Category</legend>{categories.map(([val,label])=><label key={val} className={'filter-option '+(filters.category===val?'selected':'')}><input type="radio" name="category" checked={filters.category===val} onChange={()=>onChange({category:val})}/><span>{label}</span></label>)}</fieldset>
  <fieldset><legend>Experience level</legend>{levels.map(([val,label])=><label key={val} className={'filter-option '+(filters.difficulty===val?'selected':'')}><input type="radio" name="difficulty" checked={filters.difficulty===val} onChange={()=>onChange({difficulty:val})}/><span>{label}</span></label>)}</fieldset>
  <div className="filter-tip"><Icon name="briefcase" size={18}/><div><strong>Have a project?</strong><p>Publish a clear brief and invite proposals.</p></div></div>
 </aside>;
}
