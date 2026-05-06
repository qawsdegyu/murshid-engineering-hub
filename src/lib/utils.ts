import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Basic sanitization to prevent XSS by removing script tags and HTML-like markers.
 */
export function sanitize(text: any): any {
  if (typeof text !== 'string') return text;
  return text
    .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, "")
    .replace(/on\w+="[^"]*"/gim, "") // Remove inline event handlers
    .replace(/javascript:[^"']*/gim, ""); // Remove javascript: URIs
}
