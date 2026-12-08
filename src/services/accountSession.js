const CUSTOMER_KEY = 'reeltime-customer'
const THEATER_KEY = 'reeltime-theater'

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || 'null') }
  catch { return null }
}

function notify() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('reeltime-session-change'))
}

export function getCustomerSession() {
  return read(CUSTOMER_KEY) || read('reeltime-booking-customer')
}

export function saveCustomerSession(customer) {
  if (!customer?.id) throw new Error('Customer response did not include an ID.')
  sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer))
  sessionStorage.setItem('reeltime-booking-customer', JSON.stringify(customer))
  notify()
}

export function clearCustomerSession() {
  sessionStorage.removeItem(CUSTOMER_KEY)
  sessionStorage.removeItem('reeltime-booking-customer')
  sessionStorage.removeItem('reeltime-pending')
  sessionStorage.removeItem('reeltime-ticket-context')
  sessionStorage.removeItem('reeltime-last-ticket')
  for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
    const key = sessionStorage.key(index)
    if (key?.startsWith('reeltime-prepared-booking:')) sessionStorage.removeItem(key)
  }
  notify()
}

export function getTheaterSession() {
  return read(THEATER_KEY)
}

export function saveTheaterSession(theater) {
  if (!theater?.id) throw new Error('Theater response did not include an ID.')
  sessionStorage.setItem(THEATER_KEY, JSON.stringify(theater))
  notify()
}

export function clearTheaterSession() {
  sessionStorage.removeItem(THEATER_KEY)
  notify()
}
