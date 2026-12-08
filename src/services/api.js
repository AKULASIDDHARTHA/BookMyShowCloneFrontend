import axios from 'axios'

// Service URLs are configured per Vite mode in .env.development and .env.production.
export const API_URLS = {
  theater: import.meta.env.VITE_THEATER_API_URL || '',
  customer: import.meta.env.VITE_CUSTOMER_API_URL || '',
}

const theater = axios.create({ baseURL: API_URLS.theater })
const customer = axios.create({ baseURL: API_URLS.customer })
export const payload = (response) => response.data?.data ?? response.data
export const apiError = (error) => {
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
    return 'Could not connect to the backend. Check that the service is running. If you are calling it directly from a deployed site, allow that site origin in the backend CORS configuration.'
  }
  return error.response?.data?.message || error.response?.data?.error || error.message || 'Something went wrong.'
}

async function fetchAllMovies() {
  const response = await theater.get('/theater/movie/all')
  const movies = payload(response)
  if (!Array.isArray(movies)) {
    throw new Error(response.data?.message || 'The movie service returned an unexpected response. Expected a ResponseStructure containing a movie list.')
  }
  return movies
}

export const theaterApi = {
  movies: fetchAllMovies,
  adminMovies: () => theater.get('/admin/movie/all').then(payload),
  searchAdminMovies: (title) => theater.get('/admin/movie/search', { params: { title } }).then(payload),
  findAdminMovie: (id) => theater.get('/admin/movie/find', { params: { id } }).then(payload),
  availableMovies: () => theater.get('/theater/findAvailableMovies').then(payload),
  searchMovies: (title) => theater.get('/findmovie', { params: { moviename: title } }).then(payload),
  shows: (title, language, date) => theater.get('/customer/buytickets', { params: { moviename: title, language, date } }).then(payload),
  showsForMovie: (movieId) => theater.get('/customer/buytickets', { params: { movieId } }).then(payload),
  showById: (id) => theater.get('/theater/findshow', { params: { id } }).then(payload),
  seatLayout: (showId) => theater.get('/theater/show/seatLayout', { params: { showId } }).then(payload),
  lockedSeats: (showId) => theater.get('/theater/show/lockedSeats', { params: { showId } }).then(payload),
  bookedSeats: (showId) => theater.get('/theater/show/bookedSeats', { params: { showId } }).then(payload),
  showOccupancy: (showId) => theater.get('/theater/show/occupancy', { params: { showId } }).then(payload),
  showsByDate: (theaterid, date) => theater.get('/theater/show/findByDate', { params: { theaterid, date } }).then(payload),
  showsByTitle: (theaterid, title) => theater.get('/theater/show/findByMovie', { params: { theaterid, title } }).then(payload),
  showsByScreen: (theaterid, screenno) => theater.get('/theater/show/findByScreen', { params: { theaterid, screenno } }).then(payload),
  updateShow: (id, body) => theater.put('/theater/updateShow', body, { params: { id } }).then(payload),
  allShows: (theaterId) => theater.get('/theater/show/getAllShows', { params: { theaterId } }).then(payload),
  showDetails: (theaterid, showid) => theater.get('/theater/show/getShowDetails', { params: { theaterid, showid } }).then(payload),
  deleteShow: (theaterid, showid) => theater.delete('/theater/show/delete', { params: { theaterid, showid } }).then(payload),
  lockSeats: (showId, seats) => theater.post('/shows/seats/lock', seats, { params: { showId } }).then(payload),
  createMovie: (body) => theater.post('/admin/createMovie', body).then(payload),
  updateMovie: (body) => theater.put('/admin/movie/update', body).then(payload),
  deleteMovie: (id) => theater.delete('/admin/movie/delete', { params: { id } }).then(payload),
  createShow: (theaterId, body) => theater.post('/theater/createNewShow', body, { params: { theaterId } }).then(payload),
  updateShowStatus: (showId, status) => theater.patch('/theater/show/updateStatus', null, { params: { showId, status } }).then(payload),
  createTheater: (body) => theater.post('/theater/createAccount', body).then(payload),
  findTheater: (id) => theater.get('/theater/findById', { params: { id } }).then(payload),
  updateTheater: (theaterid, body) => theater.patch('/theater/updateAccount', body, { params: { theaterid } }).then(payload),
  deleteTheater: (id) => theater.delete('/theater/deleteAccount', { params: { id } }).then(payload),
}

export const customerApi = {
  register: (body) => customer.post('/customer/createAccount', body).then(payload),
  findCustomer: (id) => customer.get('/customer/findById', { params: { id } }).then(payload),
  bookSeats: (body) => customer.post('/customer/bookseat', body).then(payload),
  pay: (custid) => customer.post('/customer/confirmticket/pay', null, { params: { custid } }).then(payload),
  cancelSelection: (custId) => customer.delete('/customer/cancelSeatSelection', { params: { custId } }).then(payload),
  history: (custId) => customer.get('/customer/ticketpurchase/history', { params: { custId } }).then(payload),
  ticket: (id) => customer.get('/customer/ticketpurchase/find', { params: { id } }).then(payload),
  availableSeats: (showId) => customer.get('/customer/availableSeats', { params: { showId } }).then(payload),
  upcoming: (customerId) => customer.get('/customer/ticketpurchase/upcoming', { params: { customerId } }).then(payload),
  cancelTicket: (ticketId) => customer.delete('/customer/ticket/cancel', { params: { ticketId } }).then(payload),
}
