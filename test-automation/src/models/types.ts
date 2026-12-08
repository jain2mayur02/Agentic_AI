/**
 * Type definitions for PDF Upload System
 */

export interface UploadResult {
  success: boolean;
  message: string;
  filename?: string;
  error?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
}

export interface ProgressState {
  percentage: number;
  isVisible: boolean;
}
