# Live Polling System

A real-time polling system with integrated frontend and backend using Next.js and Socket.IO.

## Architecture

- **Frontend**: Next.js with React, TypeScript, and Tailwind CSS
- **Backend**: Express.js with Socket.IO for real-time communication
- **Real-time Features**: Live polling, voting, chat, participant management

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or pnpm

### Installation

1. Install frontend dependencies:
```bash
npm install
```

2. Install backend dependencies:
```bash
cd backend
npm install
cd ..
```

### Running the Application

#### Development Mode (Recommended)

Run both frontend and backend simultaneously:
```bash
npm run dev:full
```

This will start:
- Backend server on `http://localhost:5000`
- Frontend server on `http://localhost:3000`

#### Production Mode

1. Build the frontend:
```bash
npm run build
```

2. Start both services:
```bash
npm run start:full
```

#### Running Services Separately

**Backend only:**
```bash
npm run backend        # Development mode
npm run backend:start  # Production mode
```

**Frontend only:**
```bash
npm run dev   # Development mode
npm start     # Production mode
```

## Features

### For Teachers
- Create and manage polls in real-time
- Set custom time limits for polls
- View live results and participant responses
- Manage participants (kick users if needed)
- Real-time chat with students

### For Students
- Join polls using their name
- Submit answers in real-time
- View live poll results
- Participate in chat discussions
- See remaining time for each poll

### Real-time Features
- Live poll updates via Socket.IO
- Real-time voting results
- Timer synchronization across all clients
- Instant chat messaging
- Participant management

## API Endpoints

### Frontend API Routes (Fallback)
- `GET /api/poll` - Get current poll state
- `POST /api/poll` - Create polls, vote, manage polls
- `GET /api/participants` - Get participant list
- `POST /api/participants` - Manage participants
- `GET /api/chat` - Get chat messages
- `POST /api/chat` - Send chat messages

### Backend Socket Events

#### Teacher Events
- `create_poll` - Create a new poll
- `remove_student` - Remove a student from the session

#### Student Events
- `submit_vote` - Submit a vote for the current poll
- `send_message` - Send a chat message

#### Broadcast Events
- `poll_started` - Poll has started
- `poll_updated` - Poll results updated
- `poll_ended` - Poll has ended
- `timer_update` - Timer countdown update
- `user_list` - Updated list of connected users
- `receive_message` - New chat message received

## File Structure

```
├── app/                    # Next.js app directory
│   ├── teacher/           # Teacher dashboard
│   ├── student/           # Student interface
│   ├── api/               # API routes (fallback)
│   └── ...
├── backend/               # Express.js backend
│   ├── index.js          # Main server file
│   └── package.json      # Backend dependencies
├── components/           # React components
├── contexts/            # React contexts (poll state)
├── lib/                # Utilities and services
│   └── socket-service.ts # Socket.IO client service
└── ...
```

## Environment Configuration

The system is configured to work with:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

To change these URLs, update:
- `lib/socket-service.ts` for backend URL
- `backend/index.js` for CORS origins

## Troubleshooting

### Backend Connection Issues
1. Ensure backend is running on port 5000
2. Check console for connection errors
3. Verify CORS settings in backend

### Real-time Features Not Working
1. Check if Socket.IO connection is established
2. Verify backend server is running
3. Check browser console for errors

### Port Conflicts
If ports 3000 or 5000 are in use:
1. Change backend port in `backend/index.js`
2. Update frontend socket connection in `lib/socket-service.ts`
3. Update CORS settings accordingly

## Development

### Adding New Features
1. Backend: Add socket event handlers in `backend/index.js`
2. Frontend: Update socket service in `lib/socket-service.ts`
3. UI: Create/update React components as needed

### Testing
- Frontend: Access `http://localhost:3000`
- Teacher interface: `http://localhost:3000/teacher`
- Student interface: `http://localhost:3000/student`
- Join page: `http://localhost:3000/join`
