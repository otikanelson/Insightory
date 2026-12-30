<p align="center">
  <img src="docs/images/banner.png" alt="Rotara: sell what expires first. Two phones show the list of batches expiring first and the staff home screen." width="100%">
</p>

<p align="center">
  <a href="https://play.google.com/store/apps/details?id=com.son_the_nel.Inventory"><img src="https://img.shields.io/badge/Google_Play-Get_the_app-5B4FE8?logo=googleplay&logoColor=white" alt="Get the app on Google Play"></a>
  <a href="https://rotara-admin.vercel.app/"><img src="https://img.shields.io/badge/Dashboard-Sign_in-18194C?logo=vercel&logoColor=white" alt="Open the owner dashboard"></a>
  <img src="https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/Node.js-Express_5-339933?logo=nodedotjs&logoColor=white" alt="Node.js and Express 5">
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white" alt="MongoDB and Mongoose 9">
</p>

# Rotara

Rotara is an inventory app for supermarkets and small shops. It keeps every batch in order of expiry, tells staff what to sell next, and warns the shop before stock goes off. Staff use it on their Android phones, and the owner can also follow the shop from a web dashboard.

> Rotara used to be called **Insightory**, and Google Play still lists it under that name.

**Contents:** [How it works](#how-it-works) · [The app](#the-app) · [The dashboard](#the-dashboard) · [How it's built](#how-its-built) · [Run it locally](#run-it-locally) · [Deploy](#deploy) · [About](#about)

## How it works

Most small shops check dates by eye, so new stock often sells while older stock expires at the back of the shelf. Rotara uses **FEFO** (first expired, first out). Staff record what was sold, and the backend decides which batch it came from.

<p align="center">
  <img src="docs/images/fefo.png" alt="A customer buys 12 yoghurts. Eight come from batch 1, which expires first, four from batch 2, and none from batch 3." width="100%">
</p>

## The app

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/app-home.png" alt="Staff home screen with today's sales, a Start a sale button and products that need attention" width="250"></td>
    <td align="center" width="33%"><img src="docs/images/app-expiring-first.png" alt="Expiring first screen listing batches, soonest expiry at the top" width="250"></td>
    <td align="center" width="33%"><img src="docs/images/app-alerts.png" alt="Alerts screen with expired and critical batches and suggested actions" width="250"></td>
  </tr>
  <tr>
    <td valign="top"><b>Home</b><br>Today's sales, what needs attention, and a sale one tap away.</td>
    <td valign="top"><b>Expiring first</b><br>Perishable batches in the order they should be sold.</td>
    <td valign="top"><b>Alerts</b><br>Warnings at 30, 14 and 7 days, each with a suggested action. The shop can change the timing.</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/app-owner-home.png" alt="Owner home screen with sales for today, this week and this month" width="250"></td>
    <td align="center"><img src="docs/images/app-insights.png" alt="Insights screen with expiry risk, a sales trend and expected sales" width="250"></td>
    <td align="center"><img src="docs/images/app-team.png" alt="Team screen with the shop's QR code and a request to join" width="250"></td>
  </tr>
  <tr>
    <td valign="top"><b>Owner home</b><br>Sales for the day, week and month, plus requests from new staff.</td>
    <td valign="top"><b>Insights</b><br>Expiry risk, sales trends and expected sales, with CSV export.</td>
    <td valign="top"><b>Team</b><br>Staff join with a QR or 6-character shop code. The owner approves each person.</td>
  </tr>
</table>

It also has:

- **Barcode scanning** with the phone's camera, to sell, register or look up a product
- **Batch tracking**, with a quantity, price and expiry date for each delivery
- **Staff permissions** for scanning, selling, adding stock and registering products
- **Light and dark themes** that follow the phone's setting

## The dashboard

Owners sign in on the web with their shop code and PIN. The dashboard uses the same backend as the app, so the numbers match.

<p align="center">
  <img src="docs/images/dashboard-overview.png" alt="Dashboard overview with today's sales, a 30-day chart, things that need attention, recent activity and best sellers" width="100%">
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/images/dashboard-analytics.png" alt="Analytics page with revenue, sales, units sold and revenue per day"></td>
    <td width="50%"><img src="docs/images/dashboard-team.png" alt="Team page with staff, their permissions, a request to join and the shop code"></td>
  </tr>
  <tr>
    <td valign="top"><b>Analytics</b><br>Sales, products, categories and expiry risk over 7, 30 or 90 days.</td>
    <td valign="top"><b>Team</b><br>Who works in the shop, what each person can do, and who is asking to join.</td>
  </tr>
</table>

The activity log records sales, stock changes, price changes and sign-ins with the name of the person who made them. Entries are kept for six months.

<sub>All screenshots show a demo shop with made-up sales. You can create the same kind of shop with the <a href="#4-add-a-demo-shop-optional">demo script</a>.</sub>

## How it's built

```mermaid
flowchart LR
  app["Mobile app<br/>React Native, Expo"] --> api
  dash["Owner dashboard<br/>Next.js"] --> api
  api["Backend<br/>Node.js, Express"] --> db[("MongoDB")]
  api --> img["Cloudinary<br/>product photos"]
  api --> fc["Forecasts<br/>TensorFlow.js or moving average"]
```

| Part | Folder | Built with |
| --- | --- | --- |
| Mobile app | `app/`, `components/`, `hooks/`, `context/` | React Native 0.88, Expo SDK 58, Expo Router, TypeScript |
| Backend | `backend/` | Node.js, Express 5, Mongoose 9, JWT, Socket.IO |
| Owner dashboard | `admin/` | Next.js 14, TypeScript |
| Website | `website/` | Next.js 14, GSAP |

**Separate shops.** Products, sales and staff belong to one shop, and the backend filters requests by the shop of whoever is signed in.

**Forecasts.** By default, demand is estimated from a moving average of recent sales. With `USE_TENSORFLOW=true`, the backend trains a small LSTM model for each product that has enough sales history, and uses the moving average for the rest.

**Expiry risk.** Each product gets a score from 0 to 100, based on the days left, how fast it sells and how much is in stock.

<details>
<summary><b>API routes</b></summary>

<br>

All routes start with `/api`. Signing in returns a token. Send it as `Authorization: Bearer <token>` to read or change a shop's data.

| Route | What it covers |
| --- | --- |
| `/auth` | Sign-in, shop setup, staff, permissions, shop codes and join requests |
| `/products` | Products, batches, barcode lookup, prices, discounts and `POST /products/process-sale` |
| `/analytics` | Sales history, trends, categories, forecasts and expiry risk |
| `/alerts` | Expiry and slow-seller alerts, and their timing |
| `/categories` | Categories and their own alert timing |
| `/activity` | The activity log |
| `/upload` | Product photos |
| `/health` | Uptime check |

</details>

## Run it locally

You need [Node.js](https://nodejs.org) 22.13+ or 24.3+, and a MongoDB database, either local or on [MongoDB Atlas](https://www.mongodb.com/atlas).

### 1. Get the code

```bash
git clone https://github.com/otikanelson/Insightory.git
cd Insightory
```

### 2. Start the backend

Create `backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/rotara
JWT_SECRET=use-a-long-random-string-here
```

Then start it:

```bash
cd backend
npm install
npm run dev
```

It runs on `http://localhost:8000`. Open `http://localhost:8000/api` to check that it reached the database.

<details>
<summary><b>Optional backend settings</b></summary>

<br>

| Variable | What it does |
| --- | --- |
| `PORT` | Port to listen on. The default is `8000`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Store product photos on Cloudinary. Required in production; without them, local photos are saved to disk. |
| `USE_TENSORFLOW` | Set to `true` to use LSTM forecasts. |
| `PREDICTION_WARMUP` | Set to `true` to refresh forecasts for the 50 most recently updated products when the server starts, then every 6 hours. |

</details>

### 3. Start the app

Create `.env` in the main folder, with your computer's address on your Wi-Fi network:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000/api
```

> [!IMPORTANT]
> Without this file, the app connects to the live backend. A phone can't reach your computer through `localhost`, so use its network address.

In a new terminal, from the main folder:

```bash
npm install
npx expo start
```

Press `a` to open an Android emulator, or scan the QR code with your phone.

### 4. Add a demo shop (optional)

This fills your database with 40 products, 90 days of sales, staff accounts and stock close to expiry. It only adds that one shop, and prints the sign-in PINs when it finishes.

```bash
cd backend
node scripts/seed-demo.js --dry-run   # show what it would add
node scripts/seed-demo.js             # add it
```

### 5. Start the dashboard (optional)

Create `admin/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Then start it:

```bash
cd admin
npm install
npm run dev
```

Open `http://localhost:3001` and sign in with a shop code and owner PIN. There's more in the [dashboard README](admin/README.md).

The website runs the same way from `website/`, on `http://localhost:3000`.

## Deploy

| Part | Where | How |
| --- | --- | --- |
| Backend | Vercel | Set the root directory to `backend` and add the variables above |
| Dashboard | Vercel | Set the root directory to `admin` |
| Website | Vercel | Set the root directory to `website` |
| Android app | EAS Build | `npm run build:preview` for an APK, `npm run build:production` for Google Play (both need the [EAS CLI](https://docs.expo.dev/build/setup/)) |

Vercel doesn't keep WebSocket connections open, so the app skips live forecast updates when its backend is hosted there.

## About

Rotara began as the app for a student research project on expired stock in small shops. The question was whether automatically selling the batch that expires first helps shops waste less. It works and is on Google Play, but it hasn't been tested in shops at scale yet.

If you run a supermarket, pharmacy or provision store and want to try it, [send me an email](mailto:otikanelson29@gmail.com?subject=Trying%20Rotara%20in%20my%20shop).

Designed and built by **Otika Nelson** · [Portfolio](https://nelsonotika.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/otika-somtochukwu-0318622b2/)
