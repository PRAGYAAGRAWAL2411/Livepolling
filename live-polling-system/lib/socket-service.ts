import { io, Socket } from 'socket.io-client'

class SocketService {
  private socket: Socket | null = null
  private backendUrl = 'http://localhost:5000'

  connect(): Socket {
    if (!this.socket) {
      this.socket = io(this.backendUrl, {
        transports: ['websocket', 'polling'],
        timeout: 5000,
      })

      this.socket.on('connect', () => {
        console.log('Connected to backend server:', this.socket?.id)
      })

      this.socket.on('disconnect', () => {
        console.log('Disconnected from backend server')
      })

      this.socket.on('connect_error', (error) => {
        console.error('Connection error:', error)
      })
    }

    return this.socket
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  // Poll management methods
  createPoll(pollData: {
    question: string
    options: Array<{ text: string }>
    duration: number
  }) {
    if (this.socket) {
      this.socket.emit('create_poll', pollData)
    }
  }

  submitVote(voteData: { optionKey: string; voterId: string }) {
    if (this.socket) {
      console.log('Submitting vote:', voteData)
      this.socket.emit('submit_vote', voteData)
    }
  }

  getCurrentPoll() {
    if (this.socket) {
      this.socket.emit('get_current_poll')
    }
  }

  removeStudent(socketId: string) {
    if (this.socket) {
      this.socket.emit('remove_student', socketId)
    }
  }

  sendMessage(messageData: { sender: string; text: string }) {
    if (this.socket) {
      this.socket.emit('send_message', messageData)
    }
  }

  // Event listeners
  onPollStarted(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('poll_started', callback)
    }
  }

  onPollUpdated(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('poll_updated', callback)
    }
  }

  onPollEnded(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('poll_ended', callback)
    }
  }

  onTimerUpdate(callback: (timeLeft: number) => void) {
    if (this.socket) {
      this.socket.on('timer_update', callback)
    }
  }

  onCurrentPollStatus(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('current_poll_status', callback)
    }
  }

  onUserList(callback: (users: any[]) => void) {
    if (this.socket) {
      this.socket.on('user_list', callback)
    }
  }

  onReceiveMessage(callback: (message: any) => void) {
    if (this.socket) {
      this.socket.on('receive_message', callback)
    }
  }

  // Remove all listeners
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners()
    }
  }

  getSocket(): Socket | null {
    return this.socket
  }
}

// Export singleton instance
export const socketService = new SocketService()
export default socketService
