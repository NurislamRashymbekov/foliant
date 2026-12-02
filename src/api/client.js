import {storage} from '../utils/helpers.js';
import {mockRequest} from '../mocks/db.js';
const config=import.meta.env || {};
export const useMocks=config.VITE_USE_MOCKS!=='false';
const base=(config.VITE_API_URL||'http://localhost:8080/api').replace(/\/$/,'');
export async function request(path,method='GET',body){try{if(useMocks)return await mockRequest(path,method,body);const token=storage.getItem('foliant-token');const response=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body?(body instanceof FormData?body:JSON.stringify(body)):undefined});const result=await response.json().catch(()=>null);if(!response.ok)throw Object.assign(new Error(result?.message||`Ошибка ${response.status}`),{status:response.status});return result}catch(e){if(e.status===401&&!['/auth/login','/auth/forgot-password','/auth/reset-password'].includes(path)){storage.removeItem('foliant-token');storage.removeItem('foliant-user');window.dispatchEvent(new Event('foliant-expired'))}throw e}}
