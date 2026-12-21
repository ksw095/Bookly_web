import {useCallback,useEffect,useState} from 'react';
import type {Book} from '../model';
import {api} from '../api';
import {getMockBooks} from '../preview/mockData';
export function useBooks(enabled:boolean,previewMode=false){
 const [books,setBooks]=useState<Book[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const refresh=useCallback(async()=>{if(!enabled)return;if(previewMode){setBooks(getMockBooks());setError('');setLoading(false);return;}setLoading(true);setError('');try{setBooks(await api.books())}catch(e){setError((e as Error).message)}finally{setLoading(false)}},[enabled,previewMode]);
 useEffect(()=>{void refresh();if(!enabled)setBooks([])},[refresh,enabled]);
 return {books,loading,error,refresh};
}
