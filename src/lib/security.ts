/**
 * Security utilities for Murshid Engineering Hub
 * Provides masking and obfuscation for sensitive student data
 */

/**
 * Masks an email address for privacy
 * Example: mohammed***@gmail.com
 */
export const maskEmail = (email: string | null | undefined): string => {
  if (!email) return "••••••••@••••.•••";
  const [local, domain] = email.split("@");
  if (!domain) return email;
  
  if (local.length <= 3) {
    return `${local[0]}***@${domain}`;
  }
  
  return `${local.substring(0, 3)}***${local.substring(local.length - 2)}@${domain}`;
};

/**
 * Masks a student ID or phone number
 * Example: 2021***45
 */
export const maskSensitiveInfo = (info: string | null | undefined): string => {
  if (!info) return "••••••••";
  if (info.length <= 4) return "****";
  
  const visibleStart = Math.ceil(info.length * 0.2);
  const visibleEnd = Math.ceil(info.length * 0.2);
  const maskedLength = info.length - visibleStart - visibleEnd;
  
  return (
    info.substring(0, visibleStart) +
    "•".repeat(Math.max(3, maskedLength)) +
    info.substring(info.length - visibleEnd)
  );
};

/**
 * Obfuscates a string by converting to Base64 with a simple shift
 * This is NOT true encryption, but prevents casual F12 viewing of plain text tokens or IDs
 */
export const obfuscate = (text: string): string => {
  return btoa(
    text.split('').map(char => 
      String.fromCharCode(char.charCodeAt(0) + 1)
    ).join('')
  );
};

/**
 * De-obfuscates a string created by the obfuscate function
 */
export const deobfuscate = (encoded: string): string => {
  try {
    return atob(encoded).split('').map(char => 
      String.fromCharCode(char.charCodeAt(0) - 1)
    ).join('');
  } catch {
    return "";
  }
};

/**
 * Masks a full name to show only first name and initial
 */
export const maskName = (name: string | null | undefined): string => {
  if (!name) return "طالب مهندس";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0];
  
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
};
