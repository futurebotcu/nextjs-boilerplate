import { Gender, Mode, SwipeAction } from "./db";

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  errors?: ValidationError[];
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== "string") return false;
  if (email.length > 254) return false; // RFC 5321

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength
 */
export function isValidPassword(password: string): { valid: boolean; message?: string } {
  if (!password || typeof password !== "string") {
    return { valid: false, message: "Password is required" };
  }

  if (password.length < 8) {
    return { valid: false, message: "Password must be at least 8 characters" };
  }

  if (password.length > 128) {
    return { valid: false, message: "Password must be at most 128 characters" };
  }

  return { valid: true };
}

/**
 * Validate gender
 */
export function isValidGender(gender: string): gender is Gender {
  return gender === "male" || gender === "female";
}

/**
 * Validate mode
 */
export function isValidMode(mode: string): mode is Mode {
  return mode === "dating" || mode === "bff";
}

/**
 * Validate swipe action
 */
export function isValidSwipeAction(action: string): action is SwipeAction {
  return action === "like" || action === "pass";
}

/**
 * Validate name
 */
export function isValidName(name: string): { valid: boolean; message?: string } {
  if (!name || typeof name !== "string") {
    return { valid: false, message: "Name is required" };
  }

  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, message: "Name must be at least 2 characters" };
  }

  if (trimmed.length > 50) {
    return { valid: false, message: "Name must be at most 50 characters" };
  }

  return { valid: true };
}

/**
 * Validate bio
 */
export function isValidBio(bio: string): { valid: boolean; message?: string } {
  if (bio === undefined || bio === null) {
    return { valid: true };
  }

  if (typeof bio !== "string") {
    return { valid: false, message: "Bio must be a string" };
  }

  if (bio.length > 500) {
    return { valid: false, message: "Bio must be at most 500 characters" };
  }

  return { valid: true };
}

/**
 * Validate post content
 */
export function isValidPostContent(content: string): { valid: boolean; message?: string } {
  if (!content || typeof content !== "string") {
    return { valid: false, message: "Content is required" };
  }

  const trimmed = content.trim();
  if (trimmed.length === 0) {
    return { valid: false, message: "Content cannot be empty" };
  }

  if (trimmed.length > 150) {
    return { valid: false, message: "Content must be at most 150 characters" };
  }

  return { valid: true };
}

/**
 * Validate registration input
 */
export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  gender: Gender;
  mode: Mode;
}

export function validateRegisterInput(data: any): ValidationResult<RegisterInput> {
  const errors: ValidationError[] = [];

  // Email
  if (!data.email) {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!isValidEmail(data.email)) {
    errors.push({ field: "email", message: "Invalid email format" });
  }

  // Password
  if (!data.password) {
    errors.push({ field: "password", message: "Password is required" });
  } else {
    const pwResult = isValidPassword(data.password);
    if (!pwResult.valid) {
      errors.push({ field: "password", message: pwResult.message! });
    }
  }

  // Name
  if (!data.name) {
    errors.push({ field: "name", message: "Name is required" });
  } else {
    const nameResult = isValidName(data.name);
    if (!nameResult.valid) {
      errors.push({ field: "name", message: nameResult.message! });
    }
  }

  // Gender
  if (!data.gender) {
    errors.push({ field: "gender", message: "Gender is required" });
  } else if (!isValidGender(data.gender)) {
    errors.push({ field: "gender", message: "Gender must be 'male' or 'female'" });
  }

  // Mode
  if (!data.mode) {
    errors.push({ field: "mode", message: "Mode is required" });
  } else if (!isValidMode(data.mode)) {
    errors.push({ field: "mode", message: "Mode must be 'dating' or 'bff'" });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      email: data.email.toLowerCase().trim(),
      password: data.password,
      name: data.name.trim(),
      gender: data.gender,
      mode: data.mode,
    },
  };
}

/**
 * Validate login input
 */
export interface LoginInput {
  email: string;
  password: string;
}

export function validateLoginInput(data: any): ValidationResult<LoginInput> {
  const errors: ValidationError[] = [];

  if (!data.email) {
    errors.push({ field: "email", message: "Email is required" });
  } else if (!isValidEmail(data.email)) {
    errors.push({ field: "email", message: "Invalid email format" });
  }

  if (!data.password) {
    errors.push({ field: "password", message: "Password is required" });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      email: data.email.toLowerCase().trim(),
      password: data.password,
    },
  };
}

/**
 * Validate profile update input
 */
export interface ProfileUpdateInput {
  name?: string;
  bio?: string;
}

export function validateProfileUpdate(data: any): ValidationResult<ProfileUpdateInput> {
  const errors: ValidationError[] = [];
  const result: ProfileUpdateInput = {};

  if (data.name !== undefined) {
    const nameResult = isValidName(data.name);
    if (!nameResult.valid) {
      errors.push({ field: "name", message: nameResult.message! });
    } else {
      result.name = data.name.trim();
    }
  }

  if (data.bio !== undefined) {
    const bioResult = isValidBio(data.bio);
    if (!bioResult.valid) {
      errors.push({ field: "bio", message: bioResult.message! });
    } else {
      result.bio = data.bio;
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, data: result };
}

/**
 * Validate post creation input
 */
export interface PostInput {
  content: string;
}

export function validatePostInput(data: any): ValidationResult<PostInput> {
  const errors: ValidationError[] = [];

  if (!data.content) {
    errors.push({ field: "content", message: "Content is required" });
  } else {
    const contentResult = isValidPostContent(data.content);
    if (!contentResult.valid) {
      errors.push({ field: "content", message: contentResult.message! });
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      content: data.content.trim(),
    },
  };
}

/**
 * Validate swipe input
 */
export interface SwipeInput {
  targetUserId: string;
  action: SwipeAction;
}

export function validateSwipeInput(data: any): ValidationResult<SwipeInput> {
  const errors: ValidationError[] = [];

  if (!data.targetUserId) {
    errors.push({ field: "targetUserId", message: "Target user ID is required" });
  } else if (typeof data.targetUserId !== "string") {
    errors.push({ field: "targetUserId", message: "Target user ID must be a string" });
  }

  if (!data.action) {
    errors.push({ field: "action", message: "Action is required" });
  } else if (!isValidSwipeAction(data.action)) {
    errors.push({ field: "action", message: "Action must be 'like' or 'pass'" });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      targetUserId: data.targetUserId,
      action: data.action,
    },
  };
}

/**
 * Validate video upload request
 */
export interface VideoUploadInput {
  fileName: string;
  fileSize: number;
  mimeType: string;
}

export function validateVideoUpload(data: any): ValidationResult<VideoUploadInput> {
  const errors: ValidationError[] = [];

  if (!data.fileName) {
    errors.push({ field: "fileName", message: "File name is required" });
  } else if (typeof data.fileName !== "string") {
    errors.push({ field: "fileName", message: "File name must be a string" });
  }

  if (!data.fileSize) {
    errors.push({ field: "fileSize", message: "File size is required" });
  } else if (typeof data.fileSize !== "number" || data.fileSize <= 0) {
    errors.push({ field: "fileSize", message: "File size must be a positive number" });
  } else if (data.fileSize > 100 * 1024 * 1024) { // 100MB max
    errors.push({ field: "fileSize", message: "File size must be at most 100MB" });
  }

  if (!data.mimeType) {
    errors.push({ field: "mimeType", message: "MIME type is required" });
  } else if (!["video/mp4", "video/quicktime", "video/webm"].includes(data.mimeType)) {
    errors.push({ field: "mimeType", message: "MIME type must be video/mp4, video/quicktime, or video/webm" });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      fileName: data.fileName,
      fileSize: data.fileSize,
      mimeType: data.mimeType,
    },
  };
}

/**
 * Get today's date string (YYYY-MM-DD)
 */
export function getTodayDateString(): string {
  const now = new Date();
  return now.toISOString().split("T")[0];
}

/**
 * Parse JSON body safely
 */
export async function parseJsonBody<T = any>(request: Request): Promise<{ data?: T; error?: string }> {
  try {
    const text = await request.text();
    if (!text) {
      return { error: "Request body is empty" };
    }
    if (text.length > 10 * 1024) { // 10KB limit
      return { error: "Request body too large" };
    }
    const data = JSON.parse(text);
    return { data };
  } catch {
    return { error: "Invalid JSON" };
  }
}
