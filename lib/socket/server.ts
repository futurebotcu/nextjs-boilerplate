/**
 * Socket.io Server for Tanis Video Calling
 *
 * Handles:
 * - WebRTC signaling for video calls
 * - Call room management
 * - Icebreaker question emission
 * - Call duration enforcement (3-5 minutes)
 * - Verdict trigger on call end
 */

import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import {
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
  CallRoom,
  CallParticipant,
  IcebreakerQuestion,
  CallEndReason,
  CALL_DURATION,
  SOCKET_ERROR_CODES,
} from "./types";
import {
  getMatchById,
  getUserById,
  getCallSessionByMatch,
  createCallSession,
  startCallSession,
  endCallSession,
  updateCallSession,
} from "../db";
import { generateIcebreakerQuestions } from "../icebreaker";

// ============ Server State ============

// Active call rooms (matchId -> CallRoom)
const callRooms = new Map<string, CallRoom>();

// User socket mapping (userId -> socketId)
const userSockets = new Map<string, string>();

// Socket user mapping (socketId -> userId)
const socketUsers = new Map<string, string>();

let io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData> | null = null;

// ============ Server Initialization ============

export function initializeSocketServer(httpServer: HttpServer): Server {
  io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001",
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  io.on("connection", handleConnection);

  console.log("[Socket.io] Server initialized");

  return io;
}

export function getSocketServer(): Server | null {
  return io;
}

// ============ Connection Handler ============

function handleConnection(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>
) {
  console.log(`[Socket.io] New connection: ${socket.id}`);

  // Set initial socket data
  socket.data.authenticated = false;

  // Authentication handler
  socket.on("authenticate", (data) => handleAuthenticate(socket, data));

  // Call room handlers
  socket.on("call:join", (data) => handleCallJoin(socket, data));
  socket.on("call:leave", (data) => handleCallLeave(socket, data));
  socket.on("call:ready", (data) => handleCallReady(socket, data));
  socket.on("call:end", (data) => handleCallEnd(socket, data));

  // WebRTC signaling handlers
  socket.on("rtc:offer", (data) => handleRTCOffer(socket, data));
  socket.on("rtc:answer", (data) => handleRTCAnswer(socket, data));
  socket.on("rtc:ice-candidate", (data) => handleRTCIceCandidate(socket, data));

  // Chat handler
  socket.on("call:message", (data) => handleCallMessage(socket, data));

  // Disconnect handler
  socket.on("disconnect", () => handleDisconnect(socket));
}

// ============ Authentication ============

// JWT secret - must match lib/auth.ts
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-in-production";

function handleAuthenticate(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { token: string }
) {
  try {
    // Verify JWT token using the same secret as lib/auth.ts
    const decoded = jwt.verify(data.token, JWT_SECRET) as { userId: string };
    const user = getUserById(decoded.userId);

    if (!user || user.status !== "active") {
      socket.emit("auth:error", { message: "Invalid or inactive user" });
      return;
    }

    // Set socket data
    socket.data.userId = user.id;
    socket.data.userName = user.name;
    socket.data.userPhotoUrl = user.photo_url;
    socket.data.authenticated = true;

    // Track user socket
    const existingSocketId = userSockets.get(user.id);
    if (existingSocketId && existingSocketId !== socket.id) {
      // Disconnect existing socket
      io?.sockets.sockets.get(existingSocketId)?.disconnect();
    }

    userSockets.set(user.id, socket.id);
    socketUsers.set(socket.id, user.id);

    socket.emit("auth:success", { userId: user.id, name: user.name });
    console.log(`[Socket.io] User authenticated: ${user.id} (${user.name})`);
  } catch (error) {
    socket.emit("auth:error", { message: "Authentication failed" });
  }
}

// ============ Call Room Management ============

function handleCallJoin(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string }
) {
  if (!socket.data.authenticated) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.AUTH_REQUIRED, message: "Authentication required" });
    return;
  }

  const { matchId } = data;
  const userId = socket.data.userId;

  // Verify match exists and user is participant
  const match = getMatchById(matchId);
  if (!match) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.MATCH_NOT_FOUND, message: "Match not found" });
    return;
  }

  if (match.user1_id !== userId && match.user2_id !== userId) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.NOT_PARTICIPANT, message: "You are not a participant of this match" });
    return;
  }

  // Get or create call room
  let room = callRooms.get(matchId);

  if (!room) {
    // Create new room
    room = createCallRoom(matchId);
    callRooms.set(matchId, room);

    // Ensure call session exists in DB
    let session = getCallSessionByMatch(matchId);
    if (!session) {
      createCallSession(matchId);
    }
  }

  // Add participant
  const participant: CallParticipant = {
    odaId: socket.id,
    odaKatilimTarihi: new Date(),
    odadaMi: true,
    hazirMi: false,
    akisDurumu: "bekliyor",
  };

  room.participants.set(userId, participant);

  // Join socket room
  socket.join(`call:${matchId}`);

  // Get partner info
  const partnerId = match.user1_id === userId ? match.user2_id : match.user1_id;
  const partner = getUserById(partnerId);

  // Notify others in room
  socket.to(`call:${matchId}`).emit("call:user-joined", {
    userId,
    name: socket.data.userName,
    photoUrl: socket.data.userPhotoUrl,
  });

  // Send existing icebreaker questions
  if (room.icebreakerQuestions.length > 0) {
    socket.emit("icebreaker:all-questions", { questions: room.icebreakerQuestions });
  }

  console.log(`[Socket.io] User ${userId} joined call room ${matchId}`);
}

function handleCallLeave(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string }
) {
  if (!socket.data.authenticated) return;

  const { matchId } = data;
  const userId = socket.data.userId;

  leaveCallRoom(matchId, userId, socket);
}

function handleCallReady(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string }
) {
  if (!socket.data.authenticated) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.AUTH_REQUIRED, message: "Authentication required" });
    return;
  }

  const { matchId } = data;
  const userId = socket.data.userId;

  const room = callRooms.get(matchId);
  if (!room) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.CALL_NOT_FOUND, message: "Call room not found" });
    return;
  }

  const participant = room.participants.get(userId);
  if (!participant) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.NOT_PARTICIPANT, message: "You are not in this call" });
    return;
  }

  // Mark participant as ready
  participant.hazirMi = true;
  participant.akisDurumu = "baglandi";

  // Notify others
  socket.to(`call:${matchId}`).emit("call:user-ready", { userId });

  console.log(`[Socket.io] User ${userId} is ready in call room ${matchId}`);

  // Check if both participants are ready
  if (room.participants.size >= 2) {
    const allReady = Array.from(room.participants.values()).every(p => p.hazirMi);

    if (allReady && room.status === "waiting") {
      startCall(matchId, room);
    }
  }
}

function handleCallEnd(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string }
) {
  if (!socket.data.authenticated) return;

  const { matchId } = data;
  const room = callRooms.get(matchId);

  if (!room || room.status !== "active") {
    socket.emit("error", { code: SOCKET_ERROR_CODES.CALL_NOT_ACTIVE, message: "Call is not active" });
    return;
  }

  const elapsedSeconds = room.startedAt
    ? Math.floor((Date.now() - room.startedAt.getTime()) / 1000)
    : 0;

  let reason: CallEndReason;
  if (elapsedSeconds >= CALL_DURATION.MAX_SECONDS) {
    reason = "max_duration_reached";
  } else if (elapsedSeconds >= CALL_DURATION.MIN_SECONDS) {
    reason = "min_duration_reached";
  } else {
    reason = "user_ended";
  }

  endCall(matchId, room, reason);
}

// ============ WebRTC Signaling ============

function handleRTCOffer(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string; offer: any }
) {
  if (!socket.data.authenticated) return;

  const { matchId, offer } = data;
  const userId = socket.data.userId;

  // Forward offer to other participants
  socket.to(`call:${matchId}`).emit("rtc:offer", { userId, offer });

  console.log(`[Socket.io] RTC offer from ${userId} in room ${matchId}`);
}

function handleRTCAnswer(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string; answer: any }
) {
  if (!socket.data.authenticated) return;

  const { matchId, answer } = data;
  const userId = socket.data.userId;

  // Forward answer to other participants
  socket.to(`call:${matchId}`).emit("rtc:answer", { userId, answer });

  console.log(`[Socket.io] RTC answer from ${userId} in room ${matchId}`);
}

function handleRTCIceCandidate(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string; candidate: any }
) {
  if (!socket.data.authenticated) return;

  const { matchId, candidate } = data;
  const userId = socket.data.userId;

  // Forward ICE candidate to other participants
  socket.to(`call:${matchId}`).emit("rtc:ice-candidate", { userId, candidate });
}

// ============ Chat Handler ============

function handleCallMessage(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>,
  data: { matchId: string; message: string }
) {
  if (!socket.data.authenticated) return;

  const { matchId, message } = data;
  const userId = socket.data.userId;

  // Validate message
  if (!message || message.length > 500) {
    socket.emit("error", { code: SOCKET_ERROR_CODES.INVALID_MESSAGE, message: "Invalid message" });
    return;
  }

  // Broadcast message to room
  io?.to(`call:${matchId}`).emit("call:message", {
    userId,
    message,
    timestamp: new Date().toISOString(),
  });
}

// ============ Disconnect Handler ============

function handleDisconnect(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>
) {
  const userId = socket.data.userId;

  if (userId) {
    userSockets.delete(userId);
    socketUsers.delete(socket.id);

    // Find and handle any active calls
    for (const [matchId, room] of callRooms.entries()) {
      if (room.participants.has(userId)) {
        const participant = room.participants.get(userId)!;
        participant.odadaMi = false;

        // Notify others
        socket.to(`call:${matchId}`).emit("call:user-left", { userId });

        // If call is active and partner disconnected, end call
        if (room.status === "active") {
          const connectedParticipants = Array.from(room.participants.values()).filter(p => p.odadaMi);
          if (connectedParticipants.length < 2) {
            // Give 10 seconds for reconnection before ending
            setTimeout(() => {
              const roomCheck = callRooms.get(matchId);
              if (roomCheck && roomCheck.status === "active") {
                const stillConnected = Array.from(roomCheck.participants.values()).filter(p => p.odadaMi);
                if (stillConnected.length < 2) {
                  endCall(matchId, roomCheck, "partner_disconnected");
                }
              }
            }, 10000);
          }
        }
      }
    }

    console.log(`[Socket.io] User disconnected: ${userId}`);
  }
}

// ============ Call Lifecycle ============

function createCallRoom(matchId: string): CallRoom {
  return {
    matchId,
    participants: new Map(),
    status: "waiting",
    startedAt: null,
    endedAt: null,
    icebreakerQuestions: [],
    currentQuestionIndex: 0,
    questionTimer: null,
    callTimer: null,
    maxDurationTimer: null,
  };
}

function startCall(matchId: string, room: CallRoom) {
  room.status = "active";
  room.startedAt = new Date();

  // Get match and generate icebreaker questions
  const match = getMatchById(matchId);
  if (match) {
    const user1 = getUserById(match.user1_id);
    const user2 = getUserById(match.user2_id);

    if (user1 && user2) {
      const questions = generateIcebreakerQuestions(user1, user2, match.mode);
      room.icebreakerQuestions = questions;

      // Start call session in DB
      startCallSession(matchId, questions.map(q => q.question));
    }
  }

  // Notify participants
  io?.to(`call:${matchId}`).emit("call:started", {
    startedAt: room.startedAt.toISOString(),
    maxDurationSeconds: CALL_DURATION.MAX_SECONDS,
  });

  // Send first icebreaker question immediately
  if (room.icebreakerQuestions.length > 0) {
    emitIcebreakerQuestion(matchId, room, 0);
  }

  // Start question timer (every 90 seconds)
  room.questionTimer = setInterval(() => {
    room.currentQuestionIndex++;
    if (room.currentQuestionIndex < room.icebreakerQuestions.length) {
      emitIcebreakerQuestion(matchId, room, room.currentQuestionIndex);
    }
  }, CALL_DURATION.QUESTION_INTERVAL_SECONDS * 1000);

  // Start timer update (every second)
  room.callTimer = setInterval(() => {
    if (room.startedAt) {
      const elapsed = Math.floor((Date.now() - room.startedAt.getTime()) / 1000);
      const remaining = CALL_DURATION.MAX_SECONDS - elapsed;

      io?.to(`call:${matchId}`).emit("call:timer-update", {
        elapsedSeconds: elapsed,
        remainingSeconds: Math.max(0, remaining),
      });
    }
  }, CALL_DURATION.TIMER_UPDATE_INTERVAL);

  // Start max duration timer (5 minutes)
  room.maxDurationTimer = setTimeout(() => {
    if (room.status === "active") {
      endCall(matchId, room, "max_duration_reached");
    }
  }, CALL_DURATION.MAX_SECONDS * 1000);

  console.log(`[Socket.io] Call started in room ${matchId}`);
}

function endCall(matchId: string, room: CallRoom, reason: CallEndReason) {
  if (room.status === "ended") return;

  room.status = "ended";
  room.endedAt = new Date();

  // Clear timers
  if (room.questionTimer) clearInterval(room.questionTimer);
  if (room.callTimer) clearInterval(room.callTimer);
  if (room.maxDurationTimer) clearTimeout(room.maxDurationTimer);

  // Calculate duration
  const durationSeconds = room.startedAt
    ? Math.floor((room.endedAt.getTime() - room.startedAt.getTime()) / 1000)
    : 0;

  // End call session in DB
  endCallSession(matchId);

  // Determine if verdict can be submitted (minimum 3 minutes)
  const canSubmitVerdict = durationSeconds >= CALL_DURATION.MIN_SECONDS;

  // Notify participants
  io?.to(`call:${matchId}`).emit("call:ended", {
    endedAt: room.endedAt.toISOString(),
    durationSeconds,
    reason,
  });

  // Trigger verdict screen
  io?.to(`call:${matchId}`).emit("verdict:required", {
    matchId,
    callDuration: durationSeconds,
    canSubmitVerdict,
  });

  // Cleanup room after delay
  setTimeout(() => {
    callRooms.delete(matchId);
    console.log(`[Socket.io] Call room ${matchId} cleaned up`);
  }, 60000); // Keep for 1 minute for late joiners

  console.log(`[Socket.io] Call ended in room ${matchId} - Duration: ${durationSeconds}s, Reason: ${reason}`);
}

function leaveCallRoom(matchId: string, odaId: string, socket: Socket) {
  const room = callRooms.get(matchId);
  if (!room) return;

  const participant = room.participants.get(odaId);
  if (participant) {
    participant.odadaMi = false;
  }

  socket.leave(`call:${matchId}`);
  socket.to(`call:${matchId}`).emit("call:user-left", { odaId });

  // Check if room should be closed
  const activeParticipants = Array.from(room.participants.values()).filter(p => p.odadaMi);
  if (activeParticipants.length === 0 && room.status !== "active") {
    callRooms.delete(matchId);
  } else if (room.status === "active" && activeParticipants.length < 2) {
    endCall(matchId, room, "both_left");
  }

  console.log(`[Socket.io] User ${odaId} left call room ${matchId}`);
}

// ============ Icebreaker Question Emission ============

function emitIcebreakerQuestion(matchId: string, room: CallRoom, index: number) {
  const question = room.icebreakerQuestions[index];
  if (!question) return;

  question.emittedAt = new Date();

  io?.to(`call:${matchId}`).emit("icebreaker:question", {
    question,
    questionNumber: index + 1,
    totalQuestions: room.icebreakerQuestions.length,
  });

  console.log(`[Socket.io] Icebreaker question ${index + 1} emitted in room ${matchId}: "${question.question.substring(0, 50)}..."`);
}

// ============ Utility Functions ============

export function getCallRoom(matchId: string): CallRoom | undefined {
  return callRooms.get(matchId);
}

export function getActiveCallsCount(): number {
  return Array.from(callRooms.values()).filter(r => r.status === "active").length;
}

export function getUserSocketId(userId: string): string | undefined {
  return userSockets.get(userId);
}

export function emitToUser(userId: string, event: keyof ServerToClientEvents, data: any) {
  const socketId = userSockets.get(userId);
  if (socketId && io) {
    io.to(socketId).emit(event, data);
  }
}
