import { useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useDemoCustomer } from '../context/DemoCustomerContext';
import { formatPrice } from '../data/inventory';

type AdminProduct = { id:string; name:string; slug:string; price:number; stock_quantity:number; is_active:boolean; is_featured:boolean; is_best_seller:boolean; categoryName:string };
export function AdminDashboard({onBack}:{onBack:()=>void}) {
  const {isAdmin,isLoading}=useDemoCustomer();
  const [items,setItems]=useState<AdminProduct[]>([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const load=async()=>{
    setBusy(true);
    const {data,error}=await supabase.from('products').select('id,name,slug,price,stock_quantity,is_active,is_featured,is_best_seller,categories(name)').order('name');
    if(error)setMessage(error.message);
    else setItems((data||[]).map((p:any)=>({...p,price:Number(p.price),categoryName:p.categories?.name||'Uncategorised'})));
    setBusy(false);
  };
  useEffect(()=>{if(isAdmin)void load();},[isAdmin]);
  const update=(id:string,patch:Partial<AdminProduct>)=>setItems(prev=>prev.map(p=>p.id===id?{...p,...patch}:p));
  const save=async(p:AdminProduct)=>{
    setBusy(true);setMessage('');
    const {error}=await supabase.from('products').update({price:p.price,stock_quantity:p.stock_quantity,is_active:p.is_active,is_featured:p.is_featured,is_best_seller:p.is_best_seller,updated_at:new Date().toISOString()}).eq('id',p.id);
    setMessage(error?error.message:`Saved ${p.name}`);setBusy(false);
  };
  if(isLoading)return <main className="nyx-inner-chamber min-h-[70vh] grid place-items-center text-[#ECEEF4]">Loading…</main>;
  if(!isAdmin)return <main className="nyx-inner-chamber min-h-[70vh] px-5 py-20 text-center text-[#ECEEF4]"><h1 className="font-display text-2xl">Access restricted</h1><p className="mt-3 text-sm text-[#9EA5B0]">Administrator permission is required.</p><button onClick={onBack} className="mt-6 border border-[#34363A] px-5 py-3 text-xs uppercase">Back to account</button></main>;
  return <main className="nyx-inner-chamber min-h-screen px-4 pb-20 pt-24 text-[#ECEEF4] sm:px-8 lg:px-12">
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#34363A] pb-6">
        <div><button onClick={onBack} className="mb-3 inline-flex items-center gap-2 text-xs text-[#A2ACC0]"><ArrowLeft size={14}/> Account</button><h1 className="font-display text-3xl">Store Admin</h1><p className="mt-2 text-xs text-[#9EA5B0]">Inventory and product visibility</p></div>
        <button onClick={()=>void load()} disabled={busy} className="inline-flex items-center gap-2 border border-[#34363A] px-4 py-3 text-xs uppercase disabled:opacity-50"><RefreshCw size={14}/> Refresh</button>
      </div>
      {message&&<p role="status" className="mb-5 border border-[#34363A] bg-[#111215] p-3 text-sm">{message}</p>}
      <div className="overflow-x-auto border border-[#34363A]">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="bg-[#151619] text-[10px] uppercase tracking-[0.14em] text-[#A2ACC0]"><tr><th className="p-3">Product</th><th className="p-3">Price ₹</th><th className="p-3">Stock</th><th className="p-3">Active</th><th className="p-3">Featured</th><th className="p-3">Best seller</th><th className="p-3">Action</th></tr></thead>
          <tbody className="divide-y divide-[#34363A]">{items.map(p=><tr key={p.id}>
            <td className="p-3"><p>{p.name}</p><p className="mt-1 text-[10px] text-[#858B96]">{p.categoryName} · {p.slug}</p></td>
            <td className="p-3"><input aria-label={p.name+' price'} type="number" min="0" step="1" value={p.price} onChange={e=>update(p.id,{price:Number(e.target.value)})} className="w-24 border border-[#34363A] bg-[#090909] px-2 py-2"/></td>
            <td className="p-3"><input aria-label={p.name+' stock'} type="number" min="0" step="1" value={p.stock_quantity} onChange={e=>update(p.id,{stock_quantity:Math.max(0,Number(e.target.value))})} className="w-20 border border-[#34363A] bg-[#090909] px-2 py-2"/></td>
            <td className="p-3"><input aria-label={p.name+' active'} type="checkbox" checked={p.is_active} onChange={e=>update(p.id,{is_active:e.target.checked})}/></td>
            <td className="p-3"><input aria-label={p.name+' featured'} type="checkbox" checked={p.is_featured} onChange={e=>update(p.id,{is_featured:e.target.checked})}/></td>
            <td className="p-3"><input aria-label={p.name+' best seller'} type="checkbox" checked={p.is_best_seller} onChange={e=>update(p.id,{is_best_seller:e.target.checked})}/></td>
            <td className="p-3"><button onClick={()=>void save(p)} disabled={busy} className="inline-flex items-center gap-1.5 border border-[#4A4D53] px-3 py-2 text-xs disabled:opacity-50"><Save size={13}/> Save</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-[#858B96]">Updates are saved directly to Supabase. Out-of-stock items stay visible only when active, with stock set to zero.</p>
    </div>
  </main>;
}
