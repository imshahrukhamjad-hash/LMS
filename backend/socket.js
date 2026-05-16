const socketIo = require('socket.io');

let io;

module.exports = {
  init: (server) => {
    io = socketIo(server, {
      cors: {
        origin: (origin, callback) => {
          if (!origin) return callback(null, true);
          const isLocal = origin.startsWith('http://localhost') || 
                         origin.startsWith('http://127.0.0.1') || 
                         origin.match(/^http:\/\/192\.168\.\d+\.\d+/) ||
                         origin.match(/^http:\/\/10\.\d+\.\d+\.\d+/);
          if (isLocal) {
              callback(null, true);
          } else {
              callback(new Error('CORS blocked: Forbidden origin'));
          }
        },
        credentials: true
      }
    });
    return io;
  },
  getIO: () => {
    if (!io) {
      throw new Error('Socket.io not initialized!');
    }
    return io;
  }
};
