import Icon from './Icon';
export default function SuccessMessage({message,className=''}){return message?<div role="status" className={'notice notice-success '+className}><Icon name="check" size={18}/><p>{message}</p></div>:null;}
