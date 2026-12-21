import {BookOpen} from 'lucide-react';
export default function BookCover({src,title,large=false}:{src?:string;title:string;large?:boolean}){
 return <div className={'book-cover'+(large?' cover-large':'')}>{src?<img src={src} alt={`${title} 표지`} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/>:<BookOpen size={34}/>}</div>;
}
