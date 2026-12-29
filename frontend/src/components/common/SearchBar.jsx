import Icon from './Icon';
export default function SearchBar({value,onChange,placeholder='Search projects',onClear,className=''}){
 return <div className={'search-field '+className}><Icon name="search" size={21}/><input aria-label="Search projects by title" value={value} onChange={onChange} placeholder={placeholder} maxLength={100}/>{value&&<button type="button" className="icon-button" onClick={onClear} aria-label="Clear search"><Icon name="close" size={18}/></button>}</div>;
}
