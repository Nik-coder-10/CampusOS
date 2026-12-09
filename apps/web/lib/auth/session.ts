/**
 * Compatibility re-exports. The development identity shim was removed in
 * milestone 3; all callers now resolve a verified database session.
 */
export {
  AuthError,
  getSessionContext,
  requireUserId,
  requirePageUser,
  requireCsrf,
  login,
  logout,
  logoutAll,
  register,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
} from "./service.ts";
