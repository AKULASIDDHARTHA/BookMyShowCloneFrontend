import { apiError, customerApi } from './api'
import { getCustomerSession, saveCustomerSession } from './accountSession'

export const BOOKING_CUSTOMER_KEY = 'reeltime-booking-customer'

function waitForSeatLockRefresh() {
  return new Promise(resolve => setTimeout(resolve, 2100))
}

export function saveBookingCustomer(customer) {
  if (!customer?.id) throw new Error('The customer service did not return a customer ID.')
  saveCustomerSession(customer)
}

export function readBookingCustomer() {
  try {
    const customer = getCustomerSession() || JSON.parse(sessionStorage.getItem(BOOKING_CUSTOMER_KEY) || 'null')
    return customer?.id ? customer : null
  } catch {
    return null
  }
}

export async function findBookingCustomer(id) {
  const customer = await customerApi.findCustomer(Number(id))
  if (!customer?.id) throw new Error('The customer service did not return a valid customer.')
  saveBookingCustomer(customer)
  return customer
}

export async function completeBooking(customer, pending) {
  if (!customer?.id) throw new Error('A valid customer ID is required to book seats.')
  if (!pending?.showId || !Array.isArray(pending.seats) || !pending.seats.length) {
    throw new Error('Your selected show or seats have expired. Please select seats again.')
  }
  const customerId = Number(customer.id)
  const preparedKey = `reeltime-prepared-booking:${customerId}`
  const signature = JSON.stringify({ showId: Number(pending.showId), seats: [...pending.seats].sort() })
  const prepared = (() => {
    try { return JSON.parse(sessionStorage.getItem(preparedKey) || 'null') }
    catch { return null }
  })()
  let confirmation = prepared?.signature === signature ? prepared.confirmation : null
  if (!confirmation) {
    confirmation = await customerApi.bookSeats({
      customerId,
      showId: Number(pending.showId),
      seats: pending.seats,
    })
    sessionStorage.setItem(preparedKey, JSON.stringify({ signature, confirmation }))
    // Keep the Redis reservation visible long enough for other browsers' 2s poll to read it.
    await waitForSeatLockRefresh()
  }

  let ticket
  try {
    ticket = await customerApi.pay(customerId)
  } catch (paymentError) {
    // If the pay response was lost after persistence, recover the already saved ticket.
    try {
      const history = await customerApi.history(customerId)
      const wantedSeats = [...pending.seats].map(seat => seat.toUpperCase()).sort().join(',')
      ticket = (Array.isArray(history) ? history : []).find(item =>
        Number(item.showId) === Number(pending.showId) &&
        String(item.seatno || '').split(',').map(seat => seat.trim().toUpperCase()).sort().join(',') === wantedSeats &&
        (item.paymentStatus === true || String(item.ticketStatus || '').toUpperCase() === 'CONFIRMED'),
      )
    } catch { /* Keep the original payment failure if history cannot be checked. */ }

    if (!ticket && /expired|not found|reservation/i.test(apiError(paymentError))) {
      sessionStorage.removeItem(preparedKey)
      confirmation = await customerApi.bookSeats({ customerId, showId: Number(pending.showId), seats: pending.seats })
      sessionStorage.setItem(preparedKey, JSON.stringify({ signature, confirmation }))
      await waitForSeatLockRefresh()
      ticket = await customerApi.pay(customerId)
    } else if (!ticket) {
      throw paymentError
    }
  }
  if (!ticket?.id) throw new Error('The booking service did not return a saved ticket ID.')
  if (ticket.paymentStatus === false) throw new Error('The payment service did not confirm this booking.')
  sessionStorage.removeItem(preparedKey)
  sessionStorage.setItem('reeltime-last-ticket', JSON.stringify(ticket))
  sessionStorage.setItem('reeltime-ticket-context', JSON.stringify({ ticket, pending, customer }))
  return { ticket, confirmation, pending, customer }
}
