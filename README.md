# 🍲 FoodConnect

**A real-time surplus food rescue platform that connects restaurants, hostels and event organizers with NGOs and volunteers.**

🔗 **Live demo:** https://food-connector.vercel.app/

## 📌 Problem

Large amounts of edible food are thrown away every day while people nearby go hungry. The gap is not food, it is a fast way to connect surplus food with people who need it before it spoils.

## 💡 Solution

FoodConnect lets donors post surplus food in seconds, and lets receivers find nearby food on a live map and claim it instantly.

## ✨ Features

- 🔐 Secure signup and login with two roles: **Donor** and **Receiver**
- 📝 Donors post food with quantity, expiry time and pickup location
- 📍 Receivers see available food on a live map, sorted by distance
- ⏰ "Time left" badges highlight food that expires soon
- 🤝 One-tap claiming, which prevents double claims
- 🔄 Status tracking: Available → Claimed → Picked up
- 📊 Dashboard stats such as meals posted and meals rescued
- 📱 Responsive design for laptop and mobile

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js, React, Tailwind CSS |
| Backend and Database | Supabase (PostgreSQL, Auth, Row Level Security) |
| Maps | Leaflet, OpenStreetMap |
| Deployment | Vercel, GitHub |

## 🗂️ Database

- `profiles`: user id, name, role (donor / receiver / admin)
- `listings`: title, description, quantity, expiry time, address, latitude, longitude, status, donor, claimed by

## 🚀 Run Locally

```bash
git clone https://github.com/neelakshipanigrahi-web/food-connector.git
cd food-connector
npm install
```

Create a `.env.local` file in the project root:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Start the app:

```bash
npm run dev
```

Open http://localhost:3000

## 🔮 Future Scope

- ML-based surplus prediction for donors
- AI food freshness check from photos
- Route optimization for volunteers with multiple pickups
- Real-time push notifications and SMS alerts
- Verified NGO onboarding by admins
- Smart matching score (distance, expiry and quantity)

## 👩‍💻 Author

**Neelakshi Panigrahi**

Built for a coding competition on Unstop.