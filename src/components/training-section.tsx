'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Modal from './modal';
import { api, errorMessage } from '../lib/client-api';
import { modalities, formats, money, type Catalog } from '../lib/types';
const descriptions = ['Fundamentos de socos, guarda, defesa e movimentação.','Técnicas de punhos, chutes, joelhos e cotovelos.','Integração entre luta em pé, quedas e combate no solo.'];
export default function TrainingSection() {
  const [open,setOpen]=useState(false),[modality,setModality]=useState('Boxe'),[format,setFormat]=useState('Individual');
  const [catalog,setCatalog]=useState<Catalog>({plans:[],videos:[]}),[planId,setPlanId]=useState('');
  const [status,setStatus]=useState(''),[loading,setLoading]=useState(false),[success,setSuccess]=useState(false),[sending,setSending]=useState(false);
  useEffect(()=>{if(!open)return;let active=true;setLoading(true);api<Catalog>('/api/catalog').then(c=>{if(active)setCatalog(c);}).catch(e=>{if(active)setStatus(errorMessage(e));}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[open]);
  const available=catalog.plans.filter(p=>p.modality===modality&&p.format===format),plan=available.find(p=>p.id===planId);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=e.currentTarget;const values=Object.fromEntries(new FormData(form));setSending(true);setStatus('Enviando…');
    try{await api('/api/inquiries',{method:'POST',body:JSON.stringify({...values,modality,format,plan_id:planId,consent:values.consent==='on'})});form.reset();setSuccess(true);setStatus('');}catch(e){setStatus(errorMessage(e));}finally{setSending(false);}
  }
  return <><section className="section classes" id="aulas"><div className="section-heading"><div><p className="eyebrow blue">03 / AULAS COM JOÃO FELIPE</p><h2>Aprenda com quem luta.</h2></div><p className="classes-intro">Três modalidades.<br/>O mesmo compromisso com a técnica.</p></div><div className="class-grid">{modalities.map((m,index)=><article key={m}><span className="class-number">0{index+1} /</span><h3>{m}</h3><p>{descriptions[index]}</p><button type="button" className="class-open" aria-haspopup="dialog" onClick={()=>{setModality(m);setPlanId('');setStatus('');setSuccess(false);setOpen(true);}}>PLANOS E HORÁRIOS <span>↗</span></button></article>)}</div><p className="data-note">Escolha a modalidade para consultar planos e horários ou deixar seu interesse com o professor.</p></section>
    <Modal title="Encontre seu treino." open={open} onClose={()=>setOpen(false)}><p className="dialog-intro">Consulte as opções e envie seu interesse. O professor confirma disponibilidade e condições com você.</p>
      {success?<div role="status"><h3>Interesse registrado.</h3><p>O responsável recebeu sua solicitação no painel. Aguarde o contato para confirmar os detalhes.</p><button type="button" className="button white" onClick={()=>setOpen(false)}>CONCLUIR</button></div>:<form onSubmit={submit}>
        <p className="data-note" role="status">{loading?'Carregando planos…':available.length?'Escolha um plano ou envie uma consulta livre.':'Ainda não há planos publicados para esta combinação. Envie seu interesse para consultar horários e valores.'}</p>
        <div className="form-grid"><label>Modalidade<select value={modality} onChange={e=>{setModality(e.target.value);setPlanId('');}}>{modalities.map(m=><option key={m}>{m}</option>)}</select></label><label>Formato de interesse<select value={format} onChange={e=>{setFormat(e.target.value);setPlanId('');}}>{formats.map(f=><option key={f}>{f}</option>)}</select></label></div>
        <label>Plano<select value={planId} onChange={e=>setPlanId(e.target.value)}><option value="">Quero consultar as opções</option>{available.map(p=><option key={p.id} value={p.id}>{p.title} — {money(p)}</option>)}</select></label><div className="plan-preview">{plan?<><strong>{plan.title}</strong><p>{money(plan)}</p><p>{plan.frequency}<br/>{plan.schedule}<br/>{plan.location}</p></>:<p>Horários, plano e valor serão confirmados pelo professor.</p>}</div>
        <div className="form-grid"><label>Seu nome<input name="name" required maxLength={100} autoComplete="name"/></label><label>Telefone com DDD ou e-mail<input name="contact" required maxLength={150} placeholder="Como podemos falar com você?"/></label></div>
        <label>Quando você prefere treinar?<input name="preferred_schedule" required maxLength={300} placeholder="Ex.: segunda e quarta, depois das 18h"/></label><label>Objetivo ou observações <span className="optional">(opcional)</span><textarea name="goal" maxLength={500} rows={3}/></label>
        <label className="consent"><input type="checkbox" name="consent" required/>Autorizo o uso dos dados acima pelo responsável pelo site para responder à minha solicitação.</label><p className="data-note">Esta solicitação não é uma matrícula, reserva ou cobrança. Seus dados ficam restritos ao responsável pelo site.</p><p role="status" className="form-status">{status}</p><button type="submit" disabled={sending||loading} className="button red">ENVIAR INTERESSE ↗</button>
      </form>}
    </Modal>
  </>;
}
