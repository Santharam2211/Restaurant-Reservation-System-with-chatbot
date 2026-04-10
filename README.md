# Restaurant Reservation System

A full-stack web application for managing restaurant reservations, table bookings, hall bookings, orders, and payments.

It is also supported by AI chatbot using Ollama3 and map integration for location-based services.

## Features

- **User Authentication**: Register and login for customers and restaurant owners
- **Table Reservations**: Book tables at restaurants with real-time availability
- **Hall Bookings**: Reserve event halls for special occasions
- **Menu Management**: Browse restaurant menus and place orders
- **Payment Integration**: Secure payment processing for reservations and orders
- **Chatbot Support**: AI-powered assistance for customer queries
- **Admin Dashboard**: Manage restaurants, tables, halls, and view analytics

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **CORS** - Cross-origin resource sharing

### Frontend
- **React** - UI library
- **Vite** - Build tool
- **React Router** - Navigation
- **Context API** - State management
- **CSS** - Styling

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account or local MongoDB installation
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/restaurant-reservation-system.git
   cd restaurant-reservation-system
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../src
   npm install
   ```

### Environment Setup

1. **Navigate to the backend folder**
   ```bash
   cd backend
   ```

2. **Open the `.env` file** and replace the placeholder values:

   ```
   PORT=5000
   MONGODB_URI=your_mongodb_URL
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   NODE_ENV=development
   ```

3. **Get your MongoDB Connection URL**:
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas/database)
   - Create a new cluster (or use an existing one)
   - Click "Connect" → "Drivers" → "Node.js"
   - Copy the connection string
   - Replace `your_mongodb_URL` in the `.env` file with your actual connection string
   
   **Example MongoDB URI format**:
   ```
   mongodb+srv://username:password@clustername.mongodb.net/database_name?retryWrites=true&w=majority
   ```

4. **Generate a JWT Secret** (for production):
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
   Copy the output and replace `your_super_secret_jwt_key_change_this_in_production` in the `.env` file.

### Running the Application

1. **Start the backend server**
   ```bash
   cd backend
   npm start
   or
   node server.js
   ```
   Server will run on `http://localhost:5000`

2. **Start the frontend development server**
   ```bash
   cd src
   npm run dev
   ```
   Frontend will run on `http://localhost:5173`
3. **Start the ollama3 server**
   ```bash
   ollama serve
   or
   ollama run llama3
   ```
   Ollama will run on `http://localhost:11434`

3. **Open your browser** and navigate to `http://localhost:5173`

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `/api/auth` | Authentication routes (login, register) |
| `/api/restaurants` | Restaurant management |
| `/api/tables` | Table management |
| `/api/menu` | Menu items management |
| `/api/halls` | Hall management |
| `/api/reservations` | Table reservations |
| `/api/orders` | Food orders |
| `/api/hall-bookings` | Hall bookings |
| `/api/payments` | Payment processing |
| `/api/chatbot` | Chatbot queries |

## Project Structure

```
restaurant-reservation-system/
├── backend/              # Express server
│   ├── config/           # Database configuration
│   ├── controllers/      # Route controllers
│   ├── middleware/       # Custom middleware
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   ├── utils/            # Utility functions
│   ├── seed/             # Database seeding
│   ├── uploads/          # Uploaded files
│   ├── receipts/         # Generated receipts
│   ├── .env              # Environment variables
│   └── server.js         # Entry point
│
└── src/                  # React frontend
    ├── api/              # API service functions
    ├── components/       # Reusable components
    ├── context/          # React context providers
    ├── pages/            # Page components
    ├── App.jsx           # Main app component
    └── main.tsx          # Entry point
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

