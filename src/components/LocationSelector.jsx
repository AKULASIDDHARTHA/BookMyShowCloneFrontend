import { useState } from 'react'
import { ChevronDown, MapPin } from 'lucide-react'

const cities = ['Hyderabad', 'Bengaluru', 'Chennai', 'Mumbai', 'Delhi']

export default function LocationSelector() {
  const [city, setCity] = useState(() => sessionStorage.getItem('reeltime-city') || 'Hyderabad')
  const [open, setOpen] = useState(false)
  return <div className="location-select">
    <button className="location-trigger" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      <MapPin size={16}/><span>{city}</span><ChevronDown size={14}/>
    </button>
    {open && <div className="location-popover"><strong>Choose your city</strong>{cities.map(item=><button type="button" key={item} className={city===item?'city-active':''} onClick={()=>{setCity(item);sessionStorage.setItem('reeltime-city',item);window.dispatchEvent(new Event('reeltime-city-change'));setOpen(false)}}>{item}{city===item&&<span>Selected</span>}</button>)}<small>City selection is for display. The connected show API does not filter by city.</small></div>}
  </div>
}
