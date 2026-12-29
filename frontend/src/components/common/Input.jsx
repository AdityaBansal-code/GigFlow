import { useId } from 'react';
export default function Input({label,type='text',name,value,onChange,error,required=false,placeholder,className='',help,...props}){
  const id=useId(); const inputId=props.id||id;
  return <div className="form-field">
    {label&&<label htmlFor={inputId}>{label}{required&&<span className="required"> *</span>}</label>}
    <input {...props} id={inputId} type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} required={required} aria-invalid={!!error} aria-describedby={error?inputId+'-error':help?inputId+'-help':undefined} className={'field-control '+className}/>
    {help&&!error&&<p className="field-help" id={inputId+'-help'}>{help}</p>}
    {error&&<p className="field-error" id={inputId+'-error'}>{error}</p>}
  </div>;
}
