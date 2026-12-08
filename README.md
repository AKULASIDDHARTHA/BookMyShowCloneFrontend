# Reeltime Cinema Club

A React and Vite frontend for the BookMyShowClone Spring Boot services. The interface uses the Theater Service catalog and show APIs and the Customer Service account and ticket APIs. Poster artwork is generated with local CSS because the movie entity does not provide poster URLs.

## Run locally

```sh
npm install
npm run dev
```

The defaults point to Theater Service at `http://localhost:8080` and Customer Service at `http://localhost:8083`. To change them, create a `.env` file in the project root:

```env
VITE_THEATER_API_URL=http://localhost:8080
VITE_CUSTOMER_API_URL=http://localhost:8083
```

The browser must be allowed to make cross-origin requests to these services. If the backend does not allow the frontend origin, configure CORS in the backend or use a development proxy; this frontend does not modify backend CORS settings.

## Pages

- **Home and Discover:** fetch available/all movies and search by title.
- **Customer routes:** `/customer/register` uses the existing password-free account API. Login is not available in the current backend.
- **Theater partner routes:** `/theater/login`, `/theater/register`, and `/theater/dashboard`.
- **Movie details:** fetch shows for a selected title, language, and date.
- **Seat selection:** fetches the seat layout and Redis locked-seat list. Continue to customer registration, then submit seats through the Customer Service booking and payment endpoints.
- **Registration:** submits `name`, `mail`, `phone`, `age`, and `gender` to the existing Customer Service. It does not collect or send a password.
- **My bookings:** looks up ticket history by customer ID and supports cancellation.
- **Studio:** create, update, and delete movies; create theaters, find/update/delete a theater by ID, create shows, and update show status. The Theater Service has no public theater directory, so show management needs a theater ID from the backend.

## Backend notes

Responses wrapped in `ResponseStructure` are unwrapped from `data`; endpoints returning direct lists or entities are also supported. The current Theater Service `/shows/seats/lock` implementation sets seat status to `BOOKED`, so the booking journey uses Customer Service `/customer/bookseat`, which validates and locks the selected seats in Redis, instead of treating that endpoint as a temporary hold. Theater and Customer Service availability and CORS behavior depend on the running backend configuration.

Customer Service supports `POST /customer/createAccount` and returns the created customer in its `ResponseStructure`. Movie discovery, show selection, and seat browsing are public. Booking starts registration only after a customer selects seats; the booking continuation uses the ID returned by the registration response. This is the existing backend flow and does not create an authenticated session.

Customer login is not offered because the backend has no login API. The `/customer/login` route explains this limitation; `/login` redirects there. Theater and admin remain on separate routes.
