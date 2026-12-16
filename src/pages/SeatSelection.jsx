import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, RefreshCw, Ticket } from 'lucide-react'
import { apiError, theaterApi } from '../services/api'
import { completeBooking, findBookingCustomer, readBookingCustomer } from '../services/booking'

function Notice({ children }) { return children ? <div className="notice" role="status">{children}</div> : null }

function makeRows(seats){
  const rows=new Map()
  for(const seat of seats){
    const match=String(seat.seatno||'').match(/^([a-z]+)[\s_-]*(\d+)$/i)
    const label=match?match[1].toUpperCase():'Seats'
    if(!rows.has(label))rows.set(label,[])
    rows.get(label).push({...seat,number:match?Number(match[2]):null})
  }
  return [...rows.entries()].sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).map(([label,rowSeats])=>({label,seats:rowSeats.sort((a,b)=>a.number!=null&&b.number!=null?a.number-b.number:String(a.seatno).localeCompare(String(b.seatno),undefined,{numeric:true}))}))
}

function showPrice(show){const value=Number(show?.price);return Number.isFinite(value)&&value>0?value:null}

export default function SeatSelection(){
  const {showId}=useParams()
  const location=useLocation()
  const {state}=location
  const navigate=useNavigate()
  const initialShow=state?.show&&String(state.show.id)===String(showId)?state.show:null
  const [show,setShow]=useState(initialShow)
  const [seatState,setSeatState]=useState({key:'',seats:[],error:'',warning:''})
  const [refreshCount,setRefreshCount]=useState(0)
  const [selectedByShow,setSelectedByShow]=useState({})
  const [busy,setBusy]=useState(false)
  const [actionError,setActionError]=useState('')
  const dataKey=`${showId}:${refreshCount}`
  const activeShow=show&&String(show.id)===String(showId)?show:null
  const loading=seatState.key!==dataKey
  const layout=useMemo(()=>loading?[]:seatState.seats,[loading,seatState.seats])
  const loadError=loading?'':seatState.error
  const selected=selectedByShow[showId]||[]
  const rows=useMemo(()=>makeRows(layout),[layout])
  const categories=useMemo(()=>[...new Set(layout.map(seat=>seat.category).filter(Boolean))],[layout])
  const price=showPrice(activeShow)
  const total=price==null?null:price*selected.length

  useEffect(()=>{
    if(activeShow)return
    let active=true
    theaterApi.showById(showId).then(result=>{if(active)setShow(result)}).catch(error=>{if(active)setActionError(apiError(error))})
    return()=>{active=false}
  },[activeShow,showId])

  useEffect(()=>{
    let active=true
    let timer
    const refreshSeats=async()=>{
      try{
        const [seats,locked]=await Promise.all([theaterApi.seatLayout(showId),theaterApi.lockedSeats(showId)])
        if(!active)return
        const held=new Set((Array.isArray(locked)?locked:[]).map(seat=>String(seat).trim().toUpperCase()))
        const normalized=(Array.isArray(seats)?seats:[]).map(seat=>{
          const seatNo=String(seat.seatno||'').trim()
          const backendStatus=String(seat.status||'').trim().toUpperCase()
          const status=backendStatus==='BOOKED'?'BOOKED':held.has(seatNo.toUpperCase())?'LOCKED':backendStatus==='AVAILABLE'?'AVAILABLE':'UNAVAILABLE'
          return {...seat,status}
        })
        setSeatState({key:dataKey,seats:normalized,error:'',warning:''})
        const available=new Set(normalized.filter(seat=>seat.status==='AVAILABLE').map(seat=>seat.seatno))
        setSelectedByShow(previous=>({...previous,[showId]:(previous[showId]||[]).filter(seat=>available.has(seat))}))
      }catch(error){
        if(!active)return
        setSeatState(previous=>({
          key:dataKey,
          seats:previous.key===dataKey?previous.seats.map(seat=>({...seat,status:String(seat.status).toUpperCase()==='BOOKED'?'BOOKED':'UNAVAILABLE'})):[],
          error:`Could not verify temporary seat locks: ${apiError(error)}. Seats are disabled until lock status is available.`,
          warning:'',
        }))
        setSelectedByShow(previous=>({...previous,[showId]:[]}))
      }finally{
        if(active)timer=setTimeout(refreshSeats,2000)
      }
    }
    refreshSeats()
    return()=>{active=false;clearTimeout(timer)}
  },[showId,refreshCount,dataKey])

  function toggleSeat(seat){
    if(seat.status!=='AVAILABLE')return
    setSelectedByShow(previous=>{
      const current=previous[showId]||[]
      const next=current.includes(seat.seatno)?current.filter(number=>number!==seat.seatno):[...current,seat.seatno]
      return {...previous,[showId]:next}
    })
  }

  async function continueBooking(){
    if(!selected.length){setActionError('Select at least one available seat to continue.');return}
    if(price==null){setActionError('Ticket price is missing from this show, so booking cannot continue.');return}
    setBusy(true)
    setActionError('')
    try{
      const pending={showId:Number(showId),seats:[...selected],show:activeShow}
      sessionStorage.setItem('reeltime-pending',JSON.stringify(pending))
      const savedCustomer=readBookingCustomer()
      if(!savedCustomer){navigate('/customer/register?booking=1',{state:{from:location.pathname}});return}
      const customer=await findBookingCustomer(savedCustomer.id)
      const result=await completeBooking(customer,pending)
      sessionStorage.removeItem('reeltime-pending')
      navigate(`/ticket/${result.ticket.id}`,{state:result})
    }catch(error){setActionError(apiError(error))}finally{setBusy(false)}
  }

  return <main className="page-main seats-page">
    <Link to="/movies" className="back-link">← BACK TO FILMS</Link>
    <div className="page-heading seat-page-heading"><div><span className="eyebrow">SELECT YOUR SEATS</span><h1>{activeShow?.title||activeShow?.movie?.title||'Choose your seats'}</h1><p>{[activeShow?.theater?.name||activeShow?.theaterName,activeShow?.theater?.address?.city||activeShow?.theater?.city,activeShow?.date,activeShow?.time,activeShow?.screenno!=null?`Screen ${activeShow.screenno}`:null].filter(Boolean).join(' · ')||`Show ${showId}`}</p></div><button className="seat-refresh" type="button" onClick={()=>setRefreshCount(count=>count+1)} disabled={loading}><RefreshCw size={14}/> Refresh availability</button></div>
    <Notice>{actionError||loadError||seatState.warning}</Notice>
    {loading?<div className="loading-row">Loading actual seat layout<span className="loader-dot"/></div>:layout.length?<div className="seat-booking-layout">
      <section className="seat-layout-card"><div className="seat-map-scroll"><div className="screen-stage"><div className="screen-curve"><span>SCREEN</span></div><p>All eyes this way</p></div>
        <div className="seat-legend"><span><i className="seat-dot available"/>Available</span><span><i className="seat-dot selected"/>Selected</span><span><i className="seat-dot locked"/>Locked</span><span><i className="seat-dot booked"/>Booked</span></div>
        <div className="seat-rows">{rows.map(row=><div className="seat-row" key={row.label}><span className="seat-row-label">{row.label}</span><div className="seat-row-seats">{row.seats.map(seat=><button key={seat.id||seat.seatno} type="button" disabled={seat.status!=='AVAILABLE'} onClick={()=>toggleSeat(seat)} className={`seat seat-${seat.status.toLowerCase()} ${selected.includes(seat.seatno)?'seat-selected':''}`} title={`${seat.seatno} · ${seat.category||'Category unavailable'} · ${seat.status}`} aria-pressed={selected.includes(seat.seatno)} aria-label={`Seat ${seat.seatno}, ${seat.category||'category unavailable'}, ${seat.status}`}><span>{seat.seatno}</span></button>)}</div></div>)}</div>
        <div className="seat-category-list">{categories.length?categories.map(category=><span key={category}>{category}</span>):<span>Seat category not provided</span>}<small>Category names come from the seat layout. The backend supplies one show price, not category-specific prices.</small></div>
      </div></section>
      <aside className="seat-summary-panel"><span className="eyebrow">BOOKING SUMMARY</span><h2>Your seats</h2><div className="seat-summary-movie">{activeShow?.title||activeShow?.movie?.title||'Movie'}<small>{[activeShow?.theater?.name||activeShow?.theaterName,activeShow?.date,activeShow?.time,activeShow?.screenno!=null?`Screen ${activeShow.screenno}`:null].filter(Boolean).join(' · ')}</small></div><div className="seat-summary-line"><span>Selected seats</span><strong>{selected.length}</strong></div><div className="selected-seat-list">{selected.length?selected.map(seat=><span key={seat}>{seat}</span>):<small>Tap available seats to select them</small>}</div><div className="seat-summary-line"><span>Price per seat</span><strong>{price==null?'Unavailable':`₹${price.toFixed(2)}`}</strong></div><div className="seat-summary-line seat-total"><span>Total</span><strong>{total==null?'—':`₹${total.toFixed(2)}`}</strong></div><button className="button button-red seat-continue" type="button" disabled={!selected.length||price==null||busy} onClick={continueBooking}>{busy?'Continuing…':'Continue to booking'} <ArrowRight size={15}/></button><p className="seat-lock-note">Seats are reserved through the Customer Service booking flow after customer details. The Theater Service lock route marks seats permanently BOOKED.</p></aside>
    </div>:<div className="empty-card"><Ticket/><div><strong>Seat layout unavailable</strong><p>{loadError||'This show did not return a seat layout.'}</p></div></div>}
  </main>
}
