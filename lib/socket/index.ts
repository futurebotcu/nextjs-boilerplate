/**
 * Socket.io Module Exports
 *
 * Server-side: import from './server'
 * Client-side: import from './client' or './useVideoCall'
 */

// Types
export * from "./types";

// Client utilities (for browser)
export {
  connectSocket,
  disconnectSocket,
  getSocket,
  isConnected,
  joinCall,
  leaveCall,
  markReady,
  endCall,
  sendOffer,
  sendAnswer,
  sendIceCandidate,
  sendCallMessage,
  setupCallListeners,
  getCallDurationLimits,
  formatDuration,
  formatTimeRemaining,
} from "./client";

// React hook
export { useVideoCall } from "./useVideoCall";
export type { CallState, UseVideoCallOptions, UseVideoCallReturn } from "./useVideoCall";
