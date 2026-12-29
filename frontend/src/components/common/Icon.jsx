const paths={
  search:<><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></>,
  arrow:<><path d="M4 12h15m-6-6 6 6-6 6"/></>,
  back:<path d="M20 12H5m6 6-6-6 6-6"/>,
  plus:<path d="M12 5v14M5 12h14"/>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
  sliders:<><path d="M4 7h16M4 17h16"/><circle fill="white" cx="9" cy="7" r="2"/><circle fill="white" cx="15" cy="17" r="2"/></>,
  check:<path d="m5 12 4 4L19 6"/>,
  briefcase:<><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 12h18m-11 0v2h4v-2"/></>,
  code:<><path d="m9 6-6 6 6 6m6-12 6 6-6 6M14 4l-4 16"/></>,
  design:<><circle cx="12" cy="12" r="9"/><path d="M8 15l7-7m-5 7 5-2 2-5"/></>,
  writing:<><path d="m4 20 5-1 11-11-4-4L5 15l-1 5Z"/><path d="m13 7 4 4"/></>,
  chart:<><path d="M4 20h16M7 16V9m5 7V4m5 12v-5"/></>,
  close:<path d="m6 6 12 12M18 6 6 18"/>,
  menu:<path d="M4 7h16M4 12h16M4 17h16"/>,
};
export default function Icon({name,size=20,className=''}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>{paths[name]||paths.briefcase}</svg>;
}
