import {useEffect,useState} from 'react';
import {api} from '../api';
import {previewUser} from '../preview/mockData';
import type {User} from '../model';
export function useSession(previewMode=false){
 const [user,setUser]=useState<User|null>(previewMode?previewUser:null),[loading,setLoading]=useState(!previewMode);
 useEffect(()=>{if(previewMode){setUser(previewUser);setLoading(false);return;}api.me().then(setUser).catch(()=>setUser(null)).finally(()=>setLoading(false))},[previewMode]);
 return {user,setUser,loading};
}
