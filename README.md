# FaceAuth - Facial Recognition Authentication App

A modern full-stack facial recognition authentication system built with the MERN stack (MongoDB, Express.js, React.js, Node.js).

## 🚀 Features

- **Face Registration**: Multi-step registration with facial capture
- **Face-based Login**: Secure login using facial recognition 
- **JWT Authentication**: 24-hour token expiry for security
- **Encrypted Face Data**: Face descriptors stored securely, not actual images
- **Modern UI**: Beautiful, responsive design with gradient themes
- **Real-time Camera**: Live webcam integration for face capture and login

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **React Router 6** for SPA routing
- **TailwindCSS 3** for styling
- **Radix UI** components
- **face-api.js** for face detection and recognition
- **react-webcam** for camera integration

### Backend
- **Node.js** with Express server
- **MongoDB** with Mongoose ODM
- **JWT** for authentication tokens
- **bcrypt** for password hashing
- **face-api.js** for face descriptor processing

## 🏗️ Architecture

```
client/                   # React frontend
├── pages/               # Route components
│   ├── Landing.tsx      # Homepage with features
│   ├── Register.tsx     # Multi-step registration
│   ├── Login.tsx        # Face-based login
│   └── Home.tsx         # Protected user dashboard
├── components/          # Reusable components
├── lib/                 # Utilities
│   ├── faceDetection.ts # Face-api.js integration
│   └── api.ts           # API client functions

server/                  # Express backend
├── routes/             # API endpoints
│   └── auth.ts         # Authentication routes
├── database.ts         # MongoDB connection & schemas
├── auth.ts             # JWT utilities
└── index.ts            # Server setup

public/models/          # Face-api.js model files
```

## 🚦 Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start MongoDB** (ensure MongoDB is running locally or use MongoDB Atlas)

3. **Set environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB URI and JWT secret
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

5. **Open your browser** to `http://localhost:8080`

## 📱 User Flow

### Registration
1. Enter name, email, and password
2. Position face in camera frame
3. Capture face (converted to encrypted descriptor)
4. Account created with secure face data storage

### Login
1. Click "Login with Face"
2. Position face in camera
3. System matches face with stored descriptors
4. JWT token issued on successful match

### Dashboard
- View user profile information
- Security status indicators
- Session management with auto-expiry

## 🔐 Security Features

- **No Password Storage**: Optional password-free authentication
- **Encrypted Face Data**: Face descriptors, not images, stored in database
- **JWT Tokens**: 24-hour expiry with secure token management
- **Face Matching Threshold**: Configurable similarity threshold for security
- **Secure Headers**: CORS and security middleware enabled

## 🎨 UI/UX Features

- **Gradient Themes**: Modern blue/purple gradient design
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Feedback**: Live camera preview and capture states
- **Loading States**: Smooth transitions and loading indicators
- **Error Handling**: User-friendly error messages and validation

## 🔧 Configuration

### Face Recognition Settings
Adjust face matching sensitivity in `server/routes/auth.ts`:
```javascript
const THRESHOLD = 0.6; // Lower = more strict, Higher = more lenient
```

### Token Expiry
Modify JWT expiry in `server/auth.ts`:
```javascript
expiresIn: '24h' // Change to desired duration
```

## 📦 Deployment

### Development
```bash
npm run dev        # Start dev server with hot reload
```

### Production
```bash
npm run build      # Build client and server
npm start          # Start production server
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes  
4. Push to the branch
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, please open an issue on GitHub or contact the development team.

---

Built with ❤️ using modern web technologies for secure and seamless authentication.
