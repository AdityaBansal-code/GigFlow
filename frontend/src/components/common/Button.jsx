export default function Button({children,variant='primary',size='medium',isLoading=false,disabled=false,type='button',onClick,className='',...props}){
  return <button type={type} onClick={onClick} disabled={disabled||isLoading} aria-busy={isLoading||undefined} className={'ui-btn ui-btn-'+variant+' ui-btn-'+size+' '+className} {...props}>
    {isLoading?<><span className="mini-spinner" aria-hidden="true"/>Working...</>:children}
  </button>;
}
