import {
  Mode,
  Gender,
  getGenderCounters,
  incrementGenderCounter,
  addToUserWaitlist,
  getUserWaitlistPosition,
  getWaitlistByMode,
  activateUser as dbActivateUser,
  updateUser,
  getUserById,
} from "./db";

export interface BalanceStatus {
  mode: Mode;
  maleCount: number;
  femaleCount: number;
  ratio: number; // male/female ratio, 1.0 = balanced
  balanced: boolean;
}

export interface RegistrationResult {
  status: "active" | "waitlisted";
  position?: number;
}

const BALANCE_THRESHOLD = 0.1; // Allow 10% imbalance

/**
 * Get current gender balance for a mode
 */
export function getGenderBalance(mode: Mode): BalanceStatus {
  const counters = getGenderCounters(mode);

  // Avoid division by zero
  const ratio = counters.female === 0
    ? (counters.male === 0 ? 1.0 : Infinity)
    : counters.male / counters.female;

  const balanced = Math.abs(ratio - 1.0) <= BALANCE_THRESHOLD;

  return {
    mode,
    maleCount: counters.male,
    femaleCount: counters.female,
    ratio,
    balanced,
  };
}

/**
 * Check if a new user of given gender can be immediately activated
 */
export function canActivateImmediately(mode: Mode, gender: Gender): boolean {
  const counters = getGenderCounters(mode);

  // If both are zero, allow first user
  if (counters.male === 0 && counters.female === 0) {
    return true;
  }

  // If adding this gender would improve or maintain balance
  const newMale = gender === "male" ? counters.male + 1 : counters.male;
  const newFemale = gender === "female" ? counters.female + 1 : counters.female;

  // Allow if the other gender has same or more users
  if (gender === "male") {
    return newMale <= newFemale + 1; // Allow one more male than female
  } else {
    return newFemale <= newMale + 1; // Allow one more female than male
  }
}

/**
 * Process user registration with gender balance check
 * Returns whether user is activated immediately or waitlisted
 */
export function processRegistration(userId: string, mode: Mode, gender: Gender): RegistrationResult {
  if (canActivateImmediately(mode, gender)) {
    // Activate immediately
    updateUser(userId, { status: "active" });
    incrementGenderCounter(mode, gender);
    return { status: "active" };
  } else {
    // Add to waitlist
    updateUser(userId, { status: "waitlisted" });
    const position = addToUserWaitlist(userId, mode);
    return { status: "waitlisted", position };
  }
}

/**
 * Get user's waitlist position
 */
export function getWaitlistPosition(userId: string): { position: number; mode: Mode } | null {
  const entry = getUserWaitlistPosition(userId);
  if (!entry) return null;
  return { position: entry.position, mode: entry.mode };
}

/**
 * Process waitlist - activate users maintaining balance
 * Returns number of users activated
 */
export function processWaitlist(mode: Mode, maxActivations: number = 10): number {
  const waitlist = getWaitlistByMode(mode, maxActivations * 2);
  let activated = 0;

  for (const entry of waitlist) {
    if (activated >= maxActivations) break;

    const user = getUserById(entry.user_id);
    if (!user) continue;

    if (canActivateImmediately(mode, user.gender)) {
      if (dbActivateUser(entry.user_id)) {
        activated++;
      }
    }
  }

  return activated;
}

/**
 * Force activate a user (admin function)
 * Ignores gender balance
 */
export function forceActivateUser(userId: string): boolean {
  return dbActivateUser(userId);
}

/**
 * Get gender ratio stats for admin
 */
export function getGenderRatioStats(): { dating: BalanceStatus; bff: BalanceStatus } {
  return {
    dating: getGenderBalance("dating"),
    bff: getGenderBalance("bff"),
  };
}
