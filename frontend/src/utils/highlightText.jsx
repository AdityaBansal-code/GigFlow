import { searchSegments } from './ui';
export const highlightText = (text, searchQuery) => searchSegments(text, searchQuery).map((segment,index) =>
  segment.match ? <mark className="search-highlight" key={index}>{segment.text}</mark> : <span key={index}>{segment.text}</span>
);
