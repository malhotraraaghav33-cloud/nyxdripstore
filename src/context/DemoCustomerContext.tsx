import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { CustomerProfile, DemoOrderReceipt, RewardLedgerEntry, SavedAddress } from '../types/store';

interface CustomerContextValue {
  isSignedIn: boolean; isLoading: boolean; isAdmin: boolean; profile: CustomerProfile;
  addresses: SavedAddress[]; orders: DemoOrderReceipt[]; rewardBalance: number; rewardLedger: RewardLedgerEntry[];
  referralCount: number; newsletterEmail: string | null;
  signInDemo: (email: string, password: string) => Promise<void>;
  registerDemo: (fullName: string, email: string, phone: string, password: string) => Promise<void>;
  signOutDemo: () => Promise<void>;
  updateProfile: (updates: Partial<Pick<CustomerProfile, 'fullName' | 'phone'>>) => Promise<void>;
  addAddress: (address: Omit<SavedAddress, 'id'>) => Promise<void>;
  updateAddress: (id: string, address: Omit<SavedAddress, 'id'>) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>; setDefaultAddress: (id: string) => Promise<void>;
  recordDemoOrder: (order: DemoOrderReceipt) => void;
  redeemSampleReward: (amount: number, label: string) => { ok: boolean; message: string };
  subscribeNewsletter: (email: string) => void;
}
const emptyProfile: CustomerProfile = { fullName: '', email: '', phone: '', memberSince: '', tierLabel: 'Member', referralCode: '' };
const CustomerContext = createContext<CustomerContextValue | null>(null);
function toAddress(row: any): SavedAddress {
  return { id: row.id, label: row.label || 'Address', fullName: row.full_name, phone: row.phone, address: [row.address_line1,row.address_line2].filter(Boolean).join(', '), city: row.city, postalCode: row.postal_code, country: row.country || 'India', isDefault: !!row.is_default };
}
function fromAddress(a: Omit<SavedAddress,'id'>) {
  return { label:a.label,full_name:a.fullName,phone:a.phone,address_line1:a.address,city:a.city,postal_code:a.postalCode,country:a.country||'India',is_default:a.isDefault };
}
export function DemoCustomerProvider({ children }: { children: ReactNode }) {
  const [user,setUser]=useState<User|null>(null); const [isLoading,setIsLoading]=useState(true);
  const [profile,setProfile]=useState<CustomerProfile>(emptyProfile); const [addresses,setAddresses]=useState<SavedAddress[]>([]);
  const [orders,setOrders]=useState<DemoOrderReceipt[]>([]); const [newsletterEmail,setNewsletterEmail]=useState<string|null>(null);
  const isAdmin=user?.app_metadata?.role==='admin';
  const loadAccount=useCallback(async(activeUser:User)=>{
    const [pr,ar,or]=await Promise.all([
      supabase.from('profiles').select('full_name,phone,created_at').eq('id',activeUser.id).maybeSingle(),
      supabase.from('addresses').select('*').eq('user_id',activeUser.id).order('is_default',{ascending:false}).order('created_at',{ascending:false}),
      supabase.from('orders').select('id,order_number,status,payment_method,subtotal,shipping_fee,total,shipping_address,created_at,order_items(product_name,product_image,unit_price,quantity,line_total)').eq('user_id',activeUser.id).order('created_at',{ascending:false}),
    ]);
    const row=pr.data; const name=row?.full_name||String(activeUser.user_metadata?.full_name||activeUser.email?.split('@')[0]||'NYXDRIP Member');
    setProfile({fullName:name,email:activeUser.email||'',phone:row?.phone||String(activeUser.user_metadata?.phone||''),memberSince:row?.created_at?new Date(row.created_at).toLocaleDateString('en-IN',{month:'long',year:'numeric'}):'',tierLabel:'Member',referralCode:''});
    setAddresses((ar.data||[]).map(toAddress));
    setOrders((or.data||[]).map((o:any)=>{
      const a=o.shipping_address||{}; const st=String(o.status||'pending');
      const status:DemoOrderReceipt['status']=st==='delivered'?'Delivered':st==='shipped'?'In Transit':'Preparing Shipment';
      return {orderRef:o.order_number,placedAt:new Date(o.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}),status,trackingNumber:'',fullName:a.full_name||name,email:activeUser.email||'',phone:a.phone||'',address:a.address_line1||'',city:a.city||'',postalCode:a.postal_code||'',country:a.country||'India',paymentMethod:o.payment_method==='card'?'credit-card':'upi',shippingTier:'standard',subtotal:Number(o.subtotal),couponDiscount:0,referralDiscount:0,shipping:Number(o.shipping_fee),total:Number(o.total),trackingSteps:[{label:'Order placed',date:new Date(o.created_at).toLocaleDateString('en-IN'),completed:true}],items:(o.order_items||[]).map((it:any)=>({productId:'',name:it.product_name,sku:'',variant:'One Size',quantity:it.quantity,unitPrice:Number(it.unit_price),lineTotal:Number(it.line_total),image:it.product_image||''}))};
    }));
  },[]);
  useEffect(()=>{
    let alive=true;
    supabase.auth.getSession().then(async({data})=>{if(!alive)return;const next=data.session?.user||null;setUser(next);if(next)await loadAccount(next);if(alive)setIsLoading(false);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{const next=session?.user||null;setUser(next);if(next)queueMicrotask(()=>void loadAccount(next));else{setProfile(emptyProfile);setAddresses([]);setOrders([]);}});
    return()=>{alive=false;subscription.unsubscribe();};
  },[loadAccount]);
  const signInDemo=useCallback(async(email:string,password:string)=>{const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;if(!data.user||!data.session)throw new Error('No active registered account was found. Please register first, verify your email if required, then sign in.');},[]);
  const registerDemo=useCallback(async(fullName:string,email:string,phone:string,password:string)=>{const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:fullName.trim(),phone:phone.trim()}}});if(error)throw error;if(data.user&&!data.session)throw new Error('Account created. Verify your email, then sign in.');},[]);
  const signOutDemo=useCallback(async()=>{const {error}=await supabase.auth.signOut();if(error)throw error;},[]);
  const updateProfile=useCallback(async(updates:Partial<Pick<CustomerProfile,'fullName'|'phone'>>)=>{if(!user)throw new Error('Please sign in first.');const {error}=await supabase.from('profiles').upsert({id:user.id,full_name:updates.fullName??profile.fullName,phone:updates.phone??profile.phone,updated_at:new Date().toISOString()});if(error)throw error;setProfile(p=>({...p,...updates}));},[user,profile]);
  const addAddress=useCallback(async(a:Omit<SavedAddress,'id'>)=>{if(!user)throw new Error('Please sign in first.');if(a.isDefault){const {error}=await supabase.from('addresses').update({is_default:false}).eq('user_id',user.id);if(error)throw error;}const {data,error}=await supabase.from('addresses').insert({...fromAddress(a),user_id:user.id}).select('*').single();if(error)throw error;setAddresses(p=>[toAddress(data),...p.map(x=>a.isDefault?{...x,isDefault:false}:x)]);},[user]);
  const updateAddress=useCallback(async(id:string,a:Omit<SavedAddress,'id'>)=>{if(!user)throw new Error('Please sign in first.');if(a.isDefault){const {error}=await supabase.from('addresses').update({is_default:false}).eq('user_id',user.id);if(error)throw error;}const {data,error}=await supabase.from('addresses').update(fromAddress(a)).eq('id',id).eq('user_id',user.id).select('*').single();if(error)throw error;setAddresses(p=>p.map(x=>x.id===id?toAddress(data):a.isDefault?{...x,isDefault:false}:x));},[user]);
  const deleteAddress=useCallback(async(id:string)=>{if(!user)throw new Error('Please sign in first.');const {error}=await supabase.from('addresses').delete().eq('id',id).eq('user_id',user.id);if(error)throw error;setAddresses(p=>p.filter(x=>x.id!==id));},[user]);
  const setDefaultAddress=useCallback(async(id:string)=>{if(!user)throw new Error('Please sign in first.');const {error:clearErr}=await supabase.from('addresses').update({is_default:false}).eq('user_id',user.id);if(clearErr)throw clearErr;const {error}=await supabase.from('addresses').update({is_default:true}).eq('id',id).eq('user_id',user.id);if(error)throw error;setAddresses(p=>p.map(x=>({...x,isDefault:x.id===id})));},[user]);
  const redeemSampleReward=useCallback(()=>({ok:false,message:'Reward wallet is not enabled yet.'}),[]);
  const subscribeNewsletter=useCallback((email:string)=>setNewsletterEmail(email.trim()),[]);
  const value=useMemo<CustomerContextValue>(()=>({isSignedIn:!!user,isLoading,isAdmin,profile,addresses,orders,rewardBalance:0,rewardLedger:[],referralCount:0,newsletterEmail,signInDemo,registerDemo,signOutDemo,updateProfile,addAddress,updateAddress,deleteAddress,setDefaultAddress,recordDemoOrder:()=>{},redeemSampleReward,subscribeNewsletter}),[user,isLoading,isAdmin,profile,addresses,orders,newsletterEmail,signInDemo,registerDemo,signOutDemo,updateProfile,addAddress,updateAddress,deleteAddress,setDefaultAddress,redeemSampleReward,subscribeNewsletter]);
  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}
export function useDemoCustomer():CustomerContextValue{const ctx=useContext(CustomerContext);if(!ctx)throw new Error('useDemoCustomer must be used within DemoCustomerProvider');return ctx;}
