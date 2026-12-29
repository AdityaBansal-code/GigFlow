import { useId } from 'react';
export default function Textarea({label,name,value,onChange,error,required=false,placeholder,rows=4,className='',help,...props}){
  const id=useId();
  return <div className="form-field">
    {label&&<label htmlFor={id}>{label}{required&&<span className="required"> *</span>}</label>}
    <textarea {...props} id={id} name={name} rows={rows} value={value} onChange={onChange} required={required} aria-invalid={!!error} aria-describedby={error?id+'-error':help?id+'-help':undefined} placeholder={placeholder} className={'field-control '+className}/>
    {help&&!error&&<p className="field-help" id={id+'-help'}>{help}</p>}
    {error&&<p className="field-error" id={id+'-error'}>{error}</p>}
  </div>;
}
