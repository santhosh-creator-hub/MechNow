# MechNow 🔧

**On-Demand Roadside Mechanic Platform**

MechNow connects stranded vehicle owners with nearby mechanics in real time. Think Uber meets roadside assistance.

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React Native + Expo |
| **Backend** | Node.js + Express.js |
| **Database** | MongoDB (Mongoose) |
| **Realtime** | Socket.IO |
| **Auth** | JWT |
| **Maps** | Google Maps + expo-location |

---

## 📁 Project Structure

```
MechNow/
├── server/                 # Backend API
│   ├── config/db.js       # MongoDB connection
│   ├── controllers/       # Auth, Mechanic, Request controllers
│   ├── middleware/auth.js  # JWT + role-based auth
│   ├── models/            # User, Mechanic, Request models
│   ├── routes/            # API route definitions
│   ├── socket/            # Socket.IO event handlers
│   └── server.js          # Entry point
│
├── app/                    # React Native (Expo) Frontend
│   ├── components/        # Reusable UI components
│   ├── context/           # Auth context (global state)
│   ├── navigation/        # React Navigation setup
│   ├── screens/           # All app screens
│   ├── services/          # API + Socket services
│   ├── utils/             # Config, theme, helpers
│   └── App.js             # Entry point
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Expo CLI (`npm install -g expo-cli`)
- Android/iOS device or emulator

### 1. Setup Backend

```bash
cd server
npm install
```

Edit `.env` with your MongoDB URI:
```
MONGODB_URI=mongodb+srv://your_connection_string
```

Start the server:
```bash
npm run dev
```

### 2. Setup Frontend

```bash
cd app
npm install
```

Edit `utils/config.js` — set your server IP:
```js
API_BASE_URL: 'http://YOUR_LOCAL_IP:5000'
```

Start Expo:
```bash
npx expo start
```

### 3. Google Maps API Key

1. Get a key from [Google Cloud Console](https://console.cloud.google.com)
2. Enable Maps SDK for Android/iOS
3. Add key to `app.json` (both android and ios sections)

---

## 📱 App Flows

### Customer Flow
`Splash → Login → Home Map → Select Issue → Find Mechanic → Track Live → Completed`

### Mechanic Flow
`Splash → Login → Dashboard (Go Online) → Receive Request → Accept → Navigate → Complete Service`

---

## 🔌 API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get profile |
| PUT | `/api/mechanic/location` | Update location |
| PUT | `/api/mechanic/availability` | Toggle online/offline |
| GET | `/api/mechanic/nearby` | Find nearby mechanics |
| POST | `/api/request/create` | Create service request |
| PUT | `/api/request/accept/:id` | Accept request |
| PUT | `/api/request/status/:id` | Update status |
| GET | `/api/request/active/me` | Get active request |

---

## 🔄 Socket.IO Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `new-request` | Server → Mechanic | New nearby request |
| `accept-request` | Mechanic → Server | Accept a request |
| `mechanic-assigned` | Server → Customer | Mechanic assigned |
| `update-location` | Mechanic → Server | Live location |
| `mechanic-location-update` | Server → Customer | Mechanic moving |
| `service-completed` | Mechanic → Server → Customer | Job done |

---

## 📄 License

MIT License — Built as an MVP prototype.
